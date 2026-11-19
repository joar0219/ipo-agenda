import fs from 'node:fs';
import path from 'node:path';

/**
 * Configuración centralizada del servidor.
 * En Vercel las variables llegan por process.env; al ejecutar `node server.js`
 * se cargan también desde el .env local (sin sobrescribir las del sistema).
 */

let envLocalCargado = false;

export function cargarEnvLocal() {
  if (envLocalCargado) return;
  envLocalCargado = true;

  try {
    const ruta = path.resolve(process.cwd(), '.env');
    if (!fs.existsSync(ruta)) return;

    for (const linea of fs.readFileSync(ruta, 'utf8').split(/\r?\n/)) {
      const recorte = linea.trim();
      if (!recorte || recorte.startsWith('#')) continue;

      const indice = recorte.indexOf('=');
      if (indice === -1) continue;

      const clave = recorte.slice(0, indice).trim();
      const valor = recorte
        .slice(indice + 1)
        .trim()
        .replace(/^['"]|['"]$/g, '');

      if (clave && valor && process.env[clave] === undefined) {
        process.env[clave] = valor;
      }
    }
  } catch {
    // En serverless el sistema de archivos puede no ser escribible/legible;
    // las variables de entorno de la plataforma tienen prioridad.
  }
}

export function obtenerConfig() {
  cargarEnvLocal();

  const esProduccion =
    process.env.VERCEL_ENV === 'production' || process.env.NODE_ENV === 'production';
  // En producción, sin ALLOWED_ORIGIN no se emite cabecera CORS: solo mismo origen.
  const origenConfigurado =
    process.env.ALLOWED_ORIGIN || (esProduccion ? '' : '*');
  const origenes = origenConfigurado
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

  return {
    supabaseUrl:
      process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '',
    supabaseAnonKey:
      process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY || '',
    sessionSecret: process.env.SESSION_SECRET || '',
    origenes,
    esProduccion,
  };
}

/** Aplica CORS restringido y devuelve el origen permitido para esta petición. */
export function aplicarCors(req, res, config) {
  const permitidos = config.origenes;
  if (!permitidos.length) return null;

  const origen = req.headers?.origin;
  let origenRespuesta = permitidos[0];
  if (permitidos.includes('*')) {
    origenRespuesta = '*';
  } else if (origen && permitidos.includes(origen)) {
    origenRespuesta = origen;
  }

  res.setHeader('Access-Control-Allow-Origin', origenRespuesta);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (origenRespuesta !== '*') {
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }

  return origenRespuesta;
}
