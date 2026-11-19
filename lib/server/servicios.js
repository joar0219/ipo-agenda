import { createClient } from '@supabase/supabase-js';
import {
  esAdministradora,
  esDominioGlobal,
  generarPin,
  hashPin,
  verificarPin,
} from './seguridad.js';

/**
 * Capa de datos del servidor. Todas las operaciones usan la clave de servicio,
 * que es el único modo seguro de acceder a tablas con RLS estricto.
 */

const COLUMNAS_PERFIL = `
  id,
  nombre_completo,
  telefono,
  rol,
  sede_id,
  activo,
  notas,
  requiere_cambio_pin,
  created_at,
  updated_at,
  sedes ( id, nombre, ciudad, departamento )
`;

const COLUMNAS_PERFIL_CON_PIN = `
  id,
  nombre_completo,
  telefono,
  rol,
  sede_id,
  activo,
  notas,
  pin_acceso,
  requiere_cambio_pin,
  sedes ( nombre, ciudad )
`;

export function clienteAdmin(config) {
  if (!config.supabaseUrl) {
    throw Object.assign(new Error('VITE_SUPABASE_URL no está configurado'), { status: 500 });
  }

  if (config.serviceRoleKey) {
    return createClient(config.supabaseUrl, config.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  // Modo desarrollo sin clave de servicio: RLS debe permitir lectura temporal.
  // Nunca debe ocurrir en producción (ver supabase_rls_seguro.sql).
  if (config.esProduccion) {
    throw Object.assign(
      new Error('SUPABASE_SERVICE_ROLE_KEY no está configurado en producción'),
      { status: 500 },
    );
  }

  console.warn(
    '[ipo-agenda] SUPABASE_SERVICE_ROLE_KEY no definido: usando clave anónima en desarrollo.',
  );
  return createClient(config.supabaseUrl, config.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function normalizarTelefono(valor) {
  const digitos = String(valor || '').replace(/\D/g, '');
  if (digitos.length === 10 && digitos.startsWith('3')) return `+57${digitos}`;
  if (digitos.length === 12 && digitos.startsWith('57')) return `+${digitos}`;
  return digitos ? `+${digitos}` : '';
}

function soloDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

function texto(valor, maximo = 500) {
  if (typeof valor !== 'string') return '';
  return valor.trim().slice(0, maximo);
}

/** Perfil seguro para enviar al cliente: nunca incluye pin_acceso. */
export function perfilPublico(perfil) {
  if (!perfil) return null;
  const seguro = { ...perfil };
  delete seguro.pin_acceso;
  return {
    ...seguro,
    esDominioGlobal: esDominioGlobal(seguro.rol),
    esAdministradora: esAdministradora(seguro.rol),
  };
}

export async function buscarPerfilPorTelefono(admin, telefono) {
  const normalizado = normalizarTelefono(telefono);
  if (!normalizado) return null;

  const { data: exacto, error: errorExacto } = await admin
    .from('perfiles')
    .select(COLUMNAS_PERFIL_CON_PIN)
    .eq('telefono', normalizado)
    .maybeSingle();

  if (!errorExacto && exacto) return exacto;

  // Compatibilidad con números almacenados con espacios o formatos distintos.
  const digitos = soloDigitos(normalizado);
  const { data: candidatos, error } = await admin
    .from('perfiles')
    .select(COLUMNAS_PERFIL_CON_PIN)
    .limit(500);

  if (error) throw error;
  return (candidatos || []).find((p) => soloDigitos(p.telefono) === digitos) || null;
}

export async function buscarPerfilPorId(admin, id) {
  const { data, error } = await admin
    .from('perfiles')
    .select(COLUMNAS_PERFIL)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function listarPerfiles(admin, filtros = {}) {
  let consulta = admin.from('perfiles').select(COLUMNAS_PERFIL).order('nombre_completo', { ascending: true });
  if (filtros.rol) consulta = consulta.eq('rol', filtros.rol);
  if (filtros.activo !== undefined) consulta = consulta.eq('activo', filtros.activo);

  const { data, error } = await consulta;
  if (error) throw error;
  return data || [];
}

export async function crearPerfil(admin, datos) {
  const nombreCompleto = texto(datos.nombreCompleto, 200);
  const telefono = normalizarTelefono(datos.telefono);

  if (!nombreCompleto || !telefono || !/^\+\d{7,15}$/.test(telefono)) {
    throw Object.assign(new Error('nombreCompleto y telefono son obligatorios y deben ser válidos'), {
      status: 400,
    });
  }

  const pin = datos.pin ? String(datos.pin).replace(/\D/g, '') : generarPin();
  if (!/^\d{4,8}$/.test(pin)) {
    throw Object.assign(new Error('El PIN debe tener entre 4 y 8 dígitos'), { status: 400 });
  }

  const { data, error } = await admin
    .from('perfiles')
    .insert([
      {
        nombre_completo: nombreCompleto,
        telefono,
        rol: texto(datos.rol, 60) || 'Pastor',
        sede_id: datos.sedeId || null,
        activo: datos.activo !== false,
        notas: texto(datos.notas, 1000) || null,
        pin_acceso: hashPin(pin),
        requiere_cambio_pin: true,
        updated_at: new Date().toISOString(),
      },
    ])
    .select(COLUMNAS_PERFIL)
    .single();

  if (error?.code === '23505') {
    throw Object.assign(new Error('El teléfono ya está registrado'), { status: 409 });
  }
  if (error) throw error;

  // El PIN temporal se entrega una sola vez al administrador que lo crea.
  return { perfil: data, pinTemporal: pin };
}

export async function actualizarPerfil(admin, id, datos) {
  const campos = {};
  if (datos.nombreCompleto !== undefined) campos.nombre_completo = texto(datos.nombreCompleto, 200);
  if (datos.rol !== undefined) campos.rol = texto(datos.rol, 60);
  if (datos.sedeId !== undefined) campos.sede_id = datos.sedeId || null;
  if (datos.activo !== undefined) campos.activo = Boolean(datos.activo);
  if (datos.notas !== undefined) campos.notas = texto(datos.notas, 1000) || null;
  campos.updated_at = new Date().toISOString();

  const { data, error } = await admin
    .from('perfiles')
    .update(campos)
    .eq('id', id)
    .select(COLUMNAS_PERFIL)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function cambiarPin(admin, id, pinActual, pinNuevo) {
  const { data: perfil, error: errorLectura } = await admin
    .from('perfiles')
    .select('id, pin_acceso')
    .eq('id', id)
    .maybeSingle();

  if (errorLectura) throw errorLectura;
  if (!perfil) {
    throw Object.assign(new Error('Perfil no encontrado'), { status: 404 });
  }

  if (pinActual !== undefined && !verificarPin(pinActual, perfil.pin_acceso)) {
    throw Object.assign(new Error('El PIN actual es incorrecto'), { status: 403 });
  }

  const nuevo = String(pinNuevo || '').replace(/\D/g, '');
  if (!/^\d{4,8}$/.test(nuevo)) {
    throw Object.assign(new Error('El PIN debe tener entre 4 y 8 dígitos'), { status: 400 });
  }

  const { data, error } = await admin
    .from('perfiles')
    .update({
      pin_acceso: hashPin(nuevo),
      requiere_cambio_pin: false,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select(COLUMNAS_PERFIL)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function eliminarPerfil(admin, id) {
  const { data, error } = await admin.from('perfiles').delete().eq('id', id).select('id');
  if (error) throw error;
  return Boolean(data?.length);
}

/** Migra un PIN en texto plano a hash durante un login válido. */
export async function migrarPinSiEsPlano(admin, perfil, pin) {
  if (!perfil?.pin_acceso || perfil.pin_acceso.startsWith('scrypt$')) return;
  await admin
    .from('perfiles')
    .update({ pin_acceso: hashPin(pin), updated_at: new Date().toISOString() })
    .eq('id', perfil.id);
}
