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

-- 3. Los PINes nunca se guardan en texto plano: se almacena un hash scrypt.
--    Formato generado por lib/server/seguridad.js: scrypt$<salt>$<hash>
UPDATE public.perfiles
SET pin_acceso = CASE telefono
  WHEN '+57 311 387 0976' THEN 'scrypt$d46befd95b75aeadbe62063af0905f4b$7ccb71d88724fc387286c97cef90db3d721068347031342e09631f990d0716823bcfd28179754d142853abb59e99e6f16430d724a6e8147de21b8d9ddd2e9657'
  WHEN '+57 310 427 8831' THEN 'scrypt$ed6f573907582c4af41272a7363c3c46$de898ba5bd669deb3bdec6bc504c8bff71b18717a14fd2261a450fcf14a2c697f6ed9131fa1988baa6cb39d3459e23133d33fbae89852496b2bc955e1e7a4ff8'
  WHEN '+57 310 857 0176' THEN 'scrypt$a1618c7c5a8dcc7a1391af7a280e7d12$e5a6707a8aee2ad38fcf668ad3252cf963dbf270165f25ea89b75355aa86f0026b05374376c8dded71d07cd1d4fe1743a9724f8c2438a744dd9ec9d2f4afe851'
  WHEN '+57 312 747 6470' THEN 'scrypt$9ec9d0c4de152311cace896a9f485782$f2dee09edb3c0464d910289d81b84ef528699c56772f802e3e9415bd4d74bb60ea4e78475638629f73706b1c9e9b95d59a5a15891d53d06888aa81f386ea7597'
  WHEN '+57 321 643 3191' THEN 'scrypt$0843233bcf945ebcc3cb99f012068a22$1d181da7395f0967d32928825396bceff51f161efcf0f62a6d95d9ecc704d3403713b888815a1f1581d831f684e897fd21455edda92630667b0fb72d7d6fc86d'
  ELSE NULL
END
WHERE pin_acceso IS NOT NULL AND pin_acceso NOT LIKE 'scrypt$%';

-- Los PINes no validos (sin hash) dejan de funcionar hasta ser reasignados.
UPDATE public.perfiles SET pin_acceso = NULL WHERE pin_acceso NOT LIKE 'scrypt$%';

-- 4. Bucket de soportes privado. El servidor emitirá URLs firmadas.
UPDATE storage.buckets
SET public = false
WHERE id = 'soportes-institucionales';

-- 5. Concesiones mínimas: el rol anon no necesita acceso directo a estas tablas.
--    (RLS ya deniega; esto es defensa en profundidad.)
REVOKE ALL ON public.perfiles FROM anon;
REVOKE ALL ON public.agenda FROM anon;
REVOKE ALL ON public.deberes FROM anon;
REVOKE ALL ON public.entregas_deberes FROM anon;
REVOKE ALL ON public.sedes FROM anon;

-- Nota: service_role mantiene todos los privilegios y no está afectado por RLS.
