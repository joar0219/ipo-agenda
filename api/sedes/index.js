import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { clienteAdmin, listarSedes } from '../../lib/server/servicios.js';

/** GET /api/sedes — directorio de congregaciones para cualquier sesión válida. */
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
    const sedes = await listarSedes(clienteAdmin(config));
    return res.status(200).json({ success: true, codigo: 200, total: sedes.length, data: sedes });
  } catch (error) {
    console.error('[sedes]', error?.message || error);
    return res.status(500).json({
      success: false,
      codigo: 500,
      mensaje: 'Error interno del servidor.',
    });
  }
}
