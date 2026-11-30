# PLAN DE IMPLEMENTACIÓN - ECOUNCP CENTRALIZADO

## ANÁLISIS ACTUAL

### Tecnologías existentes:
- React 19 + TypeScript + Vite (PWA)
- localStorage para TODO (usuarios, reportes, participaciones, actividades, incidencias)
- BroadcastChannel + CustomEvent para sync cross-tab (client-side only)
- Auth personalizada con bcrypt + js-cookie (solo cliente)
- Datos estáticos en JSON (categories, items, points - 78 puntos)
- Admin panel funcional PERO con fallos de seguridad críticos

### PROBLEMAS CRÍTICOS IDENTIFICADOS:

1. **❌ BASE DE DATOS**: Todo en localStorage - NO hay datos compartidos entre usuarios/dispositivos
2. **❌ SEGURIDAD ADMIN**: `isAdmin` en localStorage modificable por cualquiera; password compartido `ecouncp2026admin`
3. **❌ FOTOS**: Base64 en localStorage (insostenible)
4. **❌ AUTENTICACIÓN**: Sin validación servidor, tokens solo en cookies
5. **❌ SINCRONIZACIÓN**: Solo cross-tab, no persiste entre dispositivos
6. **❌ MIS PARTICIPACIONES**: Bug - muestra "iniciar sesión" aunque usuario registrado (race condition en isLoading)

---

## FASE 1: CONFIGURACIÓN SUPABASE (Base de datos centralizada)

### 1.1 Instalar dependencias Supabase
```bash
npm install @supabase/supabase-js
```

### 1.2 Configurar cliente Supabase
- `src/lib/supabase.ts` - Cliente tipado
- Variables de entorno en `.env` (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)

### 1.3 Esquema de base de datos (PostgreSQL + RLS)
```sql
-- Tabla usuarios (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'estudiante_universitario',
  institution TEXT,
  is_admin BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Puntos de acopio (datos existentes migrados)
CREATE TABLE disposal_points (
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
CREATE TABLE point_bins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  point_id TEXT REFERENCES disposal_points(id),
  category_id TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  condition TEXT DEFAULT 'fair',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Reportes/Incidencias
CREATE TABLE incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  point_id TEXT REFERENCES disposal_points(id),
  point_name TEXT,
  type TEXT NOT NULL,
  description TEXT NOT NULL,
  photo_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','review','in_progress','resolved','rejected')),
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

-- Participaciones
CREATE TABLE participations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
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

-- Actividades (para analytics)
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  type TEXT NOT NULL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Feedback/Calificaciones
CREATE TABLE feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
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

-- Políticas RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE participations ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE disposal_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE point_bins ENABLE ROW LEVEL SECURITY;

-- Políticas: usuarios ven solo sus datos
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);

-- Políticas: incidentes
CREATE POLICY "Users can view own incidents" ON incidents FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own incidents" ON incidents FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all incidents" ON incidents FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);
CREATE POLICY "Admins can update incidents" ON incidents FOR UPDATE USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Políticas: participaciones
CREATE POLICY "Users can view own participations" ON participations FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own participations" ON participations FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all participations" ON participations FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Políticas: actividades
CREATE POLICY "Users can view own activities" ON activities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own activities" ON activities FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all activities" ON activities FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Políticas: feedback
CREATE POLICY "Users can view own feedback" ON feedback FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own feedback" ON feedback FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins can view all feedback" ON feedback FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Políticas: puntos de acopio (lectura pública)
CREATE POLICY "Anyone can view disposal points" ON disposal_points FOR SELECT USING (active = true);
CREATE POLICY "Anyone can view point bins" ON point_bins FOR SELECT USING (true);

-- Políticas: admins gestionan puntos
CREATE POLICY "Admins can manage disposal points" ON disposal_points FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);
CREATE POLICY "Admins can manage point bins" ON point_bins FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
);

-- Función para verificar admin
CREATE OR REPLACE FUNCTION is_admin() RETURNS BOOLEAN AS $$
  SELECT is_admin FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;
```

---

## FASE 2: MIGRACIÓN DE HOOKS Y COMPONENTES

### 2.1 Nuevo hook `useSupabaseAuth.ts`
- Reemplaza `useUserRegistry` para auth real con Supabase
- Maneja sesión, perfil, admin check via RLS

### 2.2 Nuevo hook `useSupabaseData.ts`
- Reemplaza `useCentralData` 
- CRUD real con Supabase + Realtime subscriptions
- Mantiene API compatible con componentes existentes

### 2.3 Migración de componentes:
- `IncidentReportModal` → Sube fotos a Supabase Storage
- `MisReportes` → Consulta Supabase con RLS
- `MiParticipacion` → Consulta Supabase + fix race condition
- `RegistroParticipacion` → Guarda en Supabase
- `AdminPanel` → Verifica admin via `is_admin()` function + RLS

---

## FASE 3: CORRECCIONES CRÍTICAS INMEDIATAS (Sin Supabase aún)

### 3.1 Fix `MiParticipacion` - Race condition
```typescript
// Esperar a que termine isLoading ANTES de verificar isRegistered
if (isLoading) return <Loading />;
if (!isRegistered || !profile) return <LoginPrompt />;
```

### 3.2 Fix Admin Security - Eliminar password compartido
- Solo acceso via email autorizado verificado contra Supabase
- Eliminar `ecouncp2026admin` fallback

### 3.3 Fix RegistroParticipacion - Verificar participación existente correctamente

---

## FASE 4: STORAGE PARA FOTOS

### 4.1 Supabase Storage bucket: `incident-photos`
- Políticas: usuarios suben sus fotos, admins ven todas
- Transformaciones: resize, compresión automática

---

## FASE 5: REALTIME Y SINCRONIZACIÓN

### 5.1 Suscripciones Realtime en `useSupabaseData`
- `incidents`, `participations`, `feedback`, `activities`
- Actualización automática UI sin recargar

---

## FASE 6: TESTING Y VALIDACIÓN

### 6.1 Pruebas obligatorias según prompt maestro

---

## ARCHIVOS A CREAR/MODIFICAR

### Nuevos:
1. `src/lib/supabase.ts` - Cliente Supabase tipado
2. `src/hooks/useSupabaseAuth.ts` - Auth real
3. `src/hooks/useSupabaseData.ts` - Data layer real
4. `src/types/supabase.ts` - Tipos generados
5. `supabase/schema.sql` - Esquema completo
6. `.env.example` - Variables de entorno

### Modificar:
1. `src/hooks/useUserRegistry.ts` → Deprecated, migrar a useSupabaseAuth
2. `src/hooks/useCentralData.ts` → Deprecated, migrar a useSupabaseData
3. `src/components/Incident/IncidentReportModal.tsx` → Upload fotos
4. `src/components/Incident/MisReportes.tsx` → Fix + Supabase
5. `src/components/Participation/MiParticipacion.tsx` → Fix race condition + Supabase
6. `src/components/Registration/RegistroParticipacion.tsx` → Supabase
7. `src/components/AdminPanel.tsx` → Auth real + Supabase
8. `src/App.tsx` → Inicializar Supabase auth

---

## PRÓXIMOS PASOS INMEDIATOS

1. **Crear estructura Supabase** (schema.sql)
2. **Instalar @supabase/supabase-js**
3. **Implementar cliente y hooks**
4. **Migrar componentes críticos**
5. **Probar flujo completo**

¿Procedo con la implementación? Necesitarás proporcionar:
- `VITE_SUPABASE_URL` 
- `VITE_SUPABASE_ANON_KEY`

(Si no tienes proyecto Supabase, puedo guiarte para crearlo gratis en supabase.com)