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
    FOR politica IN SELECT polname FROM pg_policies WHERE schemaname = 'public' AND tablename = tabla LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', politica, tabla);
    END LOOP;
  END LOOP;
END $$;

-- storage.objects también debe limpiarse (políticas anteriores del bucket)
DROP POLICY IF EXISTS "Acceso publico lectura soportes" ON storage.objects;
DROP POLICY IF EXISTS "Subida de soportes institucionales" ON storage.objects;
DROP POLICY IF EXISTS "Actualizacion de soportes institucionales" ON storage.objects;

-- 2. RLS activo SIN políticas = denegar por defecto para anon/authenticated.
--    La clave de servicio (service_role) bypasa RLS y es la única que opera.
ALTER TABLE public.sedes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agenda ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deberes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.entregas_deberes ENABLE ROW LEVEL SECURITY;

-- 3. Revocar PINes históricos en texto plano. El repositorio NO contiene PINes
--    (ni en claro ni como hash de un PIN conocido): el administrador los asigna
--    desde /api/usuarios/:id (PATCH), que los hashea con scrypt.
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
