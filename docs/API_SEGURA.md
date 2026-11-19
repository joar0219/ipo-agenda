# API segura de IPO Gestión

Este documento describe el contrato de las APIs protegidas y los pasos necesarios para desplegarlas.

## Variables de entorno requeridas

| Variable | Dónde | Descripción |
|---|---|---|
| `VITE_SUPABASE_URL` | Cliente + servidor | URL del proyecto (pública) |
| `VITE_SUPABASE_ANON_KEY` | Cliente + servidor | Clave pública (no es un secreto) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Solo servidor** | Omite RLS; nunca usar en el navegador |
| `SESSION_SECRET` | **Solo servidor** | Secreto HMAC para firmar tokens (≥32 chars aleatorios) |
| `ALLOWED_ORIGIN` | **Solo servidor** | Orígenes CORS permitidos, separados por comas |

Generar el secreto:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

> ⚠️ Si el workspace contuvo un `VERCEL_OIDC_TOKEN`, rótalo desde Vercel. No basta con borrarlo del disco.

## Flujo de autenticación

1. El cliente envía `POST /api/auth/login` con `{ "telefono": "+573113870976", "codigo": "387097" }`.
2. El servidor busca el perfil, verifica el PIN con `scrypt` en tiempo constante y comprueba `activo`.
3. Si es válido, emite un token **HS256** con `sub`, `rol`, `esDominioGlobal`, `esAdministradora`, `sedeId` y `exp` (8 h).
4. El cliente envía el token en cada petición: `Authorization: Bearer <token>`.
5. `GET /api/auth/me` valida el token y recarga el perfil desde la BD (revoca accesos si la cuenta fue suspendida).

El PIN **nunca** se compara ni se almacena en el navegador. La respuesta de login jamás incluye `pin_acceso`.

## Endpoints

| Método | Ruta | Autorización | Descripción |
|---|---|---|---|
| `POST` | `/api/auth/login` | Pública (con rate limit) | Verifica PIN y emite token |
| `GET` | `/api/auth/me` | Token | Perfil vigente del usuario |
| `POST` | `/api/auth/demo` | **Solo desarrollo** (404 en producción) | Token de sustentación sin PINes en el bundle |
| `GET` | `/api/usuarios` | Token | Directorio, sin `pin_acceso` |
| `POST` | `/api/usuarios` | Dominio global | Alta; PIN hashear y se devuelve una vez |
| `GET` | `/api/usuarios/:id` | Propietario o dominio global | Detalle |
| `PUT` | `/api/usuarios/:id` | Dominio global | Editar perfil/rol |
| `PATCH` | `/api/usuarios/:id` | Propietario (PIN actual) o global | Cambiar PIN |
| `DELETE` | `/api/usuarios/:id` | Dominio global | Desvincular miembro |
| `GET` | `/api/sedes` | Token | Catálogo de congregaciones |
| `PUT` | `/api/sedes/:id` | Dominio global | Dirección y horarios |
| `GET` | `/api/agenda` | Token | Agenda ya filtrada por dominio/sede/usuario |
| `POST` | `/api/agenda` | Token (identidad del token) | Alta de actividad |
| `DELETE` | `/api/agenda/:id` | Creador o dominio global | Baja de actividad |
| `GET` | `/api/deberes` | Token | Deberes y entregas visibles para la sesión |
| `POST` | `/api/deberes` | Administración o dominio global | Emitir deber |
| `PATCH` | `/api/entregas` | Token (propietario) | Marcar pendiente/completado |
| `POST` | `/api/entregas/archivo` | Token (propietario) | Soporte en bucket privado + URL firmada |

`VITE_API_BASE_URL` solo se usa en desarrollo (por defecto `http://localhost:3000`,
arrancable con `npm run api`). En producción el frontend llama a `/api` del mismo
origen. Sin `ALLOWED_ORIGIN`, producción no emite cabeceras CORS.

## Cambios frente a la versión anterior

- Eliminado el fallback que aceptaba **cualquier** teléfono + código en `server.js`.
- Eliminados los PINes hardcodeados del bundle, del panel demo y del esquema semilla; la verificación ocurre solo en servidor.
- `esDominioGlobal` / `esAdministradora` se calculan desde el **rol de BD**, no desde `localStorage`.
- Las respuestas de error ya no incluyen `error.message` (evita fuga de detalles internos).
- CORS configurable por origen en lugar de `*`.
- Rate limit básico por número de teléfono (en memoria; se recomienda reforzarlo en BD/Edge).

## Orden de despliegue

1. Configurar las variables de entorno en Vercel.
2. Subir este código y verificar `POST /api/auth/login` y `GET /api/auth/me`.
3. Migrar el frontend para usar estas APIs en lugar de consultas directas a Supabase.
4. **Solo entonces** aplicar `supabase_rls_seguro.sql`. Aplicarlo antes deja la UI sin datos, que es precisamente lo que se busca: que el anon key ya no pueda leer nada.
5. Hacer privado el bucket `soportes-institucionales` y emitir URLs firmadas desde el servidor.

## Estado de la migración

- [x] Capa de seguridad compartida (`lib/server/`)
- [x] Login con verificación server-side y token firmado
- [x] APIs de usuarios, sedes, agenda, deberes y entregas protegidas por rol
- [x] Servidor local alineado con las APIs serverless
- [x] Frontend usando `/api/*` en vez de Supabase directo
- [x] Modo Sustentación limitado a `import.meta.env.DEV` (`/api/auth/demo` da 404 en producción)
- [x] PINes eliminados del bundle, del panel demo y del esquema semilla
- [x] Bucket privado + URLs firmadas + validación MIME/tamaño en servidor
- [x] Migración SQL de RLS y revocación de PINes (preparada, **sin aplicar**)
- [ ] Configurar `SESSION_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` y `ALLOWED_ORIGIN` en Vercel
- [ ] Rotar `VERCEL_OIDC_TOKEN` expuesto en `.env.local`
- [ ] Asignar PINes temporales a los perfiles semilla mediante `PATCH /api/usuarios/:id`
- [ ] Aplicar `supabase_rls_seguro.sql` en producción
- [ ] Verificar despliegue con `npm run lint`, `npm test`, `npm run build` y prueba de login
