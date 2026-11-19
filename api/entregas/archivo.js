import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import { clienteAdmin, subirSoporte } from '../../lib/server/servicios.js';

/**
 * POST /api/entregas/archivo
 * Recibe el archivo en base64, valida MIME/tamaño en servidor, lo sube al bucket
 * privado y devuelve una URL firmada. El navegador nunca escribe en Storage.
 */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') {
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
    const resultado = await subirSoporte(clienteAdmin(config), sesion, cuerpo);
    return res.status(200).json({
      success: true,
      codigo: 200,
      mensaje: 'Soporte radicado correctamente.',
      data: resultado,
    });
  } catch (error) {
    console.error('[entregas/archivo]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
