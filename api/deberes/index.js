import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import {
  clienteAdmin,
  crearDeber,
  listarDeberes,
} from '../../lib/server/servicios.js';

/** /api/deberes — lista (con entregas visibles) y emisión zonal restringida. */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  try {
    const admin = clienteAdmin(config);

    if (req.method === 'GET') {
      const datos = await listarDeberes(admin, sesion);
      return res.status(200).json({ success: true, codigo: 200, data: datos });
    }

    if (req.method === 'POST') {
      if (!sesion.esAdministradora && !sesion.esDominioGlobal) {
        return res.status(403).json({
          success: false,
          codigo: 403,
          mensaje: 'Solo la administración zonal puede emitir deberes.',
        });
      }

      let cuerpo = req.body || {};
      if (typeof cuerpo === 'string') {
        try {
          cuerpo = JSON.parse(cuerpo);
        } catch {
          cuerpo = {};
        }
      }

      const deber = await crearDeber(admin, sesion, cuerpo);
      return res.status(201).json({ success: true, codigo: 201, data: deber });
    }

    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  } catch (error) {
    console.error('[deberes]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
