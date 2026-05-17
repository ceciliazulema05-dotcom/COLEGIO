-- ============================================================
-- COLEGIO JOSEFA ORTIZ - Sistema de Calificaciones
-- Schema para Supabase
-- ============================================================

-- Configuración de la escuela (una sola fila)
CREATE TABLE IF NOT EXISTS school_config (
  id INTEGER PRIMARY KEY DEFAULT 1,
  nombre TEXT DEFAULT 'COLEGIO JOSEFA ORTIZ DE DOMÍNGUEZ PREPARATORIA',
  ciclo TEXT DEFAULT '2025-2026',
  direccion TEXT DEFAULT 'Javier Mina No. 264 Los Mochis, Ahome, Sinaloa.',
  clave TEXT DEFAULT '25PBH0127G',
  telefono TEXT DEFAULT '6688-181765',
  director TEXT DEFAULT 'Lic. Francisco Palma Alvarado',
  subdirector TEXT DEFAULT 'Prof. José Daniel Moreno Guerrero'
);

INSERT INTO school_config DEFAULT VALUES ON CONFLICT (id) DO NOTHING;

-- Grupos
CREATE TABLE IF NOT EXISTS grupos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL,           -- "201"
  semestre TEXT DEFAULT 'II',     -- "II"
  ciclo TEXT DEFAULT '2026-A',    -- "2026-A"
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Materias
CREATE TABLE IF NOT EXISTS materias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL UNIQUE,
  orden INTEGER DEFAULT 0,
  es_taller BOOLEAN DEFAULT FALSE
);

-- Insertar materias del currículo
INSERT INTO materias (nombre, orden, es_taller) VALUES
  ('LENGUA Y COMUNICACIÓN II', 1, false),
  ('INGLÉS II', 2, false),
  ('PENSAMIENTO MATEMÁTICO II', 3, false),
  ('CULTURA DIGITAL II', 4, false),
  ('CIENCIAS NATURALES,EXPERIMENTALES Y TECNOLOGÍA II', 5, false),
  ('TALLER DE CIENCIAS I', 6, false),
  ('PENSAMIENTO FILOSÓFICO Y HUMANIDADES II', 7, false),
  ('CIENCIAS SOCIALES II', 8, false),
  ('LABORATORIO DE LENGUAS', 9, false),
  ('PLAY LAB', 10, false),
  ('DEPORTE', 11, false),
  ('TALLER', 12, true)
ON CONFLICT (nombre) DO NOTHING;

-- Alumnos
CREATE TABLE IF NOT EXISTS alumnos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grupo_id UUID REFERENCES grupos(id) ON DELETE CASCADE,
  numero INTEGER,
  nombre TEXT NOT NULL,
  taller TEXT,   -- "DIBUJO", "MÚSICA", "DANZA", etc.
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(grupo_id, nombre)
);

-- Parciales (periodos de evaluación)
CREATE TABLE IF NOT EXISTS parciales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  grupo_id UUID REFERENCES grupos(id) ON DELETE CASCADE,
  numero INTEGER NOT NULL,  -- 1, 2, 3, 4
  mes TEXT,                 -- "FEBRERO", "MARZO", "ABRIL", "MAYO"
  UNIQUE(grupo_id, numero)
);

-- Calificaciones por parcial
CREATE TABLE IF NOT EXISTS calificaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alumno_id UUID REFERENCES alumnos(id) ON DELETE CASCADE,
  materia_id UUID REFERENCES materias(id) ON DELETE CASCADE,
  parcial_id UUID REFERENCES parciales(id) ON DELETE CASCADE,
  calificacion NUMERIC(4,1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(alumno_id, materia_id, parcial_id)
);

-- Ordinarios (calificación de examen ordinario)
CREATE TABLE IF NOT EXISTS ordinarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alumno_id UUID REFERENCES alumnos(id) ON DELETE CASCADE,
  materia_id UUID REFERENCES materias(id) ON DELETE CASCADE,
  calificacion NUMERIC(4,1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(alumno_id, materia_id)
);

-- ============================================================
-- Vistas útiles
-- ============================================================

-- Vista: concentrado completo
CREATE OR REPLACE VIEW v_concentrado AS
SELECT
  a.id AS alumno_id,
  a.numero,
  a.nombre AS alumno,
  a.taller,
  g.nombre AS grupo,
  g.semestre,
  g.ciclo,
  m.id AS materia_id,
  m.nombre AS materia,
  m.orden AS materia_orden,
  p.numero AS parcial_num,
  p.mes,
  c.calificacion,
  o.calificacion AS ordinario
FROM alumnos a
JOIN grupos g ON a.grupo_id = g.id
CROSS JOIN materias m
LEFT JOIN parciales p ON p.grupo_id = g.id
LEFT JOIN calificaciones c ON c.alumno_id = a.id AND c.materia_id = m.id AND c.parcial_id = p.id
LEFT JOIN ordinarios o ON o.alumno_id = a.id AND o.materia_id = m.id
ORDER BY a.numero, m.orden, p.numero;

-- RLS (Row Level Security) - habilitar según necesidad
ALTER TABLE grupos ENABLE ROW LEVEL SECURITY;
ALTER TABLE alumnos ENABLE ROW LEVEL SECURITY;
ALTER TABLE materias ENABLE ROW LEVEL SECURITY;
ALTER TABLE parciales ENABLE ROW LEVEL SECURITY;
ALTER TABLE calificaciones ENABLE ROW LEVEL SECURITY;
ALTER TABLE ordinarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE school_config ENABLE ROW LEVEL SECURITY;

-- Políticas permisivas para anon (ajustar según auth)
CREATE POLICY "allow_all_grupos" ON grupos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_alumnos" ON alumnos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_materias" ON materias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_parciales" ON parciales FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_calificaciones" ON calificaciones FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_ordinarios" ON ordinarios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "allow_all_config" ON school_config FOR ALL USING (true) WITH CHECK (true);
