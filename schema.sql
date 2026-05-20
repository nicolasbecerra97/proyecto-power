-- ============================================================
-- PROYECTO POWER NUTRICIÓN — Schema de base de datos
-- Motor: PostgreSQL (Supabase)
-- Todos los nombres de tablas y campos en español
-- ============================================================


-- ============================================================
-- 1. PACIENTES
-- Tabla principal. Un registro por paciente de Gino.
-- ============================================================
CREATE TABLE pacientes (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre                TEXT NOT NULL,
  email                 TEXT,
  telefono              TEXT,
  fecha_nacimiento      DATE,
  talla_cm              NUMERIC(5,1),
  objetivo              TEXT,                        -- "Definición", "Volumen", "Salud general", etc.
  dias_entrenamiento    INTEGER,                     -- cuántos días por semana entrena
  horario_entrenamiento TEXT,                        -- "Mañana", "Tarde", "Noche"
  notas                 TEXT,                        -- texto libre de la primera consulta
  estado                TEXT DEFAULT 'activo'
                        CHECK (estado IN ('activo', 'inactivo')),
  creado_en             TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actualizado_en        TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índice para búsqueda por nombre
CREATE INDEX idx_pacientes_nombre ON pacientes (nombre);
CREATE INDEX idx_pacientes_estado ON pacientes (estado);


-- ============================================================
-- 2. REGISTROS DE ANTROPOMETRÍA
-- Cada vez que Gino mide al paciente (primera consulta y controles)
-- Los resultados del software ISAK se cargan aquí manualmente.
-- ============================================================
CREATE TABLE registros_antropometria (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id           UUID NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  fecha                 DATE NOT NULL,
  numero_medicion       INTEGER DEFAULT 0,           -- 0 = primera consulta, 1, 2, 3...

  -- Básicos
  peso_kg               NUMERIC(5,2),
  talla_cm              NUMERIC(5,1),

  -- Fraccionamiento 5 masas (D. Kerr, 1988) — resultados del software ISAK
  pct_masa_adiposa      NUMERIC(5,2),
  kg_masa_adiposa       NUMERIC(5,2),
  pct_masa_muscular     NUMERIC(5,2),
  kg_masa_muscular      NUMERIC(5,2),
  pct_masa_osea         NUMERIC(5,2),
  kg_masa_osea          NUMERIC(5,2),
  pct_masa_residual     NUMERIC(5,2),
  kg_masa_residual      NUMERIC(5,2),
  pct_masa_piel         NUMERIC(5,2),
  kg_masa_piel          NUMERIC(5,2),

  -- Perímetros clave
  cintura_cm            NUMERIC(5,1),
  cadera_cm             NUMERIC(5,1),
  brazo_relajado_cm     NUMERIC(5,1),
  brazo_contraido_cm    NUMERIC(5,1),
  muslo_cm              NUMERIC(5,1),
  pantorrilla_cm        NUMERIC(5,1),

  -- Pliegues
  suma_6_pliegues       NUMERIC(6,2),
  indice_cintura_cadera NUMERIC(4,3),

  notas                 TEXT,
  creado_en             TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_antro_paciente_id ON registros_antropometria (paciente_id);
CREATE INDEX idx_antro_fecha       ON registros_antropometria (fecha);


-- ============================================================
-- 3. REGISTROS DE PESO
-- Martes y viernes — el paciente envía su peso en ayuna.
-- Phase 1: carga manual de Gino. Phase 2: desde WhatsApp.
-- ============================================================
CREATE TABLE registros_peso (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id UUID NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  fecha       DATE NOT NULL,
  peso_kg     NUMERIC(5,2) NOT NULL,
  dia_semana  TEXT,                         -- 'martes' | 'viernes'
  notas       TEXT,
  fuente      TEXT DEFAULT 'manual'
              CHECK (fuente IN ('manual', 'whatsapp', 'portal')),
  creado_en   TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_peso_paciente_id ON registros_peso (paciente_id);
CREATE INDEX idx_peso_fecha       ON registros_peso (fecha);

-- Evitar dos registros del mismo paciente en el mismo día
CREATE UNIQUE INDEX idx_peso_unico ON registros_peso (paciente_id, fecha);


-- ============================================================
-- 4. ALIMENTOS
-- Base de datos nutricional argentina.
-- Fuente principal: Open Food Facts (importación inicial).
-- Gino puede agregar o corregir alimentos manualmente.
-- ============================================================
CREATE TABLE alimentos (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre               TEXT NOT NULL,
  marca                TEXT,
  codigo_barras        TEXT,
  categoria            TEXT,                -- 'carnes', 'cereales', 'lacteos', 'vegetales', etc.

  -- Valores nutricionales por 100g
  calorias_100g        NUMERIC(7,2),
  proteinas_100g       NUMERIC(6,2),
  carbohidratos_100g   NUMERIC(6,2),
  grasas_100g          NUMERIC(6,2),
  fibra_100g           NUMERIC(6,2),
  sodio_100g           NUMERIC(7,2),       -- en mg

  -- Equivalencias caseras (texto libre)
  equivalencia_comun   TEXT,               -- ej: "1 taza ≈ 240ml", "1 rebanada ≈ 25g"

  -- Metadata de la fuente
  fuente               TEXT DEFAULT 'open_food_facts'
                       CHECK (fuente IN ('open_food_facts', 'manual', 'argenfoods')),
  off_id               TEXT UNIQUE,        -- ID de Open Food Facts para sincronización futura
  verificado           BOOLEAN DEFAULT FALSE,
  activo               BOOLEAN DEFAULT TRUE,

  creado_en            TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actualizado_en       TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_alimentos_nombre    ON alimentos (nombre);
CREATE INDEX idx_alimentos_marca     ON alimentos (marca);
CREATE INDEX idx_alimentos_categoria ON alimentos (categoria);
CREATE INDEX idx_alimentos_activo    ON alimentos (activo);

-- Búsqueda de texto completo en nombre y marca
CREATE INDEX idx_alimentos_busqueda ON alimentos
  USING gin(to_tsvector('spanish', nombre || ' ' || COALESCE(marca, '')));


-- ============================================================
-- 5. PLANES NUTRICIONALES
-- Un paciente puede tener varios planes a lo largo del tiempo.
-- Solo uno puede estar 'activo' a la vez.
-- ============================================================
CREATE TABLE planes_nutricionales (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  paciente_id              UUID NOT NULL REFERENCES pacientes(id) ON DELETE CASCADE,
  nombre                   TEXT NOT NULL,             -- "Plan Definición - Marzo 2026"
  estado                   TEXT DEFAULT 'activo'
                           CHECK (estado IN ('activo', 'archivado')),

  -- Objetivos calóricos y de macros del plan
  objetivo_calorias        INTEGER,
  objetivo_proteinas_g     INTEGER,
  objetivo_carbohidratos_g INTEGER,
  objetivo_grasas_g        INTEGER,

  -- Página 2 del PDF: consideraciones generales
  consideraciones          TEXT,

  creado_en                TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  actualizado_en           TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_planes_paciente_id ON planes_nutricionales (paciente_id);
CREATE INDEX idx_planes_estado      ON planes_nutricionales (estado);


-- ============================================================
-- 6. OPCIONES DE COMIDA
-- Desayuno Opción 1, Desayuno Opción 2, Almuerzo Opción 1, etc.
-- Reemplaza la grilla de columnas del Excel de Gino.
-- ============================================================
CREATE TABLE opciones_comida (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id              UUID NOT NULL REFERENCES planes_nutricionales(id) ON DELETE CASCADE,

  nombre_comida        TEXT NOT NULL,               -- 'Desayuno', 'Almuerzo', 'Merienda', 'Cena'
  orden                INTEGER NOT NULL,             -- 1, 2, 3, 4 — define el orden en el PDF
  numero_opcion        INTEGER NOT NULL,             -- 1, 2, 3 — opciones del mismo tiempo de comida

  -- Tipo: comida regular o sección de entrenamiento
  tipo                 TEXT DEFAULT 'regular'
                       CHECK (tipo IN ('regular', 'entrenamiento')),
  fase_entrenamiento   TEXT                          -- solo si tipo = 'entrenamiento'
                       CHECK (fase_entrenamiento IN ('pre', 'intra', 'post')),

  -- Totales calculados (se actualizan al agregar/quitar items)
  total_calorias       NUMERIC(7,2) DEFAULT 0,
  total_proteinas      NUMERIC(6,2) DEFAULT 0,
  total_carbohidratos  NUMERIC(6,2) DEFAULT 0,
  total_grasas         NUMERIC(6,2) DEFAULT 0,

  creado_en            TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_opciones_plan_id ON opciones_comida (plan_id);

-- Una sola combinación de plan + comida + número de opción
CREATE UNIQUE INDEX idx_opciones_unico
  ON opciones_comida (plan_id, nombre_comida, numero_opcion)
  WHERE tipo = 'regular';


-- ============================================================
-- 7. ITEMS DEL PLAN
-- Los alimentos individuales dentro de cada opción de comida.
-- Guarda un snapshot del nombre y macros al momento de crear
-- para que cambios futuros en la tabla alimentos no afecten
-- planes ya generados.
-- ============================================================
CREATE TABLE items_plan (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opcion_id             UUID NOT NULL REFERENCES opciones_comida(id) ON DELETE CASCADE,
  alimento_id           UUID REFERENCES alimentos(id),  -- puede ser NULL si alimento fue eliminado

  -- Snapshot del alimento al momento de agregar al plan
  nombre_alimento       TEXT NOT NULL,
  cantidad_gramos       NUMERIC(7,2) NOT NULL,
  equivalencia_texto    TEXT,                           -- "3 rebanadas", "4 cdas. soperas"

  -- Macros calculados para esta cantidad (no por 100g)
  calorias              NUMERIC(7,2),
  proteinas             NUMERIC(6,2),
  carbohidratos         NUMERIC(6,2),
  grasas                NUMERIC(6,2),

  orden                 INTEGER DEFAULT 0,              -- orden dentro de la opción
  creado_en             TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_items_opcion_id   ON items_plan (opcion_id);
CREATE INDEX idx_items_alimento_id ON items_plan (alimento_id);


-- ============================================================
-- FUNCIONES Y TRIGGERS
-- Actualizar totales de opciones_comida automáticamente
-- cuando se agregan, modifican o eliminan items_plan.
-- ============================================================

CREATE OR REPLACE FUNCTION actualizar_totales_opcion()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE opciones_comida
  SET
    total_calorias      = (SELECT COALESCE(SUM(calorias), 0)      FROM items_plan WHERE opcion_id = COALESCE(NEW.opcion_id, OLD.opcion_id)),
    total_proteinas     = (SELECT COALESCE(SUM(proteinas), 0)     FROM items_plan WHERE opcion_id = COALESCE(NEW.opcion_id, OLD.opcion_id)),
    total_carbohidratos = (SELECT COALESCE(SUM(carbohidratos), 0) FROM items_plan WHERE opcion_id = COALESCE(NEW.opcion_id, OLD.opcion_id)),
    total_grasas        = (SELECT COALESCE(SUM(grasas), 0)        FROM items_plan WHERE opcion_id = COALESCE(NEW.opcion_id, OLD.opcion_id))
  WHERE id = COALESCE(NEW.opcion_id, OLD.opcion_id);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_actualizar_totales
AFTER INSERT OR UPDATE OR DELETE ON items_plan
FOR EACH ROW EXECUTE FUNCTION actualizar_totales_opcion();


-- ============================================================
-- DATOS INICIALES — Categorías de alimentos
-- Para el filtro de búsqueda en el plan builder
-- ============================================================
INSERT INTO alimentos (nombre, categoria, calorias_100g, proteinas_100g, carbohidratos_100g, grasas_100g, equivalencia_comun, fuente, verificado) VALUES
-- Carnes y proteínas
('Pechuga de pollo cocida',   'carnes',    165, 31.0, 0.0,  3.6,  'filete mediano ≈ 150g',    'manual', true),
('Carne vacuna magra (bola de lomo)', 'carnes', 143, 21.4, 0.0, 6.0, 'bife mediano ≈ 150g', 'manual', true),
('Atún en agua',              'carnes',    116, 25.5, 0.0,  1.0,  '1 lata ≈ 140g',             'manual', true),
('Huevo entero',              'huevos',    155, 13.0, 1.1,  11.0, '1 unidad grande ≈ 60g',      'manual', true),
('Clara de huevo',            'huevos',     52, 10.9, 0.7,  0.2,  '1 clara ≈ 33g',             'manual', true),
-- Lácteos
('Yogur proteico',            'lacteos',   100, 15.0, 5.0,  1.5,  '1 pote ≈ 200g',             'manual', true),
('Ricota magra',              'lacteos',    130, 16.0, 4.0,  5.0,  '4 cdas. soperas ≈ 60g',    'manual', true),
('Queso port salut light',    'lacteos',    240, 20.0, 1.0,  17.0, '1 feta ≈ 30g',              'manual', true),
('Leche descremada',          'lacteos',     35,  3.4, 4.7,  0.1,  '1 vaso ≈ 200ml',           'manual', true),
('Queso blanco light',        'lacteos',     90, 12.0, 3.0,  3.0,  '2 cdas. soperas ≈ 60g',    'manual', true),
-- Cereales y farináceos
('Arroz blanco cocido',       'cereales',   130,  2.7, 28.2, 0.3,  '1 taza cocido ≈ 140g',     'manual', true),
('Arroz integral cocido',     'cereales',   111,  2.6, 23.0, 0.9,  '1 taza cocido ≈ 140g',     'manual', true),
('Fideos cocidos',            'cereales',   158,  5.8, 30.9, 0.9,  '1 taza cocida ≈ 140g',     'manual', true),
('Avena en hojuelas',         'cereales',   379, 13.2, 67.7, 6.5,  '1 taza ≈ 80g',             'manual', true),
('Pan francés',               'panificados',263,  8.9, 53.1, 1.5,  '1 rebanada ≈ 25g',         'manual', true),
('Galletas de arroz',         'panificados',387,  7.6, 80.5, 2.8,  '1 unidad ≈ 10g',           'manual', true),
-- Legumbres
('Lentejas cocidas',          'legumbres',  116,  9.0, 20.1, 0.4,  '1 taza cocida ≈ 200g',     'manual', true),
('Garbanzos cocidos',         'legumbres',  164,  8.9, 27.4, 2.6,  '1 taza cocida ≈ 180g',     'manual', true),
('Arvejas cocidas',           'legumbres',   84,  5.4, 15.6, 0.4,  '1 taza cocida ≈ 160g',     'manual', true),
-- Verduras y frutas
('Papa hervida',              'verduras',    87,  1.9, 20.1, 0.1,  '1 papa mediana ≈ 150g',    'manual', true),
('Banana',                    'frutas',      89,  1.1, 22.8, 0.3,  '1 unidad mediana ≈ 120g',  'manual', true),
-- Grasas y otros
('Aceite de oliva',           'aceites',    884,  0.0,  0.0, 100.0,'1 cda. sopera ≈ 10g',      'manual', true),
('Palta',                     'grasas',     160,  2.0,  9.0, 15.0, '1/2 unidad ≈ 75g',         'manual', true),
('Frutos secos mix',          'grasas',     607, 18.7, 14.0, 55.0, '1 puñado ≈ 30g',           'manual', true),
('Granola',                   'cereales',   471, 11.0, 61.0, 20.0, '1 porción ≈ 40g',          'manual', true),
('Mermelada light',           'otros',      123,  0.5, 30.0,  0.1, '1 cda. sopera ≈ 20g',      'manual', true),
('Dulce de membrillo',        'otros',      260,  0.5, 65.0,  0.3, '1 porción ≈ 50g',          'manual', true);
