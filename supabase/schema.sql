-- ESQUEMA SUPABASE PARA ECOUNCP
-- Ejecutar en Supabase SQL Editor

-- ============================================
-- EXTENSIONES
-- ============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================
-- TABLA DE PERFILES (extiende auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'estudiante_universitario',
  institution TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON public.profiles(is_admin);

-- ============================================
-- PUNTOS DE ACOPIO
-- ============================================
CREATE TABLE IF NOT EXISTS public.disposal_points (
  id TEXT PRIMARY KEY,
  code TEXT,
  name TEXT NOT NULL,
  reference_building TEXT,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  photo_url TEXT,
  conservation_state TEXT,
  accessibility TEXT,
  observations TEXT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bins en cada punto
CREATE TABLE IF NOT EXISTS public.point_bins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  point_id TEXT REFERENCES public.disposal_points(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  condition TEXT DEFAULT 'fair',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_point_bins_point_id ON public.point_bins(point_id);
CREATE INDEX IF NOT EXISTS idx_point_bins_category_id ON public.point_bins(category_id);

-- ============================================
-- INCIDENCIAS / REPORTES
-- ============================================
DO $$
BEGIN
  CREATE TYPE public.incident_status AS ENUM (
    'pending',
    'review',
    'in_progress',
    'resolved',
    'rejected'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END
$$;

CREATE TABLE IF NOT EXISTS public.incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  point_id TEXT REFERENCES public.disposal_points(id) ON DELETE SET NULL,
  point_name TEXT,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status incident_status DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_incidents_user_id ON public.incidents(user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_point_id ON public.incidents(point_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_created_at ON public.incidents(created_at DESC);

-- ============================================
-- PARTICIPACIONES
-- ============================================
CREATE TABLE IF NOT EXISTS public.participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  role TEXT,
  institution TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_registered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_participations_user_id ON public.participations(user_id);
CREATE INDEX IF NOT EXISTS idx_participations_created_at ON public.participations(created_at DESC);

-- ============================================
-- ACTIVIDADES (para analytics)
-- ============================================
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activities_user_id ON public.activities(user_id);
CREATE INDEX IF NOT EXISTS idx_activities_type ON public.activities(type);
CREATE INDEX IF NOT EXISTS idx_activities_created_at ON public.activities(created_at DESC);

-- ============================================
-- FEEDBACK / CALIFICACIONES
-- ============================================
CREATE TABLE IF NOT EXISTS public.feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name TEXT,
  last_name TEXT,
  email TEXT,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  context TEXT,
  survey_id TEXT,
  is_registered BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_user_id ON public.feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON public.feedback(created_at DESC);

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Habilitar RLS en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disposal_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_bins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLÍTICAS DE PERFILES
-- ============================================
-- Usuarios ven su propio perfil
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Usuarios actualizan su propio perfil
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Admins ven todos los perfiles
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT USING (public.is_admin());

-- ============================================
-- POLÍTICAS DE PUNTOS DE ACOPIO (LECTURA PÚBLICA)
-- ============================================
CREATE POLICY "Anyone can view active disposal points" ON public.disposal_points
  FOR SELECT USING (active = TRUE);

CREATE POLICY "Anyone can view point bins" ON public.point_bins
  FOR SELECT USING (TRUE);

-- Admins gestionan puntos
CREATE POLICY "Admins can manage disposal points" ON public.disposal_points
  FOR ALL USING (public.is_admin());

CREATE POLICY "Admins can manage point bins" ON public.point_bins
  FOR ALL USING (public.is_admin());

-- ============================================
-- POLÍTICAS DE INCIDENCIAS
-- ============================================
-- Usuarios ven sus propias incidencias
DROP POLICY IF EXISTS "Users can view own incidents" ON public.incidents;
CREATE POLICY "Users can view own incidents" ON public.incidents
  FOR SELECT USING (auth.uid() = user_id);

-- Usuarios crean sus propias incidencias
DROP POLICY IF EXISTS "Users can insert own incidents" ON public.incidents;
CREATE POLICY "Users can insert own incidents" ON public.incidents
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins ven todas las incidencias
DROP POLICY IF EXISTS "Admins can view all incidents" ON public.incidents;
CREATE POLICY "Admins can view all incidents" ON public.incidents
  FOR SELECT USING (public.is_admin());

-- Admins actualizan incidencias
DROP POLICY IF EXISTS "Admins can update incidents" ON public.incidents;
CREATE POLICY "Admins can update incidents" ON public.incidents
  FOR UPDATE USING (public.is_admin());

-- ============================================
-- POLÍTICAS DE PARTICIPACIONES
-- ============================================
DROP POLICY IF EXISTS "Users can view own participations" ON public.participations;
CREATE POLICY "Users can view own participations" ON public.participations
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own participations" ON public.participations;
CREATE POLICY "Users can insert own participations" ON public.participations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all participations" ON public.participations;
CREATE POLICY "Admins can view all participations" ON public.participations
  FOR SELECT USING (public.is_admin());

-- ============================================
-- POLÍTICAS DE ACTIVIDADES
-- ============================================
DROP POLICY IF EXISTS "Users can view own activities" ON public.activities;
CREATE POLICY "Users can view own activities" ON public.activities
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own activities" ON public.activities;
CREATE POLICY "Users can insert own activities" ON public.activities
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all activities" ON public.activities;
CREATE POLICY "Admins can view all activities" ON public.activities
  FOR SELECT USING (public.is_admin());

-- ============================================
-- POLÍTICAS DE FEEDBACK
-- ============================================
DROP POLICY IF EXISTS "Users can view own feedback" ON public.feedback;
CREATE POLICY "Users can view own feedback" ON public.feedback
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own feedback" ON public.feedback;
CREATE POLICY "Users can insert own feedback" ON public.feedback
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all feedback" ON public.feedback;
CREATE POLICY "Admins can view all feedback" ON public.feedback
  FOR SELECT USING (public.is_admin());

-- ============================================
-- FUNCIÓN PARA VERIFICAR ADMIN (SECURITY DEFINER)
-- ============================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT is_admin FROM public.profiles WHERE id = auth.uid();
$$;

-- ============================================
-- TRIGGER PARA ACTUALIZAR updated_at
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_disposal_points_updated_at
  BEFORE UPDATE ON public.disposal_points
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER trigger_incidents_updated_at
  BEFORE UPDATE ON public.incidents
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- TRIGGER PARA CREAR PERFIL AL REGISTRAR USUARIO
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name, email, role, is_admin)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'role', 'estudiante_universitario'),
    NEW.email IN ('antoniopomafrankjefri@gmail.com', 'castellanoslimaymantakahory@gmail.com')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_handle_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- STORAGE PARA FOTOS DE INCIDENCIAS
-- ============================================
-- Ejecutar en Supabase Dashboard > Storage:
-- INSERT INTO storage.buckets (id, name, public) VALUES ('incident-photos', 'incident-photos', FALSE);
--
-- Políticas de storage:
-- CREATE POLICY "Users can upload own incident photos" ON storage.objects
--   FOR INSERT WITH CHECK (bucket_id = 'incident-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Users can view own incident photos" ON storage.objects
--   FOR SELECT USING (bucket_id = 'incident-photos' AND auth.uid()::text = (storage.foldername(name))[1]);
-- CREATE POLICY "Admins can view all incident photos" ON storage.objects
--   FOR SELECT USING (bucket_id = 'incident-photos' AND public.is_admin());

-- ============================================
-- DATOS INICIALES: CATEGORÍAS (para referencia)
-- ============================================
-- Las categorías se mantienen en el frontend (categories.json)
-- pero aquí están para referencia de categorías válidas:
-- 'plastico', 'papel_carton', 'no_aprovechable', 'vidrio', 'metal', 'organico', 'peligroso'

-- ============================================
-- FUNCIÓN PARA ESTADÍSTICAS ADMIN
-- ============================================
CREATE OR REPLACE FUNCTION public.get_admin_stats()
RETURNS JSONB
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'totalUsers', (SELECT COUNT(*) FROM public.profiles WHERE is_admin = FALSE),
    'totalIncidents', (SELECT COUNT(*) FROM public.incidents),
    'pendingIncidents', (SELECT COUNT(*) FROM public.incidents WHERE status = 'pending'),
    'reviewIncidents', (SELECT COUNT(*) FROM public.incidents WHERE status = 'review'),
    'inProgressIncidents', (SELECT COUNT(*) FROM public.incidents WHERE status = 'in_progress'),
    'resolvedIncidents', (SELECT COUNT(*) FROM public.incidents WHERE status = 'resolved'),
    'rejectedIncidents', (SELECT COUNT(*) FROM public.incidents WHERE status = 'rejected'),
    'totalParticipations', (SELECT COUNT(*) FROM public.participations),
    'totalPoints', (SELECT COUNT(*) FROM public.disposal_points WHERE active = TRUE),
    'avgRating', (
      SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0)
      FROM public.participations WHERE rating IS NOT NULL
    ),
    'incidentsByType', (
      SELECT jsonb_object_agg(type, cnt) FROM (
        SELECT type, COUNT(*) as cnt FROM public.incidents GROUP BY type
      ) t
    ),
    'incidentsByStatus', (
      SELECT jsonb_object_agg(status, cnt) FROM (
        SELECT status, COUNT(*) as cnt FROM public.incidents GROUP BY status
      ) t
    )
  );
$$;

-- ============================================
-- HABILITAR REALTIME PARA TABLAS CRÍTICAS
-- ============================================
-- Ejecutar en Supabase Dashboard > Replication:
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.incidents;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.participations;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.activities;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.feedback;
-- ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;