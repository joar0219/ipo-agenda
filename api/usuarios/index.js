import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import {
  clienteAdmin,
  crearPerfil,
  listarPerfiles,
  perfilPublico,
} from '../../lib/server/servicios.js';

/**
 * /api/usuarios
 * GET  -> directorio (requiere sesión; nunca expone pin_acceso)
 * POST -> alta de miembro (requiere dominio global; PIN se hashea en servidor)
 */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  try {
    const admin = clienteAdmin(config);

    if (req.method === 'GET') {
      const filtros = {
        rol: req.query?.rol || undefined,
        activo:
          req.query?.activo === undefined
            ? undefined
            : String(req.query.activo) === 'true',
      };

      const perfiles = await listarPerfiles(admin, filtros);
      const data = perfiles.map(perfilPublico);

      return res.status(200).json({
        success: true,
        codigo: 200,
        total: data.length,
        mensaje: 'Directorio institucional recuperado con éxito',
        data,
      });
    }

    if (req.method === 'POST') {
      if (!sesion.esDominioGlobal) {
        return res.status(403).json({
          success: false,
          codigo: 403,
          mensaje: 'Solo directivas con dominio global pueden registrar miembros.',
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

      const { perfil, pinTemporal } = await crearPerfil(admin, cuerpo);
      return res.status(201).json({
        success: true,
        codigo: 201,
        mensaje: 'Miembro registrado. Entregue el PIN temporal de forma privada.',
        data: { perfil: perfilPublico(perfil), pinTemporal },
      });
    }

    return res.status(405).json({
      success: false,
      codigo: 405,
      mensaje: 'Método no permitido en esta ruta.',
    });
  } catch (error) {
    console.error('[usuarios]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje:
        codigo === 500
          ? 'Error interno del servidor.'
          : error.message,
    });
  }
}
