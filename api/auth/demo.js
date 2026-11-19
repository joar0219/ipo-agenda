import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import {
  esAdministradora,
  esDominioGlobal,
  firmarToken,
} from '../../lib/server/seguridad.js';
import {
  buscarPerfilPorTelefono,
  clienteAdmin,
  perfilPublico,
} from '../../lib/server/servicios.js';

/**
 * SOLO DESARROLLO: emite un token para la sustentación sin escribir PINes en el bundle.
 * Devuelve 404 en producción.
 */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (config.esProduccion) {
    return res.status(404).json({ success: false, codigo: 404, mensaje: 'No encontrado.' });
  }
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

  try {
    if (!config.sessionSecret) {
      throw Object.assign(new Error('SESSION_SECRET no está configurado'), { status: 500 });
    }

    const admin = clienteAdmin(config);
    const perfil = await buscarPerfilPorTelefono(admin, cuerpo.telefono);
    if (!perfil || perfil.activo === false) {
      return res.status(404).json({
        success: false,
        codigo: 404,
        mensaje: 'Perfil de demostración no disponible.',
      });
    }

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
      data: { tokenAcceso: token, usuario },
    });
  } catch (error) {
    console.error('[auth/demo]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
