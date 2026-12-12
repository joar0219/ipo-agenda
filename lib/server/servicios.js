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
  sedes ( id, nombre, ciudad, departamento, direccion, zona, horarios, telefono_contacto )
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

// ---------------------------------------------------------------------------
// Sedes, agenda, deberes y soportes
// ---------------------------------------------------------------------------

export const BUCKET_SOPORTES = 'soportes-institucionales';
const URL_FIRMADA_SEGUNDOS = 60 * 60;

export async function listarSedes(admin) {
  const { data, error } = await admin
    .from('sedes')
    .select('*')
    .order('nombre', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function actualizarSede(admin, id, datos) {
  const campos = {};
  if (datos.direccion !== undefined) campos.direccion = texto(datos.direccion, 300);
  if (datos.horarios !== undefined) {
    if (!Array.isArray(datos.horarios) || datos.horarios.length > 50) {
      throw Object.assign(new Error('El cronograma de horarios no es válido'), { status: 400 });
    }
    campos.horarios = datos.horarios;
  }

  const { data, error } = await admin
    .from('sedes')
    .update(campos)
    .eq('id', id)
    .select('*')
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

/** Filtro de dominio aplicado en servidor: el cliente no decide qué ve. */
export function agendaVisiblePara(eventos, sesion) {
  return (eventos || []).filter((evento) => {
    // El dominio global ve todas las sedes y todas las agenda personales.
    if (sesion.esDominioGlobal) return true;
    if (evento.tipo_alcance === 'Nacional_IPO' || evento.tipo_alcance === 'Zonal') return true;
    if (evento.tipo_alcance === 'Personal' || evento.tipo_alcance === 'Descanso') {
      return !evento.usuario_id || evento.usuario_id === sesion.sub;
    }
    // Local: solo la sede propia.
    if (!evento.sede_id || !sesion.sedeId) return true;
    return evento.sede_id === sesion.sedeId;
  });
}

export function puedeEliminarEvento(evento, sesion) {
  if (sesion.esDominioGlobal) return true;
  // Los eventos IPO/zonal solo los gestiona el dominio global.
  if (evento.tipo_alcance === 'Nacional_IPO' || evento.tipo_alcance === 'Zonal') return false;
  if (evento.usuario_id) return evento.usuario_id === sesion.sub;
  return !evento.sede_id || !sesion.sedeId || evento.sede_id === sesion.sedeId;
}

export async function listarAgenda(admin, sesion) {
  const { data, error } = await admin
    .from('agenda')
    .select('*')
    .order('fecha_inicio', { ascending: true });
  if (error) throw error;
  return agendaVisiblePara(data || [], sesion);
}

const ALCANCES_PERMITIDOS = new Set(['Nacional_IPO', 'Zonal', 'Local', 'Personal', 'Descanso']);

export async function crearEvento(admin, sesion, datos) {
  const titulo = texto(datos.titulo, 200);
  const alcance = texto(datos.tipoAlcance || datos.tipo_alcance, 30) || 'Local';
  const inicio = datos.fechaInicio || datos.fecha_inicio;
  const fin = datos.fechaFin || datos.fecha_fin;

  if (!titulo || !inicio || !fin || !ALCANCES_PERMITIDOS.has(alcance)) {
    throw Object.assign(new Error('Título, fechas y alcance son obligatorios'), { status: 400 });
  }
  if (new Date(fin) <= new Date(inicio)) {
    throw Object.assign(new Error('La fecha de finalización debe ser posterior al inicio'), { status: 400 });
  }
  if (!sesion.esDominioGlobal && (alcance === 'Nacional_IPO' || alcance === 'Zonal')) {
    throw Object.assign(new Error('Solo el dominio global puede publicar eventos IPO'), { status: 403 });
  }

  const { data, error } = await admin
    .from('agenda')
    .insert([
      {
        titulo,
        descripcion: texto(datos.descripcion, 2000) || null,
        tipo_alcance: alcance,
        fecha_inicio: new Date(inicio).toISOString(),
        fecha_fin: new Date(fin).toISOString(),
        es_obligatorio: alcance === 'Personal' ? false : Boolean(datos.esObligatorio),
        // Identidad y sede se toman del token; jamás del cuerpo enviado.
        usuario_id: sesion.sub,
        sede_id: sesion.sedeId || null,
      },
    ])
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

export async function eliminarEvento(admin, sesion, id) {
  const { data: evento, error: errorLectura } = await admin
    .from('agenda')
    .select('id, usuario_id, sede_id, tipo_alcance')
    .eq('id', id)
    .maybeSingle();
  if (errorLectura) throw errorLectura;
  if (!evento) {
    throw Object.assign(new Error('Evento no encontrado'), { status: 404 });
  }
  if (!puedeEliminarEvento(evento, sesion)) {
    throw Object.assign(new Error('No tienes permiso para eliminar esta actividad'), { status: 403 });
  }

  const { error } = await admin.from('agenda').delete().eq('id', id);
  if (error) throw error;
  return true;
}

/** Convierte rutas internas del bucket en URLs firmadas de corta duración. */
export async function urlSoporte(admin, valor) {
  if (!valor) return null;
  if (/^https?:\/\//i.test(valor)) return valor;

  try {
    const { data, error } = await admin.storage
      .from(BUCKET_SOPORTES)
      .createSignedUrl(valor, URL_FIRMADA_SEGUNDOS);
    if (error || !data?.signedUrl) return null;
    return data.signedUrl;
  } catch {
    return null;
  }
}

export async function listarDeberes(admin, sesion) {
  const { data: deberes, error: errorDeberes } = await admin
    .from('deberes')
    .select('*')
    .eq('activo', true)
    .order('fecha_limite', { ascending: true });
  if (errorDeberes) throw errorDeberes;

  const esAuditor = sesion.esAdministradora || sesion.esDominioGlobal;
  let consulta = admin
    .from('entregas_deberes')
    .select(esAuditor ? '*, perfiles(nombre_completo, telefono)' : '*');
  if (!esAuditor) consulta = consulta.eq('usuario_id', sesion.sub);

  const { data: entregas, error: errorEntregas } = await consulta;
  if (errorEntregas) throw errorEntregas;

  const entregasSeguras = await Promise.all(
    (entregas || []).map(async (entrega) => ({
      ...entrega,
      archivo_url: await urlSoporte(admin, entrega.archivo_url),
    })),
  );

  return { deberes: deberes || [], entregas: entregasSeguras };
}

export async function crearDeber(admin, sesion, datos) {
  const titulo = texto(datos.titulo, 200);
  const descripcion = texto(datos.descripcion, 2000);
  const fechaLimite = datos.fechaLimite || datos.fecha_limite;
  const prioridad = texto(datos.prioridad, 10) || 'MEDIA';

  if (!titulo || !descripcion || !fechaLimite || !/^\d{4}-\d{2}-\d{2}$/.test(String(fechaLimite))) {
    throw Object.assign(new Error('Título, descripción y fecha límite son obligatorios'), { status: 400 });
  }
  if (!['ALTA', 'MEDIA', 'BAJA'].includes(prioridad)) {
    throw Object.assign(new Error('Prioridad no válida'), { status: 400 });
  }

  const { data, error } = await admin
    .from('deberes')
    .insert([
      {
        titulo,
        descripcion,
        asignado_por: `${sesion.nombre || 'Administración Zonal'} (Administración Zonal)`,
        rol_destino: 'Pastor',
        fecha_limite: fechaLimite,
        prioridad,
        requiere_adjunto: datos.requiereAdjunto !== false,
        activo: true,
      },
    ])
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function guardarEntrega(admin, sesion, datos) {
  const deberId = datos.deberId || datos.deber_id;
  const estado = texto(datos.estado, 20) || 'completado';
  if (!deberId || !['pendiente', 'completado'].includes(estado)) {
    throw Object.assign(new Error('Deber o estado no válido'), { status: 400 });
  }

  const campos = {
    deber_id: deberId,
    usuario_id: sesion.sub,
    estado,
    fecha_entrega: estado === 'completado' ? new Date().toISOString() : null,
  };
  if (datos.archivoUrl) campos.archivo_url = texto(datos.archivoUrl, 1000);

  const { data, error } = await admin
    .from('entregas_deberes')
    .upsert(campos, { onConflict: 'deber_id,usuario_id' })
    .select('*')
    .single();
  if (error) throw error;
  return { ...data, archivo_url: await urlSoporte(admin, data.archivo_url) };
}

const MIME_SOPORTES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const MIME_POR_EXTENSION = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};
// Límite por debajo del cuerpo máximo de Vercel (4.5 MB) tras codificar base64.
const TAMANO_MAXIMO_SOPORTE = 3 * 1024 * 1024;

export async function subirSoporte(admin, sesion, datos) {
  const deberId = datos.deberId || datos.deber_id;
  const archivo = datos.archivo || {};
  const mime = texto(archivo.tipo || archivo.tipoMime, 100).toLowerCase();
  const contenido = String(archivo.contenidoBase64 || archivo.contenido || '');
  const extension = texto(archivo.nombre, 200).split('.').pop()?.toLowerCase() || '';

  if (!deberId) throw Object.assign(new Error('Falta el identificador del deber'), { status: 400 });
  if (!MIME_SOPORTES.has(mime) || MIME_POR_EXTENSION[extension] !== mime) {
    throw Object.assign(new Error('Solo se admiten archivos PDF, PNG, JPG o WEBP'), { status: 400 });
  }
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(contenido)) {
    throw Object.assign(new Error('El archivo enviado no es válido'), { status: 400 });
  }

  const bytes = Buffer.from(contenido, 'base64');
  if (!bytes.length || bytes.length > TAMANO_MAXIMO_SOPORTE) {
    throw Object.assign(new Error('El archivo debe tener entre 1 byte y 3 MB'), { status: 400 });
  }

  const ruta = `${sesion.sub}/${deberId}_${Date.now()}.${extension}`;
  const { error: errorUpload } = await admin.storage
    .from(BUCKET_SOPORTES)
    .upload(ruta, bytes, { contentType: mime, upsert: true });
  if (errorUpload) throw errorUpload;

  const { data: entrega, error: errorEntrega } = await admin
    .from('entregas_deberes')
    .upsert(
      {
        deber_id: deberId,
        usuario_id: sesion.sub,
        estado: 'completado',
        archivo_url: ruta,
        fecha_entrega: new Date().toISOString(),
      },
      { onConflict: 'deber_id,usuario_id' },
    )
    .select('*')
    .single();
  if (errorEntrega) throw errorEntrega;

  return { url: await urlSoporte(admin, ruta), entrega };
}
