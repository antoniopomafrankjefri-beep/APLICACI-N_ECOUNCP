// Hook de datos con Supabase - Supabase-first con fallback localStorage
import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, isSupabaseConfigured, type Profile, type Incident, type Participation, type Activity, type Feedback } from '../lib/supabase';

export interface UserRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  institution?: string;
  registeredAt: string;
  lastActiveAt: string;
  lastLoginAt: string;
  isAnonymous: boolean;
  isAdmin?: boolean;
}

export interface ParticipationRecord {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  institution?: string;
  rating: number;
  comment?: string;
  createdAt: string;
  isRegistered: boolean;
}

export interface IncidentRecord {
  id: string;
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  pointId: string;
  pointName: string;
  type: string;
  description: string;
  status: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
  photoUrl?: string;
  createdAt: string;
  resolvedAt?: string;
  adminNotes?: string;
}

export interface FeedbackRecord {
  id: string;
  userId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  rating: number;
  comment?: string;
  context: string;
  surveyId?: string;
  createdAt: string;
  isRegistered: boolean;
}

export interface ActivityEvent {
  id: string;
  userId: string;
  type: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface CentralizedData {
  users: UserRecord[];
  participations: ParticipationRecord[];
  incidents: IncidentRecord[];
  feedback: FeedbackRecord[];
  activities: ActivityEvent[];
  lastUpdated: string;
  version: number;
}

const STORAGE_KEY = 'ecouncp_central_data';
const CHANNEL_NAME = 'ecouncp_data_sync';
const ADMIN_EMAILS = [
  'antoniopomafrankjefri@gmail.com',
  'castellanoslimaymantakahory@gmail.com',
];

const INITIAL_DATA: CentralizedData = {
  users: [],
  participations: [],
  incidents: [],
  feedback: [],
  activities: [],
  lastUpdated: new Date().toISOString(),
  version: 1,
};

const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
};

const loadFromStorage = (): CentralizedData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (parsed.users && parsed.participations && parsed.incidents && parsed.feedback && parsed.activities) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Error loading central data:', e);
  }
  return INITIAL_DATA;
};

const saveToStorage = (data: CentralizedData): void => {
  try {
    const toSave = {
      ...data,
      lastUpdated: new Date().toISOString(),
      version: data.version + 1,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    
    setTimeout(() => {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ type: 'DATA_UPDATED', data: toSave });
        channel.close();
      }
      window.dispatchEvent(new CustomEvent('ecouncp:data-updated', { detail: toSave }));
    }, 0);
  } catch (e) {
    console.error('Error saving central data:', e);
  }
};

// Convertidores Supabase -> App
const profileToUserRecord = (profile: Profile): UserRecord => ({
  id: profile.id,
  firstName: profile.first_name,
  lastName: profile.last_name,
  email: profile.email,
  role: profile.role,
  institution: profile.institution || undefined,
  registeredAt: profile.created_at,
  lastActiveAt: profile.updated_at,
  lastLoginAt: profile.updated_at,
  isAnonymous: false,
  isAdmin: profile.is_admin,
});

const incidentToLocal = (incident: Incident): IncidentRecord => ({
  id: incident.id,
  userId: incident.user_id,
  firstName: incident.first_name || '',
  lastName: incident.last_name || '',
  email: incident.email || '',
  pointId: incident.point_id || '',
  pointName: incident.point_name || '',
  type: incident.type,
  description: incident.description,
  status: incident.status,
  photoUrl: incident.photo_url,
  createdAt: incident.created_at,
  resolvedAt: incident.resolved_at || undefined,
  adminNotes: incident.admin_notes || undefined,
});

const participationToLocal = (p: Participation): ParticipationRecord => ({
  id: p.id,
  userId: p.user_id,
  firstName: p.first_name || '',
  lastName: p.last_name || '',
  email: p.email || '',
  role: p.role || '',
  institution: p.institution || undefined,
  rating: p.rating || 0,
  comment: p.comment || undefined,
  createdAt: p.created_at,
  isRegistered: p.is_registered,
});

const activityToLocal = (a: Activity): ActivityEvent => ({
  id: a.id,
  userId: a.user_id,
  type: a.type,
  timestamp: a.created_at,
  metadata: a.metadata || undefined,
});

