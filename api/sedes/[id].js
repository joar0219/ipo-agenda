import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { actualizarSede, clienteAdmin } from '../../lib/server/servicios.js';

/** PUT /api/sedes/:id — actualizar dirección y horarios (solo dominio global). */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'PUT') {
    return res.status(405).json({ success: false, codigo: 405, mensaje: 'Método no permitido.' });
  }

  const sesion = requerirSesion(req, res, config, { global: true });
  if (!sesion) return;

  const id = req.query?.id;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({ success: false, codigo: 400, mensaje: 'Falta el identificador de la sede.' });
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
    const sede = await actualizarSede(clienteAdmin(config), id, cuerpo);
    if (!sede) {
      return res.status(404).json({ success: false, codigo: 404, mensaje: 'Sede no encontrada.' });
    }
    return res.status(200).json({ success: true, codigo: 200, data: sede });
  } catch (error) {
    console.error('[sedes/:id]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
