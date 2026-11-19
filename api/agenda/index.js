import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import {
  crearEvento,
  clienteAdmin,
  listarAgenda,
} from '../../lib/server/servicios.js';

/** /api/agenda — lectura filtrada por dominio y alta con identidad del token. */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  try {
    const admin = clienteAdmin(config);

    if (req.method === 'GET') {
      const eventos = await listarAgenda(admin, sesion);
      return res.status(200).json({ success: true, codigo: 200, total: eventos.length, data: eventos });
    }

    if (req.method === 'POST') {
      let cuerpo = req.body || {};
      if (typeof cuerpo === 'string') {
        try {
          cuerpo = JSON.parse(cuerpo);
        } catch {
          cuerpo = {};
        }
      }
      const evento = await crearEvento(admin, sesion, cuerpo);
      return res.status(201).json({ success: true, codigo: 201, data: evento });
    }

    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  } catch (error) {
    console.error('[agenda]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
