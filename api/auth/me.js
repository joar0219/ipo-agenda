import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { buscarPerfilPorId, clienteAdmin, perfilPublico } from '../../lib/server/servicios.js';

/** GET /api/auth/me — valida el token y devuelve el perfil vigente desde la BD. */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  }

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  try {
    const admin = clienteAdmin(config);
    const perfil = await buscarPerfilPorId(admin, sesion.sub);

    if (!perfil || perfil.activo === false) {
      return res.status(401).json({
        success: false,
        codigo: 401,
        mensaje: 'La cuenta ya no existe o está suspendida.',
      });
    }

    return res.status(200).json({
      success: true,
      codigo: 200,
      data: { usuario: perfilPublico(perfil) },
    });
  } catch (error) {
    console.error('[auth/me]', error?.message || error);
    return res.status(500).json({
      success: false,
      codigo: 500,
      mensaje: 'Error interno del servidor.',
    });
  }
}
