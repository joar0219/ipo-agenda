-- ==============================================================================
-- MIGRACIÓN DE SEGURIDAD — IPO GESTIÓN
-- ==============================================================================
-- IMPORTANTE: aplicar SOLO después de migrar el frontend para usar las APIs
-- serverless. Con RLS estricto, las consultas directas desde el navegador
-- con la clave anónima dejarán de funcionar (es exactamente el objetivo).
--
-- Modelo: el navegador NO accede a la BD. Todas las operaciones pasan por
-- /api/*, que usa SUPABASE_SERVICE_ROLE_KEY y verifica un token firmado.
-- ==============================================================================

-- 1. Eliminar TODAS las políticas permisivas anteriores
DO $$
DECLARE
  tabla TEXT;
  politica TEXT;
BEGIN
  FOR tabla IN SELECT unnest(ARRAY['sedes','perfiles','agenda','deberes','entregas_deberes']) LOOP
    FOR politica IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tabla LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', politica, tabla);
    END LOOP;
  END LOOP;
END $$;

-- storage.objects también debe limpiarse (políticas anteriores del bucket)
DROP POLICY IF EXISTS "Acceso publico lectura soportes" ON storage.objects;
DROP POLICY IF EXISTS "Subida de soportes institucionales" ON storage.objects;
DROP POLICY IF EXISTS "Actualizacion de soportes institucionales" ON storage.objects;

-- 2. Asegurar columnas de seguridad en perfiles y sedes
ALTER TABLE public.perfiles ADD COLUMN IF NOT EXISTS pin_acceso TEXT;
ALTER TABLE public.perfiles ADD COLUMN IF NOT EXISTS requiere_cambio_pin BOOLEAN DEFAULT TRUE;
ALTER TABLE public.perfiles ADD COLUMN IF NOT EXISTS activo BOOLEAN DEFAULT TRUE;
ALTER TABLE public.perfiles ADD COLUMN IF NOT EXISTS notas TEXT;

ALTER TABLE public.sedes ADD COLUMN IF NOT EXISTS zona TEXT DEFAULT 'Zona Sur-Occidente';
ALTER TABLE public.sedes ADD COLUMN IF NOT EXISTS direccion TEXT DEFAULT 'Calle Principal Centro';
ALTER TABLE public.sedes ADD COLUMN IF NOT EXISTS horarios JSONB;

-- 3. Activar Row Level Security estricto (denegar por defecto a internet)
ALTER TABLE public.sedes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deberes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entregas_deberes ENABLE ROW LEVEL SECURITY;

-- 4. Hashear con scrypt los PINes de los líderes oficiales y revocar cualquier texto plano
UPDATE public.perfiles
SET pin_acceso = 'scrypt$d8d128b76e956996bea888074a02e673$75372495ef606accceb45970ec844ff5789f18a5e4fe072b85f88c6d6e1f7b82b7d888ef13629a37fbcd6d9f38e85306d170630c7c7f2e44088fb6937753a728',
    requiere_cambio_pin = FALSE
WHERE telefono LIKE '%3113870976';

UPDATE public.perfiles
SET pin_acceso = 'scrypt$2a7590093e079c8efed9e705e5dfd327$8ddeeaf5c42183d07477f48395a840a278b3dcf72a32ede03168391f43803fff129693c360d08c8f98cbd048fd2ed1b4305a525359059477d5dec2f7a8989c69',
    requiere_cambio_pin = FALSE
WHERE telefono LIKE '%3104278831';

UPDATE public.perfiles
SET pin_acceso = 'scrypt$f59c0cc33bd6c25d38091710c57b50e8$89e92f097c2ae9cc6e1ae2eaf3f73c23a7d61a659ce439b58ce40e6fae279d0a1712ccf22e3b63ddcb216436006f33e87b9955329c0154ccdff8c7e3f0956e59',
    requiere_cambio_pin = FALSE
WHERE telefono LIKE '%3108570176';

UPDATE public.perfiles
SET pin_acceso = 'scrypt$1b39067502a447958a8f80828e8a440f$5e14cd5bff7a0304918b92a2c9cbef7c29d16f71d915b31c7b65adecbfb200aa4b3434b39c392f43dcc6d882fe5681d240ff0cc8c0f6a2ed0705e7c3678b1b5a',
    requiere_cambio_pin = FALSE
WHERE telefono LIKE '%3127476470';

UPDATE public.perfiles
SET pin_acceso = 'scrypt$a2ad9e199f2f9346c2cc350b10feb97c$6e5028ca710eb6e4e8885e7ce22f2f4b09d8f982ecb72b4b5cc529806d8ac7db163af737a2dd0ed78b875a64c6ecda8ea8d54ac71cd608311464df6604078595',
    requiere_cambio_pin = FALSE
WHERE telefono LIKE '%3216433191';

-- Revocar cualquier otro PIN histórico que no esté hasheado
UPDATE public.perfiles
SET pin_acceso = NULL,
    requiere_cambio_pin = TRUE
WHERE pin_acceso IS NULL OR pin_acceso NOT LIKE 'scrypt$%';

-- 4. Bucket de soportes privado. El servidor emitirá URLs firmadas.
UPDATE storage.buckets
SET public = false
WHERE id = 'soportes-institucionales';

-- 5. Concesiones mínimas: el rol anon no necesita acceso directo a estas tablas.
--    (RLS ya deniega; esto es defensa en profundidad.)
REVOKE ALL ON public.perfiles FROM anon, authenticated;
REVOKE ALL ON public.agenda FROM anon, authenticated;
REVOKE ALL ON public.deberes FROM anon, authenticated;
REVOKE ALL ON public.entregas_deberes FROM anon, authenticated;
REVOKE ALL ON public.sedes FROM anon, authenticated;

-- Nota: service_role mantiene todos los privilegios y no está afectado por RLS.
--
-- Después de aplicar esta migración, asigne PINes temporales con:
-- PATCH /api/usuarios/:id  { "pinNuevo": "......" }  (dominio global)
-- El servidor los hashea con scrypt y obliga al cambio en el primer ingreso.