const feedbackToLocal = (f: Feedback): FeedbackRecord => ({
  id: f.id,
  userId: f.user_id,
  firstName: f.first_name || undefined,
  lastName: f.last_name || undefined,
  email: f.email || undefined,
  rating: f.rating || 0,
  comment: f.comment || undefined,
  context: f.context || '',
  surveyId: f.survey_id || undefined,
  createdAt: f.created_at,
  isRegistered: f.is_registered,
});

export function useSupabaseData() {
  const [data, setData] = useState<CentralizedData>(INITIAL_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState<string>('');
  const channelRef = useRef<BroadcastChannel | null>(null);
  const mountedRef = useRef(true);
  const realtimeSubscriptionsRef = useRef<any[]>([]);
  const initialLoadDone = useRef(false);

  // Cargar datos iniciales - SUPABASE FIRST
  useEffect(() => {
    let cancelled = false;

    const loadInitialData = async () => {
      // Cargar localStorage inmediato para UI instantánea
      const local = loadFromStorage();
      if (!cancelled) {
        setData(local);
        setLastSync(local.lastUpdated);
      }

      if (!isSupabaseConfigured()) {
        if (!cancelled) setIsLoading(false);
        return;
      }

      try {
        // Cargar desde Supabase en paralelo
        const [usersRes, participationsRes, incidentsRes, feedbackRes, activitiesRes] = await Promise.all([
          supabase!.from('profiles').select('*').eq('is_admin', false).order('created_at', { ascending: false }),
          supabase!.from('participations').select('*').order('created_at', { ascending: false }),
          supabase!.from('incidents').select('*').order('created_at', { ascending: false }),
          supabase!.from('feedback').select('*').order('created_at', { ascending: false }),
          supabase!.from('activities').select('*').order('created_at', { ascending: false }).limit(1000),
        ]);

        if (cancelled) return;

        const merged: CentralizedData = {
          users: usersRes.data?.map(profileToUserRecord) || [],
          participations: participationsRes.data?.map(participationToLocal) || [],
          incidents: incidentsRes.data?.map(incidentToLocal) || [],
          feedback: feedbackRes.data?.map(feedbackToLocal) || [],
          activities: activitiesRes.data?.map(activityToLocal) || [],
          lastUpdated: new Date().toISOString(),
          version: 1,
        };

        setData(merged);
        setLastSync(merged.lastUpdated);
        saveToStorage(merged); // Cache en localStorage
      } catch (e) {
        console.error('Error loading from Supabase:', e);
        // Mantener datos de localStorage
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          initialLoadDone.current = true;
        }
      }
    };

    loadInitialData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Configurar Supabase Realtime
  useEffect(() => {
    if (!isSupabaseConfigured() || !initialLoadDone.current) return;

    const incidentsSub = supabase!
      .channel('incidents-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'incidents' }, (payload) => {
        handleRealtimeChange('incidents', payload);
      })
      .subscribe();

    const participationsSub = supabase!
      .channel('participations-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participations' }, (payload) => {
        handleRealtimeChange('participations', payload);
      })
      .subscribe();

    const activitiesSub = supabase!
      .channel('activities-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, (payload) => {
        handleRealtimeChange('activities', payload);
      })
      .subscribe();

    const feedbackSub = supabase!
      .channel('feedback-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'feedback' }, (payload) => {
        handleRealtimeChange('feedback', payload);
      })
      .subscribe();

    const profilesSub = supabase!
      .channel('profiles-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles', filter: 'is_admin=eq.false' }, (payload) => {
        handleRealtimeChange('profiles', payload);
      })
      .subscribe();

    realtimeSubscriptionsRef.current = [incidentsSub, participationsSub, activitiesSub, feedbackSub, profilesSub];

    return () => {
      realtimeSubscriptionsRef.current.forEach(sub => sub.unsubscribe());
    };
  }, []);

  const handleRealtimeChange = (table: string, payload: any) => {
    if (!mountedRef.current) return;

    setData(prev => {
      let updated = { ...prev };
      
      switch (table) {
        case 'incidents':
          updated.incidents = syncArray(prev.incidents, payload, incidentToLocal);
          break;
        case 'participations':
          updated.participations = syncArray(prev.participations, payload, participationToLocal);
          break;
        case 'activities':
          updated.activities = syncArray(prev.activities, payload, activityToLocal);
          break;
        case 'feedback':
          updated.feedback = syncArray(prev.feedback, payload, feedbackToLocal);
          break;
        case 'profiles':
          if (payload.eventType === 'INSERT' && !payload.new.is_admin) {
            updated.users = [profileToUserRecord(payload.new), ...prev.users];
          } else if (payload.eventType === 'UPDATE') {
            updated.users = prev.users.map(u => u.id === payload.new.id ? profileToUserRecord(payload.new) : u);
          } else if (payload.eventType === 'DELETE') {
            updated.users = prev.users.filter(u => u.id !== payload.old.id);
          }
          break;
      }
      
      updated.lastUpdated = new Date().toISOString();
      updated.version += 1;
      return updated;
    });
  };

  const syncArray = (localArray: any[], payload: any, converter: (item: any) => any) => {
    const { eventType, new: newRecord, old: oldRecord } = payload;
    
    switch (eventType) {
      case 'INSERT':
        return [converter(newRecord), ...localArray];
      case 'UPDATE':
        return localArray.map(item => item.id === newRecord.id ? converter(newRecord) : item);
      case 'DELETE':
        return localArray.filter(item => item.id !== oldRecord.id);
      default:
        return localArray;
    }
  };

  // BroadcastChannel para sync cross-tab
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;

    channelRef.current = new BroadcastChannel(CHANNEL_NAME);

    channelRef.current.onmessage = (event) => {
      if (event.data?.type === 'DATA_UPDATED' && event.data.data) {
        if (mountedRef.current) {
          setData(event.data.data);
          setLastSync(event.data.data.lastUpdated);
        }
      }
    };

    const handleCustomEvent = (e: CustomEvent) => {
      if (mountedRef.current && e.detail) {
        setData(e.detail);
        setLastSync(e.detail.lastUpdated);
      }
    };

    window.addEventListener('ecouncp:data-updated', handleCustomEvent as EventListener);

    return () => {
      mountedRef.current = false;
      channelRef.current?.close();
      window.removeEventListener('ecouncp:data-updated', handleCustomEvent as EventListener);
    };
  }, []);

  // ============================================
  // FUNCIONES DE USUARIOS (Solo admin crea usuarios via Auth)
  // ============================================

  const updateUser = useCallback((userId: string, updates: Partial<UserRecord>): void => {
    setData(prev => {
      const updated = { ...prev, users: prev.users.map(u => u.id === userId ? { ...u, ...updates } : u) };
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const getUserByEmail = useCallback((email: string): UserRecord | undefined => {
    return data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  }, [data.users]);

  const getUserById = useCallback((id: string): UserRecord | undefined => {
    return data.users.find(u => u.id === id);
  }, [data.users]);

  // ============================================
  // FUNCIONES DE PARTICIPACIONES
  // ============================================

  const addParticipation = useCallback(async (
    participation: Omit<ParticipationRecord, 'id' | 'createdAt'>
  ): Promise<ParticipationRecord> => {
    const newParticipation: ParticipationRecord = {
      ...participation,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    // Optimistic update
    setData(prev => {
      const updated = { ...prev, participations: [newParticipation, ...prev.participations] };
      saveToStorage(updated);
      return updated;
    });

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase!.from('participations').insert({
          id: newParticipation.id,
          user_id: newParticipation.userId,
          first_name: newParticipation.firstName,
          last_name: newParticipation.lastName,
          email: newParticipation.email,
          role: newParticipation.role,
          institution: newParticipation.institution,
          rating: newParticipation.rating,
          comment: newParticipation.comment,
          is_registered: newParticipation.isRegistered,
          created_at: newParticipation.createdAt,
        });
        if (error) throw error;
      } catch (e) {
        console.error('Error saving participation to Supabase:', e);
        throw new Error('Error al guardar participación: ' + (e instanceof Error ? e.message : String(e)));
      }
    }

    return newParticipation;
  }, []);

  const updateParticipation = useCallback((participationId: string, updates: Partial<ParticipationRecord>): void => {
    setData(prev => {
      const updated = { 
        ...prev, 
        participations: prev.participations.map(p => 
          p.id === participationId ? { ...p, ...updates } : p
        ) 
      };
      saveToStorage(updated);
      return updated;
    });

    if (isSupabaseConfigured()) {
      supabase!.from('participations').update(updates).eq('id', participationId)
        .then(({ error }) => {
          if (error) {
            console.error('Error updating participation:', error);
            throw new Error('Error al actualizar participación: ' + error.message);
          }
        });
    }
  }, []);

  const getParticipationsByUser = useCallback((userId: string): ParticipationRecord[] => {
    return data.participations.filter(p => p.userId === userId);
  }, [data.participations]);

  // ============================================
    // FUNCIONES DE INCIDENCIAS
    // ============================================

    const addIncident = useCallback(async (
      incident: Omit<IncidentRecord, 'id' | 'createdAt' | 'status'> & { photoFile?: File; photoFiles?: File[] }
    ): Promise<IncidentRecord> => {
      const newIncident: IncidentRecord = {
        ...incident,
        id: crypto.randomUUID(),
        status: 'pending',
        createdAt: new Date().toISOString(),
      };

      // Optimistic update
      setData(prev => {
        const updated = { ...prev, incidents: [newIncident, ...prev.incidents] };
        saveToStorage(updated);
        return updated;
      });

      if (isSupabaseConfigured()) {
        try {
          let photoUrl = incident.photoUrl;
          const photoFile = (incident as any).photoFile;
          const photoFiles = (incident as any).photoFiles;

          // Handle multiple photos - use first as main, could extend for gallery
          const filesToUpload = photoFiles && photoFiles.length > 0 ? photoFiles : (photoFile ? [photoFile] : []);

          if (filesToUpload.length > 0) {
            // Upload first photo as main photo
            const mainFile = filesToUpload[0];
            const fileName = `${incident.userId}/${newIncident.id}.jpg`;

            const { error: uploadError } = await supabase!.storage
              .from('incident-photos')
              .upload(fileName, mainFile, { contentType: 'image/jpeg', upsert: true });

            if (uploadError) throw uploadError;

            const { data: signedUrlData } = await supabase!.storage
              .from('incident-photos')
              .createSignedUrl(fileName, 60 * 60 * 24 * 30); // 30 días
            photoUrl = signedUrlData?.signedUrl;
          }

          const { error } = await supabase!.from('incidents').insert({
            id: newIncident.id,
            user_id: newIncident.userId,
            point_id: newIncident.pointId,
            point_name: newIncident.pointName,
            type: newIncident.type,
            description: newIncident.description,
            photo_url: photoUrl,
            status: newIncident.status,
            created_at: newIncident.createdAt,
          });
          if (error) throw error;
        } catch (e) {
          console.error('Error saving incident to Supabase:', e);
          throw new Error('Error al guardar incidencia: ' + (e instanceof Error ? e.message : String(e)));
        }
      }

      return newIncident;
    }, []);

  const updateIncident = useCallback((incidentId: string, updates: Partial<IncidentRecord>): void => {
    setData(prev => {
      const updated = { 
        ...prev, 
        incidents: prev.incidents.map(i => 
          i.id === incidentId ? { ...i, ...updates } : i
        ) 
      };
      saveToStorage(updated);
      return updated;
    });

    if (isSupabaseConfigured()) {
      const supabaseUpdates: any = {};
      if (updates.status) supabaseUpdates.status = updates.status;
      if (updates.adminNotes) supabaseUpdates.admin_notes = updates.adminNotes;
      if (updates.resolvedAt) supabaseUpdates.resolved_at = updates.resolvedAt;
      if (updates.description) supabaseUpdates.description = updates.description;
      supabaseUpdates.updated_at = new Date().toISOString();

      supabase!.from('incidents').update(supabaseUpdates).eq('id', incidentId)
        .then(({ error }) => {
          if (error) {
            console.error('Error updating incident:', error);
            throw new Error('Error al actualizar incidencia: ' + error.message);
          }
        });
    }
  }, []);

  const getIncidentsByUser = useCallback((userId: string): IncidentRecord[] => {
    return data.incidents.filter(i => i.userId === userId);
  }, [data.incidents]);

  // ============================================
  // FUNCIONES DE FEEDBACK/CALIFICACIONES
  // ============================================

  const addFeedback = useCallback(async (
    feedback: Omit<FeedbackRecord, 'id' | 'createdAt'>
  ): Promise<FeedbackRecord> => {
    const newFeedback: FeedbackRecord = {
      ...feedback,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };

    setData(prev => {
      const updated = { ...prev, feedback: [newFeedback, ...prev.feedback] };
      saveToStorage(updated);
      return updated;
    });

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase!.from('feedback').insert({
          id: newFeedback.id,
          user_id: newFeedback.userId,
          first_name: newFeedback.firstName,
          last_name: newFeedback.lastName,
          email: newFeedback.email,
          rating: newFeedback.rating,
          comment: newFeedback.comment,
          context: newFeedback.context,
          survey_id: newFeedback.surveyId,
          is_registered: newFeedback.isRegistered,
          created_at: newFeedback.createdAt,
        });
        if (error) throw error;
      } catch (e) {
        console.error('Error saving feedback to Supabase:', e);
        throw new Error('Error al guardar calificación: ' + (e instanceof Error ? e.message : String(e)));
      }
    }

    return newFeedback;
  }, []);

  const getFeedbackByUser = useCallback((userId: string): FeedbackRecord[] => {
    return data.feedback.filter(f => f.userId === userId);
  }, [data.feedback]);

  // ============================================
  // FUNCIONES DE ACTIVIDADES
  // ============================================

  const addActivity = useCallback(async (
    activity: Omit<ActivityEvent, 'id'>
  ): Promise<ActivityEvent> => {
    const newActivity: ActivityEvent = {
      ...activity,
      id: crypto.randomUUID(),
    };

    setData(prev => {
      const updated = { ...prev, activities: [newActivity, ...prev.activities.slice(0, 999)] };
      saveToStorage(updated);
      return updated;
    });

    if (isSupabaseConfigured()) {
      try {
        const { error } = await supabase!.from('activities').insert({
          id: newActivity.id,
          user_id: newActivity.userId,
          type: newActivity.type,
          metadata: newActivity.metadata,
          created_at: newActivity.timestamp,
        });
        if (error) throw error;
      } catch (e) {
        console.error('Error saving activity to Supabase:', e);
        throw new Error('Error al guardar actividad: ' + (e instanceof Error ? e.message : String(e)));
      }
    }

    return newActivity;
  }, []);

  // ============================================
  // ESTADÍSTICAS EN TIEMPO REAL
  // ============================================

  const getStats = useCallback(() => {
    const users = data.users;
    const participations = data.participations;
    const incidents = data.incidents;
    const feedback = data.feedback;
    const activities = data.activities;

    const totalUsers = users.length;
    const totalParticipations = participations.length;
    const totalIncidents = incidents.length;
    const avgRating = participations.length > 0
      ? (participations.reduce((sum, p) => sum + p.rating, 0) / participations.length).toFixed(1)
      : '0';

    // Usuarios nuevos por día (últimos 30 días)
    const usersByDay: Record<string, number> = {};
    const visitsByDay: Record<string, number> = {};
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    users.forEach(u => {
      const day = u.registeredAt.split('T')[0];
      if (day >= thirtyDaysAgo.toISOString().split('T')[0]) {
        usersByDay[day] = (usersByDay[day] || 0) + 1;
      }
    });

    // Visitas por día (actividad tipo 'app_open' o 'session_start')
    activities.forEach(a => {
      if (a.type === 'app_open' || a.type === 'session_start') {
        const day = a.timestamp.split('T')[0];
        if (day >= thirtyDaysAgo.toISOString().split('T')[0]) {
          visitsByDay[day] = (visitsByDay[day] || 0) + 1;
        }
      }
    });

    const pendingIncidents = incidents.filter(i => i.status === 'pending').length;
    const reviewIncidents = incidents.filter(i => i.status === 'review').length;
    const inProgressIncidents = incidents.filter(i => i.status === 'in_progress').length;
    const resolvedIncidents = incidents.filter(i => i.status === 'resolved').length;
    const rejectedIncidents = incidents.filter(i => i.status === 'rejected').length;

    return {
      totalUsers,
      totalParticipations,
      totalIncidents,
      avgRating: Number(avgRating),
      totalFeedback: feedback.length,
      satisfactionRate: feedback.length > 0
        ? ((feedback.filter(f => f.rating >= 4).length / feedback.length) * 100).toFixed(1)
        : '0',
      usersByDay,
      visitsByDay,
      pendingIncidents,
      reviewIncidents,
      inProgressIncidents,
      resolvedIncidents,
      rejectedIncidents,
    };
  }, [data.users, data.participations, data.incidents, data.feedback, data.activities]);

  // ============================================
  // EXPORTACIÓN CSV
  // ============================================

  const exportToCSV = useCallback((type: 'users' | 'participations' | 'incidents' | 'feedback'): string => {
    let headers: string[] = [];
    let rows: string[][] = [];
    
    switch (type) {
      case 'users':
        headers = ['ID', 'Nombres', 'Apellidos', 'Email', 'Perfil', 'Facultad', 'Fecha Registro', 'Último Acceso', 'Estado'];
        rows = data.users.map(u => [
          u.id, u.firstName, u.lastName, u.email, u.role, u.institution || '',
          new Date(u.registeredAt).toLocaleString('es-PE'),
          new Date(u.lastActiveAt).toLocaleString('es-PE'),
          u.isAnonymous ? 'Anónimo' : (u.isAdmin ? 'Admin' : 'Registrado'),
        ]);
        break;
      case 'participations':
        headers = ['ID', 'Usuario', 'Email', 'Calificación (1-5)', 'Comentario', 'Fecha', 'Perfil', 'Institución'];
        rows = data.participations.map(p => [
          p.id, `${p.firstName} ${p.lastName}`, p.email, p.rating.toString(),
          p.comment || '', new Date(p.createdAt).toLocaleString('es-PE'), p.role, p.institution || '',
        ]);
        break;
      case 'incidents':
        headers = ['ID', 'Usuario', 'Email', 'Punto', 'Tipo', 'Descripción', 'Estado', 'Fecha', 'Resuelto'];
        rows = data.incidents.map(i => [
          i.id, i.firstName ? `${i.firstName} ${i.lastName}` : 'Anónimo', i.email || '',
          i.pointName, i.type, i.description, i.status,
          new Date(i.createdAt).toLocaleString('es-PE'),
          i.resolvedAt ? new Date(i.resolvedAt).toLocaleString('es-PE') : '',
        ]);
        break;
      case 'feedback':
        headers = ['ID', 'Usuario', 'Email', 'Calificación', 'Comentario', 'Contexto', 'Fecha', 'Tipo Usuario'];
        rows = data.feedback.map(f => [
          f.id, f.firstName ? `${f.firstName} ${f.lastName}` : 'Anónimo', f.email || '',
          f.rating.toString(), f.comment || '', f.context,
          new Date(f.createdAt).toLocaleString('es-PE'),
          f.isRegistered ? 'Registrado' : 'Anónimo',
        ]);
        break;
    }
    
    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    return csv;
  }, [data.users, data.participations, data.incidents, data.feedback]);

  const downloadCSV = useCallback((type: 'users' | 'participations' | 'incidents' | 'feedback') => {
    const csv = exportToCSV(type);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecouncp_${type}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportToCSV]);

  // ============================================
  // VERIFICACIÓN DE ACCESO ADMIN
  // ============================================

  const checkAdminAccess = useCallback((email: string): boolean => {
    return isAdminEmail(email);
  }, []);

  return {
    data,
    isLoading,
    lastSync,
    users: data.users,
    updateUser,
    getUserByEmail,
    getUserById,
    participations: data.participations,
    addParticipation,
    updateParticipation,
    getParticipationsByUser,
    incidents: data.incidents,
    addIncident,
    updateIncident,
    getIncidentsByUser,
    feedback: data.feedback,
    addFeedback,
    getFeedbackByUser,
    activities: data.activities,
    addActivity,
    getStats,
    exportToCSV,
    downloadCSV,
    checkAdminAccess,
    ADMIN_EMAILS,
  };
}

// Hook para verificar acceso admin
export function useAdminAccess(userEmail?: string) {
  const { checkAdminAccess, ADMIN_EMAILS } = useSupabaseData();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (userEmail) {
      const admin = checkAdminAccess(userEmail);
      setIsAdmin(admin);
    } else {
      setIsAdmin(false);
    }
    setIsChecking(false);
  }, [userEmail, checkAdminAccess]);

  return { isAdmin, isChecking, ADMIN_EMAILS };
}