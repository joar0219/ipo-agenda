import http from 'node:http';

import { aplicarCors, obtenerConfig } from './lib/server/config.js';
import { requerirSesion, verificarPin, registrarIntentoFallido, limpiarIntentos, firmarToken, esDominioGlobal, esAdministradora } from './lib/server/seguridad.js';
import {
  actualizarPerfil,
  actualizarSede,
  buscarPerfilPorId,
  buscarPerfilPorTelefono,
  cambiarPin,
  clienteAdmin,
  crearDeber,
  crearEvento,
  crearPerfil,
  eliminarEvento,
  eliminarPerfil,
  guardarEntrega,
  listarAgenda,
  listarDeberes,
  listarPerfiles,
  listarSedes,
  migrarPinSiEsPlano,
  normalizarTelefono,
  perfilPublico,
  subirSoporte,
} from './lib/server/servicios.js';

/**
 * Servidor HTTP local para desarrollo/pruebas de las APIs.
 * Usa exactamente la misma capa de seguridad que las funciones serverless de Vercel.
 */

const PORT = Number(process.env.PORT || 3000);
const config = obtenerConfig();

function leerJSON(req) {
  return new Promise((resolve) => {
    let cuerpo = '';
    req.on('data', (parte) => {
      cuerpo += parte;
      // Un archivo de hasta 3 MB ocupa ~4 MB en base64 dentro del JSON.
      if (cuerpo.length > 6_000_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(cuerpo ? JSON.parse(cuerpo) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function responder(res, codigo, datos) {
  res.writeHead(codigo, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos));
}

const servidor = http.createServer(async (req, res) => {
  aplicarCors(req, res, config);

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    return res.end();
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const ruta = url.pathname;

  try {
    if (ruta === '/' || ruta === '/api') {
      return responder(res, 200, {
        proyecto: 'IPO Gestión - APIs seguras',
        estado: 'Servidor Activo',
        puerto: PORT,
        endpoints: [
          'POST /api/auth/login',
          'GET  /api/auth/me',
          'GET  /api/usuarios',
          'POST /api/usuarios',
          'GET  /api/usuarios/:id',
          'PUT  /api/usuarios/:id',
          'PATCH /api/usuarios/:id (cambiar PIN)',
          'DELETE /api/usuarios/:id',
          'GET  /api/sedes',
          'PUT  /api/sedes/:id (dominio global)',
          'GET  /api/agenda',
          'POST /api/agenda',
          'DELETE /api/agenda/:id',
          'GET  /api/deberes',
          'POST /api/deberes (administración)',
          'PATCH /api/entregas',
          'POST /api/entregas/archivo',
        ],
      });
    }

    if (ruta === '/api/auth/login' && req.method === 'POST') {
      const { telefono, codigo } = await leerJSON(req);
      if (!telefono || !codigo) {
        return responder(res, 400, { success: false, codigo: 400, mensaje: 'Se requieren { telefono, codigo }.' });
      }

      const clave = normalizarTelefono(telefono) || String(telefono);
      if (registrarIntentoFallido(clave).bloqueado) {
        return responder(res, 429, { success: false, codigo: 429, mensaje: 'Demasiados intentos fallidos.' });
      }

      const admin = clienteAdmin(config);
      const perfil = await buscarPerfilPorTelefono(admin, telefono);

      if (!perfil || !verificarPin(codigo, perfil.pin_acceso)) {
        const estado = registrarIntentoFallido(clave);
        return responder(res, 401, {
          success: false,
          codigo: 401,
          mensaje: 'Credenciales inválidas.',
          intentosRestantes: estado.restantes,
        });
      }

      if (perfil.activo === false) {
        return responder(res, 403, { success: false, codigo: 403, mensaje: 'Cuenta suspendida.' });
      }

      await migrarPinSiEsPlano(admin, perfil, codigo);
      limpiarIntentos(clave);

      const usuario = perfilPublico(perfil);
      const token = firmarToken(
        {
          sub: usuario.id,
          rol: usuario.rol,
          esDominioGlobal: esDominioGlobal(usuario.rol),
          esAdministradora: esAdministradora(usuario.rol),
          sedeId: usuario.sede_id || null,
          nombre: usuario.nombre_completo,
        },
        config.sessionSecret,
      );

      return responder(res, 200, {
        success: true,
        codigo: 200,
        data: {
          tokenAcceso: token,
          tipoToken: 'Bearer',
          expiraEn: 8 * 60 * 60,
          usuario: {
            id: usuario.id,
            telefono: usuario.telefono,
            nombreCompleto: usuario.nombre_completo,
            rol: usuario.rol,
            sede: usuario.sedes?.nombre || null,
            esDominioGlobal: usuario.esDominioGlobal,
            esAdministradora: usuario.esAdministradora,
          },
        },
      });
    }

    if (ruta === '/api/auth/me' && req.method === 'GET') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const admin = clienteAdmin(config);
      const perfil = await buscarPerfilPorId(admin, sesion.sub);
      if (!perfil || perfil.activo === false) {
        return responder(res, 401, { success: false, codigo: 401, mensaje: 'Cuenta no válida.' });
      }
      return responder(res, 200, { success: true, codigo: 200, data: { usuario: perfilPublico(perfil) } });
    }

    // Solo desarrollo: emite token para la sustentación sin PINes en el bundle.
    if (ruta === '/api/auth/demo' && req.method === 'POST') {
      if (config.esProduccion) {
        return responder(res, 404, { success: false, codigo: 404, mensaje: 'No encontrado.' });
      }
      const { telefono } = await leerJSON(req);
      const admin = clienteAdmin(config);
      const perfil = await buscarPerfilPorTelefono(admin, telefono);
      if (!perfil || perfil.activo === false) {
        return responder(res, 404, { success: false, codigo: 404, mensaje: 'Perfil de demostración no disponible.' });
      }
      const usuario = perfilPublico(perfil);
      const token = firmarToken(
        {
          sub: usuario.id,
          rol: usuario.rol,
          esDominioGlobal: esDominioGlobal(usuario.rol),
          esAdministradora: esAdministradora(usuario.rol),
          sedeId: usuario.sede_id || null,
          nombre: usuario.nombre_completo,
        },
        config.sessionSecret,
      );
      return responder(res, 200, {
        success: true,
        codigo: 200,
        data: { tokenAcceso: token, usuario },
      });
    }

    if (ruta === '/api/usuarios') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const admin = clienteAdmin(config);

      if (req.method === 'GET') {
        const perfiles = await listarPerfiles(admin, {
          rol: url.searchParams.get('rol') || undefined,
          activo: url.searchParams.has('activo')
            ? url.searchParams.get('activo') === 'true'
            : undefined,
        });
        const data = perfiles.map(perfilPublico);
        return responder(res, 200, {
          success: true,
          codigo: 200,
          total: data.length,
          data,
        });
      }

      if (req.method === 'POST') {
        if (!sesion.esDominioGlobal) {
          return responder(res, 403, { success: false, codigo: 403, mensaje: 'Dominio global requerido.' });
        }
        const { perfil, pinTemporal } = await crearPerfil(admin, await leerJSON(req));
        return responder(res, 201, {
          success: true,
          codigo: 201,
          data: { perfil: perfilPublico(perfil), pinTemporal },
        });
      }

      return responder(res, 405, { success: false, codigo: 405, mensaje: 'Método no permitido.' });
    }

    const coincideId = ruta.match(/^\/api\/usuarios\/([^/]+)$/);
    if (coincideId) {
      const id = coincideId[1];
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const admin = clienteAdmin(config);
      const esPropio = id === sesion.sub;

      if (req.method === 'GET') {
        if (!esPropio && !sesion.esDominioGlobal) {
          return responder(res, 403, { success: false, codigo: 403, mensaje: 'Acceso denegado.' });
        }
        const perfil = await buscarPerfilPorId(admin, id);
        if (!perfil) return responder(res, 404, { success: false, codigo: 404, mensaje: 'No encontrado.' });
        return responder(res, 200, { success: true, codigo: 200, data: perfilPublico(perfil) });
      }

      if (req.method === 'PATCH') {
        if (!esPropio && !sesion.esDominioGlobal) {
          return responder(res, 403, { success: false, codigo: 403, mensaje: 'Acceso denegado.' });
        }
        const cuerpo = await leerJSON(req);
        const perfil = await cambiarPin(admin, id, cuerpo.pinActual, cuerpo.pinNuevo);
        return responder(res, 200, { success: true, codigo: 200, data: perfilPublico(perfil) });
      }

      if (!sesion.esDominioGlobal) {
        return responder(res, 403, { success: false, codigo: 403, mensaje: 'Dominio global requerido.' });
      }

      if (req.method === 'PUT') {
        const perfil = await actualizarPerfil(admin, id, await leerJSON(req));
        if (!perfil) return responder(res, 404, { success: false, codigo: 404, mensaje: 'No encontrado.' });
        return responder(res, 200, { success: true, codigo: 200, data: perfilPublico(perfil) });
      }

      if (req.method === 'DELETE') {
        const eliminado = await eliminarPerfil(admin, id);
        if (!eliminado) return responder(res, 404, { success: false, codigo: 404, mensaje: 'No encontrado.' });
        return responder(res, 200, { success: true, codigo: 200, mensaje: 'Miembro eliminado.' });
      }

      return responder(res, 405, { success: false, codigo: 405, mensaje: 'Método no permitido.' });
    }

    if (ruta === '/api/sedes' && req.method === 'GET') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const sedes = await listarSedes(clienteAdmin(config));
      return responder(res, 200, { success: true, codigo: 200, total: sedes.length, data: sedes });
    }

    const coincideSede = ruta.match(/^\/api\/sedes\/([^/]+)$/);
    if (coincideSede && req.method === 'PUT') {
      const sesion = requerirSesion(req, res, config, { global: true });
      if (!sesion) return;
      const sede = await actualizarSede(clienteAdmin(config), coincideSede[1], await leerJSON(req));
      if (!sede) return responder(res, 404, { success: false, codigo: 404, mensaje: 'Sede no encontrada.' });
      return responder(res, 200, { success: true, codigo: 200, data: sede });
    }

    if (ruta === '/api/agenda') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const admin = clienteAdmin(config);

      if (req.method === 'GET') {
        const eventos = await listarAgenda(admin, sesion);
        return responder(res, 200, { success: true, codigo: 200, total: eventos.length, data: eventos });
      }
      if (req.method === 'POST') {
        const evento = await crearEvento(admin, sesion, await leerJSON(req));
        return responder(res, 201, { success: true, codigo: 201, data: evento });
      }
      return responder(res, 405, { success: false, codigo: 405, mensaje: 'Método no permitido.' });
    }

    const coincideEvento = ruta.match(/^\/api\/agenda\/([^/]+)$/);
    if (coincideEvento && req.method === 'DELETE') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      await eliminarEvento(clienteAdmin(config), sesion, coincideEvento[1]);
      return responder(res, 200, { success: true, codigo: 200, mensaje: 'Actividad eliminada.' });
    }

    if (ruta === '/api/deberes') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const admin = clienteAdmin(config);

      if (req.method === 'GET') {
        return responder(res, 200, { success: true, codigo: 200, data: await listarDeberes(admin, sesion) });
      }
      if (req.method === 'POST') {
        if (!sesion.esAdministradora && !sesion.esDominioGlobal) {
          return responder(res, 403, { success: false, codigo: 403, mensaje: 'No autorizado.' });
        }
        const deber = await crearDeber(admin, sesion, await leerJSON(req));
        return responder(res, 201, { success: true, codigo: 201, data: deber });
      }
      return responder(res, 405, { success: false, codigo: 405, mensaje: 'Método no permitido.' });
    }

    if (ruta === '/api/entregas' && req.method === 'PATCH') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const entrega = await guardarEntrega(clienteAdmin(config), sesion, await leerJSON(req));
      return responder(res, 200, { success: true, codigo: 200, data: entrega });
    }

    if (ruta === '/api/entregas/archivo' && req.method === 'POST') {
      const sesion = requerirSesion(req, res, config);
      if (!sesion) return;
      const resultado = await subirSoporte(clienteAdmin(config), sesion, await leerJSON(req));
      return responder(res, 200, { success: true, codigo: 200, data: resultado });
    }

    return responder(res, 404, {
      success: false,
      codigo: 404,
      mensaje: `Ruta ${ruta} [${req.method}] no encontrada.`,
    });
  } catch (error) {
    console.error('[server]', error?.message || error);
    const codigo = error?.status || 500;
    return responder(res, codigo, {
      success: false,
      codigo,
      mensaje: codigo === 500 ? 'Error interno del servidor.' : error.message,
    });
  }
});

servidor.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  SERVIDOR DE APIS SEGURAS - IPO GESTIÓN (ACTIVO)     `);
  console.log(`======================================================`);
  console.log(`  Local: http://localhost:${PORT}`);
  console.log(`  POST   /api/auth/login   (teléfono + PIN)`);
  console.log(`  GET    /api/auth/me      (Bearer token)`);
  console.log(`  GET    /api/usuarios     (Bearer token)`);
  console.log(`======================================================\n`);
});
