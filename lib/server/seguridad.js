import crypto from 'node:crypto';

/**
 * Seguridad compartida: hash de PIN, tokens HMAC firmados y control de acceso.
 * Sin dependencias externas: usa solo `node:crypto` (timing-safe).
 */

const DURACION_SESION_SEGUNDOS = 8 * 60 * 60;

/** Roles con dominio global sobre todas las sedes. */
export const ROLES_DOMINIO_GLOBAL = new Set([
  'Presidente Nacional',
  'Presidente_Nacional',
  'Presidente',
  'Presbitero',
  'Presbítero',
  'Presbítero Principal',
  'Administracion',
  'Administración',
  'Administración y Contabilidad',
  'Administradora Zonal',
  'Contabilidad',
  'Abogado',
  'Asesoría Jurídica',
  'Directiva_Nacional',
]);

export function esDominioGlobal(rol) {
  return ROLES_DOMINIO_GLOBAL.has(String(rol || '').trim());
}

export function esAdministradora(rol) {
  const normal = String(rol || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return normal.includes('administrac') || normal === 'abogado' || normal.includes('juridic');
}

/** Hash de PIN con scrypt + sal aleatoria. Formato: scrypt$<salt>$<hash> */
export function hashPin(pin) {
  const sal = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(pin), sal, 64).toString('hex');
  return `scrypt$${sal}$${hash}`;
}

/**
 * Verifica un PIN contra un valor almacenado.
 * Acepta temporalmente PINes en texto plano para permitir la migración,
 * pero el llamador debe actualizarlos a hash en cuanto se validen.
 */
export function verificarPin(pin, almacenado) {
  if (!pin || !almacenado) return false;
  const candidato = Buffer.from(String(pin));

  if (String(almacenado).startsWith('scrypt$')) {
    const [, sal, hashHex] = String(almacenado).split('$');
    if (!sal || !hashHex) return false;
    const calculado = crypto.scryptSync(String(pin), sal, 64);
    const esperado = Buffer.from(hashHex, 'hex');
    return calculado.length === esperado.length && crypto.timingSafeEqual(calculado, esperado);
  }

  const guardado = Buffer.from(String(almacenado));
  return candidato.length === guardado.length && crypto.timingSafeEqual(candidato, guardado);
}

export function pinEsHash(almacenado) {
  return String(almacenado || '').startsWith('scrypt$');
}

/** Genera un PIN numérico de 6 dígitos criptográficamente aleatorio. */
export function generarPin() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, '0');
}

/** Firma un JWT HS256 usando SESSION_SECRET. */
export function firmarToken(payload, secreto, expiraEn = DURACION_SESION_SEGUNDOS) {
  if (!secreto) throw new Error('SESSION_SECRET no está configurado');

  const ahora = Math.floor(Date.now() / 1000);
  const cabecera = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const cuerpo = Buffer.from(
    JSON.stringify({ ...payload, iat: ahora, exp: ahora + expiraEn }),
  ).toString('base64url');
  const firma = crypto
    .createHmac('sha256', secreto)
    .update(`${cabecera}.${cuerpo}`)
    .digest('base64url');

  return `${cabecera}.${cuerpo}.${firma}`;
}

/** Verifica firma, expiración y estructura. Devuelve null si no es válido. */
export function verificarToken(token, secreto) {
  if (!secreto || typeof token !== 'string') return null;
  const partes = token.split('.');
  if (partes.length !== 3) return null;

  const [cabecera, cuerpo, firma] = partes;
  const firmaEsperada = crypto
    .createHmac('sha256', secreto)
    .update(`${cabecera}.${cuerpo}`)
    .digest('base64url');

  const a = Buffer.from(firma);
  const b = Buffer.from(firmaEsperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(cuerpo, 'base64url').toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Extrae la sesión verificada de la cabecera Authorization: Bearer <token>. */
export function sesionDePeticion(req, config) {
  const cabecera = req.headers?.authorization || '';
  const coincidencia = /^Bearer\s+(\S+)$/i.exec(cabecera);
  if (!coincidencia) return null;
  return verificarToken(coincidencia[1], config.sessionSecret);
}

export function responderJson(res, codigo, datos) {
  res.statusCode = codigo;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(datos));
}

/** Middleware de autorización para handlers serverless y para server.js. */
export function requerirSesion(req, res, config, opciones = {}) {
  const sesion = sesionDePeticion(req, config);
  if (!sesion) {
    responderJson(res, 401, {
      success: false,
      codigo: 401,
      mensaje: 'Se requiere un token de acceso válido.',
    });
    return null;
  }

  if (opciones.global && !sesion.esDominioGlobal) {
    responderJson(res, 403, {
      success: false,
      codigo: 403,
      mensaje: 'Esta operación requiere dominio global.',
    });
    return null;
  }

  if (opciones.admin && !sesion.esAdministradora) {
    responderJson(res, 403, {
      success: false,
      codigo: 403,
      mensaje: 'Esta operación requiere privilegios de administración.',
    });
    return null;
  }

  return sesion;
}

/** Control básico de intentos fallidos por número (se reinicia al reiniciar la instancia). */
const intentos = new Map();

export function registrarIntentoFallido(clave, limite = 5, bloqueoSegundos = 15 * 60) {
  const ahora = Date.now();
  const registro = intentos.get(clave) || { count: 0, bloqueadoHasta: 0 };

  if (registro.bloqueadoHasta > ahora) {
    intentos.set(clave, registro);
    return { bloqueado: true, restantes: 0, segundos: Math.ceil((registro.bloqueadoHasta - ahora) / 1000) };
  }

  registro.count += 1;
  if (registro.count >= limite) {
    registro.bloqueadoHasta = ahora + bloqueoSegundos * 1000;
    registro.count = 0;
  }
  intentos.set(clave, registro);
  return { bloqueado: registro.bloqueadoHasta > ahora, restantes: Math.max(0, limite - registro.count) };
}

export function limpiarIntentos(clave) {
  intentos.delete(clave);
}
