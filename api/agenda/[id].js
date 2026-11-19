import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { clienteAdmin, eliminarEvento } from '../../lib/server/servicios.js';

/** DELETE /api/agenda/:id — solo el creador o el dominio global. */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'DELETE') {
    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  }

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  const id = req.query?.id;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ success: false, codigo: 400, mensaje: 'Falta el identificador del evento.' });
  }

  try {
    await eliminarEvento(clienteAdmin(config), sesion, id);
    return res.status(200).json({ success: true, codigo: 200, mensaje: 'Actividad eliminada.' });
  } catch (error) {
    console.error('[agenda/:id]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
