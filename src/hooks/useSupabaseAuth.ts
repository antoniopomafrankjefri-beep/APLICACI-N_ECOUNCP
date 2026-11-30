// Hook de autenticación con Supabase - Reemplaza useUserRegistry
import { useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured, type Profile } from '../lib/supabase';

export type UserRole = 
  | 'estudiante_universitario'
  | 'estudiante_preuniversitario'
  | 'docente'
  | 'personal_administrativo'
  | 'personal_limpieza'
  | 'comerciante'
  | 'reciclador'
  | 'vecino'
  | 'visitante'
  | 'representante_institucional'
  | 'otro';

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  institution?: string;
  isAdmin: boolean;
  registeredAt: string;
  lastActiveAt: string;
  lastLoginAt: string;
  isAnonymous: boolean;
}

const ANON_ID_KEY = 'ecouncp_anon_id';

export function useSupabaseAuth() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Generate or get anonymous ID
  const getAnonId = useCallback((): string => {
    let anonId = localStorage.getItem(ANON_ID_KEY);
    if (!anonId) {
      anonId = crypto.randomUUID();
      localStorage.setItem(ANON_ID_KEY, anonId);
    }
    return anonId;
  }, []);

  // Convertir perfil de Supabase a formato de la app
  const convertProfile = (supabaseProfile: Profile): UserProfile => ({
    id: supabaseProfile.id,
    firstName: supabaseProfile.first_name,
    lastName: supabaseProfile.last_name,
    email: supabaseProfile.email,
    role: supabaseProfile.role,
    institution: supabaseProfile.institution || undefined,
    isAdmin: supabaseProfile.is_admin,
    registeredAt: supabaseProfile.created_at,
    lastActiveAt: supabaseProfile.updated_at,
    lastLoginAt: supabaseProfile.updated_at,
    isAnonymous: false,
  });

  // Cargar sesión inicial
  useEffect(() => {
    let mounted = true;

    const loadSession = async () => {
      if (!isSupabaseConfigured()) {
        // Modo localStorage fallback
        try {
          const stored = localStorage.getItem('ecouncp_user_profile');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.id && parsed.passwordHash) {
              setProfile({
                id: parsed.id,
                firstName: parsed.firstName,
                lastName: parsed.lastName,
                email: parsed.email,
                role: parsed.role,
                institution: parsed.institution,
                isAdmin: parsed.isAdmin || false,
                registeredAt: parsed.registeredAt,
                lastActiveAt: parsed.lastActiveAt,
                lastLoginAt: parsed.lastLoginAt,
                isAnonymous: false,
              });
            }
          }
        } catch (e) {
          console.warn('Error loading localStorage profile:', e);
        }
        setIsLoading(false);
        return;
      }

      try {
        // Obtener sesión actual
        const { data: { session } } = await supabase!.auth.getSession();
        
        if (session?.user) {
          // Obtener perfil de la base de datos
          const { data: profileData, error } = await supabase!
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (error) {
            console.warn('Error loading profile:', error);
          } else if (profileData && mounted) {
            setProfile(convertProfile(profileData));
          }
        }
      } catch (e) {
        console.warn('Error loading session:', e);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    loadSession();

    // Escuchar cambios de auth
    if (isSupabaseConfigured()) {
      const { data: { subscription } } = supabase!.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session?.user) {
          const { data: profileData } = await supabase!
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
          
          if (profileData) {
            setProfile(convertProfile(profileData));
          }
        } else if (event === 'SIGNED_OUT') {
          setProfile(null);
        }
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  // Registrar nuevo usuario
  const registerUser = useCallback(async (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    role: UserRole,
    institution?: string
  ): Promise<{ success: boolean; error?: string; profile?: UserProfile }> => {
    if (!isSupabaseConfigured()) {
      const errorMsg = 'Supabase no configurado. Configure VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }

    setIsAuthenticating(true);
    setAuthError(null);

    try {
      // Validaciones
      if (!firstName.trim() || !lastName.trim()) {
        throw new Error('Nombres y apellidos son obligatorios');
      }
      if (!email.trim() || !email.includes('@')) {
        throw new Error('Correo electrónico inválido');
      }
      if (password.length < 8) {
        throw new Error('La contraseña debe tener al menos 8 caracteres');
      }

      const emailLower = email.trim().toLowerCase();

      // Crear usuario en Supabase Auth
      const { data: authData, error: authError } = await supabase!.auth.signUp({
        email: emailLower,
        password,
        options: {
          data: {
            first_name: firstName.trim(),
            last_name: lastName.trim(),
            role,
            institution: institution?.trim(),
          },
        },
      });

      if (authError) {
        if (authError.message.includes('already registered')) {
          throw new Error('Ya existe una cuenta con este correo electrónico');
        }
        throw new Error(authError.message);
      }

      if (!authData.user) {
        throw new Error('Error al crear la cuenta');
      }

      // El trigger handle_new_user crea el perfil automáticamente
      // Esperar a que se cree el perfil
      let profileData = null;
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 500));
        const { data } = await supabase!
          .from('profiles')
          .select('*')
          .eq('id', authData.user.id)
          .single();
        if (data) {
          profileData = data;
          break;
        }
      }

      if (!profileData) {
        throw new Error('El perfil se está creando. Intente iniciar sesión en unos segundos.');
      }

      const userProfile = convertProfile(profileData);
      setProfile(userProfile);

      // Migrar actividad anónima
      const anonId = localStorage.getItem(ANON_ID_KEY);
      if (anonId) {
        await supabase!
          .from('activities')
          .update({ user_id: authData.user.id })
          .eq('user_id', anonId);
      }

      return { success: true, profile: userProfile };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al registrar usuario';
      setAuthError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  // Iniciar sesión
  const loginUser = useCallback(async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (!isSupabaseConfigured()) {
      // Fallback localStorage
      try {
        const stored = localStorage.getItem('ecouncp_user_profile');
        if (!stored) throw new Error('No existe una cuenta con este correo');
        
        const parsed = JSON.parse(stored);
        if (parsed.email !== email.toLowerCase()) throw new Error('Correo o contraseña incorrectos');
        
        // Verificar contraseña con bcrypt (requiere import)
        const bcrypt = await import('bcryptjs');
        const isValid = await bcrypt.compare(password, parsed.passwordHash);
        if (!isValid) throw new Error('Correo o contraseña incorrectos');

        setProfile({
          id: parsed.id,
          firstName: parsed.firstName,
          lastName: parsed.lastName,
          email: parsed.email,
          role: parsed.role,
          institution: parsed.institution,
          isAdmin: parsed.isAdmin || false,
          registeredAt: parsed.registeredAt,
          lastActiveAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
          isAnonymous: false,
        });
        return { success: true };
      } catch (e) {
        const errorMessage = e instanceof Error ? e.message : 'Error al iniciar sesión';
        setAuthError(errorMessage);
        return { success: false, error: errorMessage };
      }
    }

    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const { data, error } = await supabase!.auth.signInWithPassword({
        email: email.toLowerCase(),
        password,
      });

      if (error) {
        if (error.message.includes('Email not confirmed') || error.message.includes('email not confirmed')) {
          throw new Error('Confirma tu email antes de iniciar sesión. Revisa tu bandeja de entrada.');
        }
        throw new Error('Correo o contraseña incorrectos');
      }
      if (!data.user) throw new Error('Error al iniciar sesión');

      // El onAuthStateChange actualizará el perfil
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al iniciar sesión';
      setAuthError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  // Cerrar sesión
  const logout = useCallback(async () => {
    if (isSupabaseConfigured()) {
      await supabase!.auth.signOut();
    } else {
      localStorage.removeItem('ecouncp_user_profile');
    }
    setProfile(null);
    setAuthError(null);
  }, []);

  // Actualizar perfil
  const updateProfile = useCallback(async (updates: Partial<UserProfile>) => {
    if (!profile) return;

    if (!isSupabaseConfigured()) {
      const updated = { ...profile, ...updates, lastActiveAt: new Date().toISOString() };
      localStorage.setItem('ecouncp_user_profile', JSON.stringify(updated));
      setProfile(updated);
      return;
    }

    try {
      const supabaseUpdates: any = {};
      if (updates.firstName) supabaseUpdates.first_name = updates.firstName;
      if (updates.lastName) supabaseUpdates.last_name = updates.lastName;
      if (updates.role) supabaseUpdates.role = updates.role;
      if (updates.institution !== undefined) supabaseUpdates.institution = updates.institution;
      supabaseUpdates.updated_at = new Date().toISOString();

      const { error } = await supabase!
        .from('profiles')
        .update(supabaseUpdates)
        .eq('id', profile.id);

      if (error) throw error;

      setProfile(prev => prev ? { ...prev, ...updates, lastActiveAt: new Date().toISOString() } : null);
    } catch (e) {
      console.warn('Error updating profile:', e);
    }
  }, [profile]);

  // Obtener ID actual (usuario o anónimo)
  const getUserId = useCallback((): string => {
    return profile?.id || getAnonId();
  }, [profile]);

  const isRegistered = !!profile && !profile.isAnonymous;

  return {
    profile,
    isLoading,
    isAuthenticating,
    authError,
    isRegistered,
    isAdmin: profile?.isAdmin || false,
    registerUser,
    loginUser,
    logout,
    updateProfile,
    getUserId,
    getAnonId,
    isAuthenticated: () => !!profile && !profile.isAnonymous,
  };
}