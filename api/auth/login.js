import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import {
  esDominioGlobal,
  esAdministradora,
  firmarToken,
  limpiarIntentos,
  registrarIntentoFallido,
  verificarPin,
} from '../../lib/server/seguridad.js';
import {
  buscarPerfilPorTelefono,
  clienteAdmin,
  migrarPinSiEsPlano,
  normalizarTelefono,
  perfilPublico,
} from '../../lib/server/servicios.js';

/**
 * POST /api/auth/login
 * Verifica teléfono + PIN contra Supabase y emite un token firmado (HS256).
 * La comparación del PIN ocurre siempre en el servidor.
 */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  }

  let cuerpo = req.body || {};
  if (typeof cuerpo === 'string') {
    try {
      cuerpo = JSON.parse(cuerpo);
    } catch {
      cuerpo = {};
    }
  }

  const { telefono, codigo } = cuerpo;

  if (!telefono || !codigo) {
    return res.status(400).json({
      success: false,
      codigo: 400,
      mensaje: 'Se requieren { telefono, codigo }.',
    });
  }

  const claveIntento = normalizarTelefono(telefono) || String(telefono);
  const estadoBloqueo = registrarIntentoFallido(claveIntento);
  if (estadoBloqueo.bloqueado) {
    return res.status(429).json({
      success: false,
      codigo: 429,
      mensaje: `Demasiados intentos fallidos. Intente de nuevo en ${estadoBloqueo.segundos} segundos.`,
    });
  }

  try {
    if (!config.sessionSecret) {
      throw Object.assign(new Error('SESSION_SECRET no está configurado'), { status: 500 });
    }

    const admin = clienteAdmin(config);
    const perfil = await buscarPerfilPorTelefono(admin, telefono);
    const pinValido = Boolean(perfil && verificarPin(codigo, perfil.pin_acceso));

    if (!perfil || !pinValido) {
      const estado = registrarIntentoFallido(claveIntento);
      return res.status(401).json({
        success: false,
        codigo: 401,
        mensaje: 'Credenciales inválidas.',
        intentosRestantes: estado.restantes,
      });
    }

    if (perfil.activo === false) {
      return res.status(403).json({
        success: false,
        codigo: 403,
        mensaje: 'Esta cuenta está suspendida. Contacte a Administración Zonal.',
      });
    }

    // Migración transparente de PINes históricos en texto plano.
    await migrarPinSiEsPlano(admin, perfil, codigo);

    limpiarIntentos(claveIntento);

    const usuario = perfilPublico(perfil);
    const token = firmarToken(
      {
        sub: usuario.id,
        rol: usuario.rol,
        esDominioGlobal: esDominioGlobal(usuario.rol),
        esAdministradora: esAdministradora(usuario.rol),
        sedeId: usuario.sede_id || null,
        nombre: usuario.nombre_completo,
      },
      config.sessionSecret,
    );

    return res.status(200).json({
      success: true,
      codigo: 200,
      mensaje: 'Autenticación exitosa en IPO Gestión',
      data: {
        tokenAcceso: token,
        tipoToken: 'Bearer',
        expiraEn: 8 * 60 * 60,
        usuario: {
          id: usuario.id,
          telefono: usuario.telefono,
          nombreCompleto: usuario.nombre_completo,
          rol: usuario.rol,
          sede: usuario.sedes?.nombre || null,
          ciudad: usuario.sedes?.ciudad || null,
          esDominioGlobal: usuario.esDominioGlobal,
          esAdministradora: usuario.esAdministradora,
          requiereCambioPin: Boolean(usuario.requiere_cambio_pin),
        },
      },
    });
  } catch (error) {
    // No se exponen mensajes internos: solo un código seguro para soporte.
    console.error('[auth/login]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje:
        codigo === 500 ? 'Error interno del servidor de autenticación.' : error.message,
    });
  }
}
