import { useState, useEffect, useCallback, useRef } from 'react';

// ============================================
// TIPOS DE DATOS CENTRALIZADOS
// ============================================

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
  rating: number; // 1-5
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
  status: 'pending' | 'in_progress' | 'resolved' | 'rejected' | 'review';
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
  rating: number; // 1-5
  comment?: string;
  context: string; // module/screen where feedback was given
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

// ============================================
// CONFIGURACIÓN
// ============================================

const STORAGE_KEY = 'ecouncp_central_data';
const CHANNEL_NAME = 'ecouncp_data_sync';
const ADMIN_EMAILS = [
  'antoniopomafrankjefri@gmail.com',
  'castellanoslimaymantakahory@gmail.com',
];

// Datos iniciales
const INITIAL_DATA: CentralizedData = {
  users: [],
  participations: [],
  incidents: [],
  feedback: [],
  activities: [],
  lastUpdated: new Date().toISOString(),
  version: 1,
};

// ============================================
// UTILIDADES
// ============================================

const isAdminEmail = (email: string): boolean => {
  return ADMIN_EMAILS.includes(email.toLowerCase().trim());
};

const generateId = (): string => {
  return `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
};

const loadFromStorage = (): CentralizedData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Validar estructura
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
    
    // Notificar a otras pestañas/ventanas - DEFERIDO para evitar actualizaciones durante render
    setTimeout(() => {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ type: 'DATA_UPDATED', data: toSave });
        channel.close();
      }
      
      // También disparar evento personalizado para la misma pestaña
      window.dispatchEvent(new CustomEvent('ecouncp:data-updated', { detail: toSave }));
    }, 0);
  } catch (e) {
    console.error('Error saving central data:', e);
  }
};

// ============================================
// HOOK PRINCIPAL
// ============================================

export function useCentralData() {
  const [data, setData] = useState<CentralizedData>(INITIAL_DATA);
  const [isLoading, setIsLoading] = useState(true);
  const [lastSync, setLastSync] = useState<string>('');
  const channelRef = useRef<BroadcastChannel | null>(null);
  const mountedRef = useRef(true);

  // Cargar datos iniciales
  useEffect(() => {
    const loaded = loadFromStorage();
    setData(loaded);
    setLastSync(loaded.lastUpdated);
    setIsLoading(false);
  }, []);

  // Configurar BroadcastChannel para sincronización en tiempo real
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

    // También escuchar eventos de la misma pestaña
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
  // FUNCIONES DE USUARIOS
  // ============================================

  const addUser = useCallback((user: Omit<UserRecord, 'id' | 'isAdmin'>): UserRecord => {
    const newUser: UserRecord = {
      ...user,
      id: generateId(),
      isAdmin: isAdminEmail(user.email),
    };
    
    setData(prev => {
      const updated = {
        ...prev,
        users: [...prev.users, newUser],
      };
      saveToStorage(updated);
      return updated;
    });
    
    return newUser;
  }, []);

  const updateUser = useCallback((userId: string, updates: Partial<UserRecord>): void => {
    setData(prev => {
      const updated = {
        ...prev,
        users: prev.users.map(u => u.id === userId ? { ...u, ...updates } : u),
      };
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

  const addParticipation = useCallback((
    participation: Omit<ParticipationRecord, 'id' | 'createdAt'>
  ): ParticipationRecord => {
    const newParticipation: ParticipationRecord = {
      ...participation,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    
    setData(prev => {
      const updated = {
        ...prev,
        participations: [...prev.participations, newParticipation],
      };
      saveToStorage(updated);
      return updated;
    });
    
    return newParticipation;
  }, []);

  const updateParticipation = useCallback((participationId: string, updates: Partial<ParticipationRecord>): void => {
    setData(prev => {
      const updated = {
        ...prev,
        participations: prev.participations.map(p => 
          p.id === participationId ? { ...p, ...updates } : p
        ),
      };
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const getParticipationsByUser = useCallback((userId: string): ParticipationRecord[] => {
    return data.participations.filter(p => p.userId === userId);
  }, [data.participations]);

  // ============================================
  // FUNCIONES DE INCIDENCIAS
  // ============================================

  const addIncident = useCallback((
    incident: Omit<IncidentRecord, 'id' | 'createdAt' | 'status'>
  ): IncidentRecord => {
    const newIncident: IncidentRecord = {
      ...incident,
      id: generateId(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    
    setData(prev => {
      const updated = {
        ...prev,
        incidents: [...prev.incidents, newIncident],
      };
      saveToStorage(updated);
      return updated;
    });
    
    return newIncident;
  }, []);

  const updateIncident = useCallback((incidentId: string, updates: Partial<IncidentRecord>): void => {
    setData(prev => {
      const updated = {
        ...prev,
        incidents: prev.incidents.map(i => 
          i.id === incidentId ? { ...i, ...updates } : i
        ),
      };
      saveToStorage(updated);
      return updated;
    });
  }, []);

  const getIncidentsByUser = useCallback((userId: string): IncidentRecord[] => {
    return data.incidents.filter(i => i.userId === userId);
  }, [data.incidents]);

  // ============================================
  // FUNCIONES DE FEEDBACK/CALIFICACIONES
  // ============================================

  const addFeedback = useCallback((
    feedback: Omit<FeedbackRecord, 'id' | 'createdAt'>
  ): FeedbackRecord => {
    const newFeedback: FeedbackRecord = {
      ...feedback,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    
    setData(prev => {
      const updated = {
        ...prev,
        feedback: [...prev.feedback, newFeedback],
      };
      saveToStorage(updated);
      return updated;
    });
    
    return newFeedback;
  }, []);

  const getFeedbackByUser = useCallback((userId: string): FeedbackRecord[] => {
    return data.feedback.filter(f => f.userId === userId);
  }, [data.feedback]);

  // ============================================
  // FUNCIONES DE ACTIVIDADES
  // ============================================

  const addActivity = useCallback((
    activity: Omit<ActivityEvent, 'id'>
  ): ActivityEvent => {
    const newActivity: ActivityEvent = {
      ...activity,
      id: generateId(),
    };
    
    setData(prev => {
      const updated = {
        ...prev,
        activities: [...prev.activities, newActivity],
      };
      saveToStorage(updated);
      return updated;
    });
    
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
    
    const totalUsers = users.filter(u => !u.isAnonymous).length;
    const totalParticipations = participations.length;
    const totalIncidents = incidents.length;
    const avgRating = participations.length > 0
      ? (participations.reduce((sum, p) => sum + p.rating, 0) / participations.length).toFixed(1)
      : '0';
    
    return {
      totalUsers,
      totalParticipations,
      totalIncidents,
      avgRating: Number(avgRating),
      totalFeedback: feedback.length,
      satisfactionRate: feedback.length > 0
        ? ((feedback.filter(f => f.rating >= 4).length / feedback.length) * 100).toFixed(1)
        : '0',
    };
  }, [data.users, data.participations, data.incidents, data.feedback]);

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
          u.id,
          u.firstName,
          u.lastName,
          u.email,
          u.role,
          u.institution || '',
          new Date(u.registeredAt).toLocaleString('es-PE'),
          new Date(u.lastActiveAt).toLocaleString('es-PE'),
          u.isAnonymous ? 'Anónimo' : (u.isAdmin ? 'Admin' : 'Registrado'),
        ]);
        break;
        
      case 'participations':
        headers = ['ID', 'Usuario', 'Email', 'Calificación (1-5)', 'Comentario', 'Fecha', 'Perfil', 'Institución'];
        rows = data.participations.map(p => [
          p.id,
          `${p.firstName} ${p.lastName}`,
          p.email,
          p.rating.toString(),
          p.comment || '',
          new Date(p.createdAt).toLocaleString('es-PE'),
          p.role,
          p.institution || '',
        ]);
        break;
        
      case 'incidents':
        headers = ['ID', 'Usuario', 'Email', 'Punto', 'Tipo', 'Descripción', 'Estado', 'Fecha', 'Resuelto'];
        rows = data.incidents.map(i => [
          i.id,
          i.firstName ? `${i.firstName} ${i.lastName}` : 'Anónimo',
          i.email || '',
          i.pointName,
          i.type,
          i.description,
          i.status,
          new Date(i.createdAt).toLocaleString('es-PE'),
          i.resolvedAt ? new Date(i.resolvedAt).toLocaleString('es-PE') : '',
        ]);
        break;
        
      case 'feedback':
        headers = ['ID', 'Usuario', 'Email', 'Calificación', 'Comentario', 'Contexto', 'Fecha', 'Tipo Usuario'];
        rows = data.feedback.map(f => [
          f.id,
          f.firstName ? `${f.firstName} ${f.lastName}` : 'Anónimo',
          f.email || '',
          f.rating.toString(),
          f.comment || '',
          f.context,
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

  // ============================================
  // LIMPIEZA (SOLO PARA TESTING)
  // ============================================

  const clearAllData = useCallback(() => {
    if (confirm('¿Seguro que quieres borrar TODOS los datos? Esta acción no se puede deshacer.')) {
      localStorage.removeItem(STORAGE_KEY);
      setData(INITIAL_DATA);
      setLastSync(new Date().toISOString());
    }
  }, []);

  return {
    // Estado
    data,
    isLoading,
    lastSync,
    
    // Usuarios
    users: data.users,
    addUser,
    updateUser,
    getUserByEmail,
    getUserById,
    
    // Participaciones
    participations: data.participations,
    addParticipation,
    updateParticipation,
    getParticipationsByUser,
    
    // Incidencias
    incidents: data.incidents,
    addIncident,
    updateIncident,
    getIncidentsByUser,
    
    // Feedback/Calificaciones
    feedback: data.feedback,
    addFeedback,
    getFeedbackByUser,
    
    // Actividades
    activities: data.activities,
    addActivity,
    
    // Estadísticas
    getStats,
    
    // Exportación
    exportToCSV,
    downloadCSV,
    
    // Admin
    checkAdminAccess,
    ADMIN_EMAILS,
    
    // Utilidades
    clearAllData,
  };
}

// ============================================
// HOOK PARA VERIFICAR ACCESO ADMIN
// ============================================

export function useAdminAccess(userEmail?: string) {
  const { checkAdminAccess, ADMIN_EMAILS } = useCentralData();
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