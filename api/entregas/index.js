import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { clienteAdmin, guardarEntrega } from '../../lib/server/servicios.js';

/** PATCH /api/entregas — marca un deber como pendiente/completado para la sesión. */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'PATCH') {
    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  }

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  let cuerpo = req.body || {};
  if (typeof cuerpo === 'string') {
    try {
      cuerpo = JSON.parse(cuerpo);
    } catch {
      cuerpo = {};
    }
  }

  try {
    const entrega = await guardarEntrega(clienteAdmin(config), sesion, cuerpo);
    return res.status(200).json({ success: true, codigo: 200, data: entrega });
  } catch (error) {
    console.error('[entregas]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
