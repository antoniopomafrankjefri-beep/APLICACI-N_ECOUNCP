// Cliente Supabase tipado para EcoUNCP
import { createClient } from '@supabase/supabase-js';

// Tipos de base de datos generados
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          first_name: string;
          last_name: string;
          email: string;
          role: string;
          institution: string | null;
          is_admin: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          first_name: string;
          last_name: string;
          email: string;
          role?: string;
          institution?: string | null;
          is_admin?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          first_name?: string;
          last_name?: string;
          email?: string;
          role?: string;
          institution?: string | null;
          is_admin?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      disposal_points: {
        Row: {
          id: string;
          code: string | null;
          name: string;
          reference_building: string | null;
          lat: number;
          lng: number;
          photo_url: string | null;
          conservation_state: string | null;
          accessibility: string | null;
          observations: string | null;
          active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          code?: string | null;
          name: string;
          reference_building?: string | null;
          lat: number;
          lng: number;
          photo_url?: string | null;
          conservation_state?: string | null;
          accessibility?: string | null;
          observations?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          code?: string | null;
          name?: string;
          reference_building?: string | null;
          lat?: number;
          lng?: number;
          photo_url?: string | null;
          conservation_state?: string | null;
          accessibility?: string | null;
          observations?: string | null;
          active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      point_bins: {
        Row: {
          id: string;
          point_id: string;
          category_id: string;
          quantity: number;
          condition: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          point_id: string;
          category_id: string;
          quantity?: number;
          condition?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          point_id?: string;
          category_id?: string;
          quantity?: number;
          condition?: string;
          created_at?: string;
        };
      };
      incidents: {
        Row: {
          id: string;
          user_id: string;
          point_id: string | null;
          point_name: string | null;
          type: string;
          description: string;
          photo_url: string | null;
          status: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          point_id?: string | null;
          point_name?: string | null;
          type: string;
          description: string;
          photo_url?: string | null;
          status?: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          user_id?: string;
          point_id?: string | null;
          point_name?: string | null;
          type?: string;
          description?: string;
          photo_url?: string | null;
          status?: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
          admin_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
      };
      participations: {
        Row: {
          id: string;
          user_id: string;
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          role: string | null;
          institution: string | null;
          rating: number | null;
          comment: string | null;
          is_registered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          role?: string | null;
          institution?: string | null;
          rating?: number | null;
          comment?: string | null;
          is_registered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          role?: string | null;
          institution?: string | null;
          rating?: number | null;
          comment?: string | null;
          is_registered?: boolean;
          created_at?: string;
        };
      };
      activities: {
        Row: {
          id: string;
          user_id: string;
          type: string;
          metadata: Record<string, unknown> | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          type: string;
          metadata?: Record<string, unknown> | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          type?: string;
          metadata?: Record<string, unknown> | null;
          created_at?: string;
        };
      };
      feedback: {
        Row: {
          id: string;
          user_id: string;
          first_name: string | null;
          last_name: string | null;
          email: string | null;
          rating: number | null;
          comment: string | null;
          context: string | null;
          survey_id: string | null;
          is_registered: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          rating?: number | null;
          comment?: string | null;
          context?: string | null;
          survey_id?: string | null;
          is_registered?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          first_name?: string | null;
          last_name?: string | null;
          email?: string | null;
          rating?: number | null;
          comment?: string | null;
          context?: string | null;
          survey_id?: string | null;
          is_registered?: boolean;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
    };
    Enums: {
      incident_status: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

// Cliente Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Variables de entorno Supabase no configuradas. Usando modo localStorage.');
}

export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

// Helpers para verificar configuración
export const isSupabaseConfigured = () => !!supabase;

// Tipos exportados para uso en la app
export type Profile = Database['public']['Tables']['profiles']['Row'];
export type DisposalPoint = Database['public']['Tables']['disposal_points']['Row'];
export type PointBin = Database['public']['Tables']['point_bins']['Row'];
export type Incident = Database['public']['Tables']['incidents']['Row'];
export type Participation = Database['public']['Tables']['participations']['Row'];
export type Activity = Database['public']['Tables']['activities']['Row'];
export type Feedback = Database['public']['Tables']['feedback']['Row'];

// Tipos para inserts
export type IncidentInsert = Database['public']['Tables']['incidents']['Insert'];
export type ParticipationInsert = Database['public']['Tables']['participations']['Insert'];
export type ActivityInsert = Database['public']['Tables']['activities']['Insert'];
export type FeedbackInsert = Database['public']['Tables']['feedback']['Insert'];

// Tipos compatibles con la app actual
export interface AppIncident {
  id: string;
  userId: string;
  pointId: string;
  pointName: string;
  type: string;
  description: string;
  photoUrl?: string;
  status: 'pending' | 'review' | 'in_progress' | 'resolved' | 'rejected';
  createdAt: string;
  resolvedAt?: string;
  adminNotes?: string;
  isRegistered: boolean;
}

export interface AppParticipation {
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

export interface AppActivity {
  id: string;
  userId: string;
  type: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export interface AppFeedback {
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

// Conversores
export function incidentToApp(incident: Incident): AppIncident {
  return {
    id: incident.id,
    userId: incident.user_id,
    pointId: incident.point_id || '',
    pointName: incident.point_name || '',
    type: incident.type,
    description: incident.description,
    photoUrl: incident.photo_url || undefined,
    status: incident.status,
    createdAt: incident.created_at,
    resolvedAt: incident.resolved_at || undefined,
    adminNotes: incident.admin_notes || undefined,
    isRegistered: true, // En Supabase siempre registrado
  };
}

export function participationToApp(p: Participation): AppParticipation {
  return {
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
  };
}

export function activityToApp(a: Activity): AppActivity {
  return {
    id: a.id,
    userId: a.user_id,
    type: a.type,
    timestamp: a.created_at,
    metadata: a.metadata || undefined,
  };
}

export function feedbackToApp(f: Feedback): AppFeedback {
  return {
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
  };
}