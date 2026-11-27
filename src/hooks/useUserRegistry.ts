import { useState, useEffect, useCallback } from 'react';
import bcrypt from 'bcryptjs';
import Cookies from 'js-cookie';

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
  passwordHash: string;
  registeredAt: string;
  lastActiveAt: string;
  lastLoginAt: string;
  isAnonymous: boolean;
  isAdmin?: boolean; // Admin flag based on email
}

const STORAGE_KEY = 'ecouncp_user_profile';
const ANON_ID_KEY = 'ecouncp_anon_id';
const TOKEN_KEY = 'ecouncp_auth_token';
const REFRESH_KEY = 'ecouncp_refresh_token';

const TOKEN_EXPIRY = 7 * 24 * 60 * 60 * 1000; // 7 days
const REFRESH_EXPIRY = 30 * 24 * 60 * 60 * 1000; // 30 days

// Admin emails - only these emails get admin privileges
const ADMIN_EMAILS = [
  'antoniopomafrankjefri@gmail.com',
  'castellanoslimaymantakahory@gmail.com',
];

// Check if email is admin
const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
}

export function useUserRegistry() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Generate or get anonymous ID
  const getAnonId = useCallback((): string => {
    let anonId = localStorage.getItem('ecouncp_anon_id');
    if (!anonId) {
      anonId = crypto.randomUUID();
      localStorage.setItem('ecouncp_anon_id', anonId);
    }
    return anonId;
  }, []);

  // Generate secure tokens
  const generateToken = useCallback((): string => {
    return crypto.randomUUID() + '.' + crypto.randomUUID() + '.' + (Date.now() + 7 * 24 * 60 * 60 * 1000);
  }, []);

  const generateRefreshToken = useCallback((): string => {
    return crypto.randomUUID() + crypto.randomUUID() + crypto.randomUUID();
  }, []);

  // Save tokens to cookies
  const saveTokens = useCallback((accessToken: string, refreshToken: string) => {
    Cookies.set('ecouncp_auth_token', accessToken, { 
      expires: 7, 
      secure: window.location.protocol === 'https:',
      sameSite: 'lax',
      path: '/'
    });
    Cookies.set('ecouncp_refresh_token', refreshToken, { 
      expires: 30, 
      secure: window.location.protocol === 'https:',
      sameSite: 'lax',
      path: '/'
    });
  }, []);

  const clearTokens = useCallback(() => {
    Cookies.remove('ecouncp_auth_token', { path: '/' });
    Cookies.remove('ecouncp_refresh_token', { path: '/' });
  }, []);

  // Verify token expiry
  const isTokenValid = useCallback((token: string): boolean => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }, []);

  // Hash password
  const hashPassword = useCallback(async (password: string): Promise<string> => {
    return bcrypt.hash(password, 12);
  }, []);

  // Verify password
  const verifyPassword = useCallback(async (password: string, hash: string): Promise<boolean> => {
    return bcrypt.compare(password, hash);
  }, []);

  // Load profile on mount
  useEffect(() => {
    let mounted = true;
    
    const loadProfile = async () => {
      try {
        // First check for valid access token
        const accessToken = Cookies.get('ecouncp_auth_token');
        const refreshToken = Cookies.get('ecouncp_refresh_token');
        
        if (accessToken) {
          // For now, just check if we have a valid token format
          // In a real app, we'd verify the JWT signature
          const stored = localStorage.getItem('ecouncp_user_profile');
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed.id && parsed.passwordHash) {
              setProfile(parsed);
            }
          }
        }
      } catch (e) {
        console.warn('Error loading user profile:', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  // Register new user
  const registerUser = useCallback(async (
    firstName: string,
    lastName: string,
    email: string,
    password: string,
    role: 'estudiante_universitario' | 'estudiante_preuniversitario' | 'docente' | 'personal_administrativo' | 'personal_limpieza' | 'comerciante' | 'reciclador' | 'vecino' | 'visitante' | 'representante_institucional' | 'otro',
    institution?: string
  ): Promise<{ success: boolean; error?: string; profile?: any }> => {
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      // Validate inputs
      if (!firstName.trim() || !lastName.trim()) {
        throw new Error('Nombres y apellidos son obligatorios');
      }
      if (!email.trim()) {
        throw new Error('El correo electrónico es obligatorio');
      }
      if (!email.includes('@')) {
        throw new Error('Formato de correo inválido');
      }
      if (password.length < 8) {
        throw new Error('La contraseña debe tener al menos 8 caracteres');
      }

      const emailLower = email.trim().toLowerCase();
      
      // Check if user already exists
      const existing = localStorage.getItem('ecouncp_user_profile');
      if (existing) {
        const parsed = JSON.parse(existing);
        if (parsed.email === emailLower) {
          throw new Error('Ya existe una cuenta con este correo electrónico');
        }
      }

      // Hash password
      const passwordHash = await bcrypt.hash(password, 12);
      
      const now = new Date().toISOString();
      const newAccessToken = crypto.randomUUID() + '.' + crypto.randomUUID() + '.' + (Date.now() + 7 * 24 * 60 * 60 * 1000);
      const newRefreshToken = crypto.randomUUID() + crypto.randomUUID() + crypto.randomUUID();
      
      const newProfile = {
              id: crypto.randomUUID(),
              firstName: firstName.trim(),
              lastName: lastName.trim(),
              email: emailLower,
              role: 'estudiante_universitario',
              institution: institution?.trim() || undefined,
              passwordHash,
              registeredAt: new Date().toISOString(),
              lastActiveAt: new Date().toISOString(),
              lastLoginAt: new Date().toISOString(),
              isAnonymous: false,
              isAdmin: isAdminEmail(emailLower), // Set admin based on email
            };

            // Save profile
            localStorage.setItem('ecouncp_user_profile', JSON.stringify({
              ...newProfile,
              role: 'estudiante_universitario',
            }));
      
      // Save tokens
      Cookies.set('ecouncp_auth_token', newAccessToken, { 
        expires: 7, 
        secure: window.location.protocol === 'https:',
        sameSite: 'lax',
        path: '/'
      });
      Cookies.set('ecouncp_refresh_token', newRefreshToken, { 
        expires: 30, 
        secure: window.location.protocol === 'https:',
        sameSite: 'lax',
        path: '/'
      });

      // Migrate anonymous activity to user profile
      const anonId = localStorage.getItem('ecouncp_anon_id');
      if (anonId) {
        const activities = localStorage.getItem('ecouncp_activities');
        if (activities) {
          try {
            const activitiesData = JSON.parse(activities);
            const migrated = activitiesData.map((a: any) => 
              a.userId === localStorage.getItem('ecouncp_anon_id') 
                ? { ...a, userId: newProfile.id } 
                : a
            );
            localStorage.setItem('ecouncp_activities', JSON.stringify(migrated));
          } catch (e) {
            console.warn('Error migrating activities:', e);
          }
        }
      }

      setProfile({
        ...newProfile,
        role: 'estudiante_universitario',
      });

      return { success: true, profile: { ...newProfile, role: 'estudiante_universitario' } };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al registrar usuario';
      setAuthError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  // Login user
  const loginUser = useCallback(async (
    email: string,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setIsAuthenticating(true);
    setAuthError(null);

    try {
      const stored = localStorage.getItem('ecouncp_user_profile');
      if (!stored) {
        throw new Error('No existe una cuenta con este correo');
      }

      const profile = JSON.parse(stored);
      if (profile.email !== email.toLowerCase()) {
        throw new Error('Correo o contraseña incorrectos');
      }

      const isValid = await bcrypt.compare(password, profile.passwordHash);
            if (!isValid) {
              throw new Error('Correo o contraseña incorrectos');
            }

            const now = new Date().toISOString();
            const newAccessToken = crypto.randomUUID() + '.' + crypto.randomUUID() + '.' + (Date.now() + 7 * 24 * 60 * 60 * 1000);
            const newRefreshToken = crypto.randomUUID() + crypto.randomUUID() + crypto.randomUUID();

            // Update last login
            const updatedProfile = {
              ...profile,
              lastActiveAt: new Date().toISOString(),
              lastLoginAt: new Date().toISOString(),
              isAdmin: isAdminEmail(profile.email), // Ensure admin flag is set
            };
      
      localStorage.setItem('ecouncp_user_profile', JSON.stringify(updatedProfile));
      
      // Save tokens
      Cookies.set('ecouncp_auth_token', newAccessToken, { 
        expires: 7, 
        secure: window.location.protocol === 'https:',
        sameSite: 'lax',
        path: '/'
      });
      Cookies.set('ecouncp_refresh_token', newRefreshToken, { 
        expires: 30, 
        secure: window.location.protocol === 'https:',
        sameSite: 'lax',
        path: '/'
      });

      setProfile(updatedProfile);
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al iniciar sesión';
      setAuthError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    Cookies.remove('ecouncp_auth_token', { path: '/' });
    Cookies.remove('ecouncp_refresh_token', { path: '/' });
    setProfile(null);
    setAuthError(null);
  }, []);

  // Update profile
  const updateProfile = useCallback(async (updates: any) => {
    if (!profile) return;
    
    const updated = { ...profile, ...updates, lastActiveAt: new Date().toISOString() };
    localStorage.setItem('ecouncp_user_profile', JSON.stringify(updated));
    setProfile(updated);
  }, [profile]);

  // Update last active
  const updateLastActive = useCallback(() => {
    if (profile && !profile.isAnonymous) {
      const updated = { ...profile, lastActiveAt: new Date().toISOString() };
      localStorage.setItem('ecouncp_user_profile', JSON.stringify(updated));
      setProfile(updated);
    }
  }, [profile]);

  // Get current user ID (anonymous or registered)
  const getUserId = useCallback((): string => {
    return profile?.id || localStorage.getItem('ecouncp_anon_id') || '';
  }, [profile]);

  // Check if user is registered
  const isRegistered = !!profile && !profile.isAnonymous;

  // Load profile on mount
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const stored = localStorage.getItem('ecouncp_user_profile');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.id && parsed.passwordHash) {
            setProfile(parsed);
          }
        }
      } catch (e) {
        console.warn('Error loading user profile:', e);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  return {
      profile,
      isLoading,
      isAuthenticating,
      authError,
      isRegistered,
      isAdmin: profile?.isAdmin || false, // Expose admin status
      registerUser,
      loginUser,
      logout,
      updateProfile,
      updateLastActive,
      clearProfile: () => {
        localStorage.removeItem('ecouncp_user_profile');
        Cookies.remove('ecouncp_auth_token', { path: '/' });
        Cookies.remove('ecouncp_refresh_token', { path: '/' });
        setProfile(null);
      },
      getUserId: () => profile?.id || localStorage.getItem('ecouncp_anon_id') || '',
      getAnonId: () => {
        let anonId = localStorage.getItem('ecouncp_anon_id');
        if (!anonId) {
          anonId = crypto.randomUUID();
          localStorage.setItem('ecouncp_anon_id', anonId);
        }
        return anonId;
      },
      isAuthenticated: () => !!profile && !profile?.isAnonymous,
      authError,
      isAuthenticating,
    };
    }