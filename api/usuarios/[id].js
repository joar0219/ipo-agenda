import { aplicarCors, obtenerConfig } from '../../lib/server/config.js';
import { requerirSesion } from '../../lib/server/seguridad.js';
import {
  actualizarPerfil,
  buscarPerfilPorId,
  cambiarPin,
  clienteAdmin,
  eliminarPerfil,
  perfilPublico,
} from '../../lib/server/servicios.js';

/**
 * /api/usuarios/:id
 * GET    -> detalle (el propio usuario o dominio global)
 * PUT    -> editar perfil (solo dominio global; impide auto-escalada de rol)
 * DELETE -> desvincular miembro (solo dominio global)
 * PATCH  -> cambiar PIN (el propio usuario con PIN actual, o dominio global)
 */
export default async function handler(req, res) {
  const config = obtenerConfig();
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') return res.status(200).end();

  const sesion = requerirSesion(req, res, config);
  if (!sesion) return;

  const id = req.query?.id;
  if (!id || typeof id !== 'string') {
    return res.status(400).json({
      success: false,
      codigo: 400,
      mensaje: 'Falta el identificador del usuario.',
    });
  }

  const esPropio = id === sesion.sub;

  try {
    const admin = clienteAdmin(config);

    if (req.method === 'GET') {
      if (!esPropio && !sesion.esDominioGlobal) {
        return res.status(403).json({
          success: false,
          codigo: 403,
          mensaje: 'No puede consultar el perfil de otro miembro.',
        });
      }

      const perfil = await buscarPerfilPorId(admin, id);
      if (!perfil) {
        return res.status(404).json({
          success: false,
          codigo: 404,
          mensaje: 'Miembro no encontrado.',
        });
      }

      return res.status(200).json({
        success: true,
        codigo: 200,
        data: perfilPublico(perfil),
      });
    }

    if (req.method === 'PATCH') {
      if (!esPropio && !sesion.esDominioGlobal) {
        return res.status(403).json({
          success: false,
          codigo: 403,
          mensaje: 'No puede cambiar el PIN de otro miembro.',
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

      const perfil = await cambiarPin(admin, id, cuerpo.pinActual, cuerpo.pinNuevo);
      return res.status(200).json({
        success: true,
        codigo: 200,
        mensaje: 'PIN actualizado correctamente.',
        data: perfilPublico(perfil),
      });
    }

    if (!sesion.esDominioGlobal) {
      return res.status(403).json({
        success: false,
        codigo: 403,
        mensaje: 'Esta operación requiere dominio global.',
      });
    }

    if (req.method === 'PUT') {
      let cuerpo = req.body || {};
      if (typeof cuerpo === 'string') {
        try {
          cuerpo = JSON.parse(cuerpo);
        } catch {
          cuerpo = {};
        }
      }

      const perfil = await actualizarPerfil(admin, id, cuerpo);
      if (!perfil) {
        return res.status(404).json({
          success: false,
          codigo: 404,
          mensaje: 'Miembro no encontrado.',
        });
      }

      return res.status(200).json({
        success: true,
        codigo: 200,
        mensaje: 'Perfil actualizado correctamente.',
        data: perfilPublico(perfil),
      });
    }

    if (req.method === 'DELETE') {
      const eliminado = await eliminarPerfil(admin, id);
      if (!eliminado) {
        return res.status(404).json({
          success: false,
          codigo: 404,
          mensaje: 'Miembro no encontrado.',
        });
      }

      return res.status(200).json({
        success: true,
        codigo: 200,
        mensaje: 'Miembro desvinculado del sistema.',
      });
    }

    return res.status(405).json({
      success: false,
      codigo: 405,
      mensaje: 'Método no permitido en esta ruta.',
    });
  } catch (error) {
    console.error('[usuarios/:id]', error?.message || error);
    const codigo = error?.status || 500;
    return res.status(codigo).json({
      success: false,
      codigo,
      mensaje:
        codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
}
