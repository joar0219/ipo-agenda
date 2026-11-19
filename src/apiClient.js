/**
 * Cliente de las APIs seguras del servidor.
 * El navegador nunca habla directamente con Supabase para datos protegidos.
 */

const BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? 'http://localhost:3000' : '');

const CLAVE_TOKEN = 'ipo_token_acceso';

export function leerToken() {
  try {
    return localStorage.getItem(CLAVE_TOKEN) || sessionStorage.getItem(CLAVE_TOKEN) || null;
  } catch {
    return null;
  }
}

export function guardarToken(token, recordar = true) {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
    if (recordar) localStorage.setItem(CLAVE_TOKEN, token);
    else sessionStorage.setItem(CLAVE_TOKEN, token);
  } catch {
    // Almacenamiento no disponible: la sesión vivirá solo en memoria.
  }
}

export function borrarToken() {
  try {
    localStorage.removeItem(CLAVE_TOKEN);
    sessionStorage.removeItem(CLAVE_TOKEN);
  } catch {
    // Nada que limpiar.
  }
}

export async function api(ruta, { metodo = 'GET', cuerpo, token = leerToken(), senal } = {}) {
  const cabeceras = { Accept: 'application/json' };
  if (cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let respuesta;
  try {
    respuesta = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: senal,
    });
  } catch {
    throw Object.assign(new Error('No se pudo conectar con el servidor.'), { status: 0 });
  }

  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw Object.assign(new Error(datos.mensaje || 'Error en la petición.'), {
      status: respuesta.status,
      data: datos,
    });
  }
  return datos;
}
