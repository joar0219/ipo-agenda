import test from 'node:test';
import assert from 'node:assert/strict';

import { aplicarCors } from '../lib/server/config.js';
import {
  esAdministradora,
  esDominioGlobal,
  firmarToken,
  generarPin,
  hashPin,
  verificarPin,
  verificarToken,
} from '../lib/server/seguridad.js';
import {
  agendaVisiblePara,
  normalizarTelefono,
  perfilPublico,
  puedeEliminarEvento,
  subirSoporte,
} from '../lib/server/servicios.js';

const SECRETO = 'secreto-de-prueba-largo-y-aleatorio-1234567890';

test('hashPin nunca guarda el PIN en claro y verifica correctamente', () => {
  const hash = hashPin('387097');
  assert.match(hash, /^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
  assert.ok(!hash.includes('387097'));
  assert.equal(verificarPin('387097', hash), true);
  assert.equal(verificarPin('000000', hash), false);
});

test('verificarPin acepta texto plano solo durante la migración', () => {
  assert.equal(verificarPin('123456', '123456'), true);
  assert.equal(verificarPin('654321', '123456'), false);
});

test('generarPin devuelve 6 dígitos', () => {
  assert.match(generarPin(), /^\d{6}$/);
});

test('firmarToken / verificarToken validan firma y expiración', () => {
  const token = firmarToken({ sub: 'abc', rol: 'Pastor' }, SECRETO, 60);
  const payload = verificarToken(token, SECRETO);

  assert.equal(payload.sub, 'abc');
  assert.ok(payload.exp > Math.floor(Date.now() / 1000));

  assert.equal(verificarToken(token, 'otro-secreto'), null);
  assert.equal(verificarToken(token.slice(0, -1) + 'x', SECRETO), null);
  assert.equal(verificarToken('no.es.un.token', SECRETO), null);

  const expirado = firmarToken({ sub: 'abc' }, SECRETO, -10);
  assert.equal(verificarToken(expirado, SECRETO), null);
});

test('los roles de dominio global se derivan del rol de BD', () => {
  assert.equal(esDominioGlobal('Administracion'), true);
  assert.equal(esDominioGlobal('Presbitero'), true);
  assert.equal(esDominioGlobal('Pastor'), false);
  assert.equal(esAdministradora('Administración y Contabilidad'), true);
  assert.equal(esAdministradora('Pastor'), false);
});

test('perfilPublico nunca expone pin_acceso', () => {
  const publico = perfilPublico({
    id: 'u1',
    rol: 'Administracion',
    pin_acceso: 'scrypt$salt$hash',
  });

  assert.equal(publico.pin_acceso, undefined);
  assert.equal(publico.esDominioGlobal, true);
  assert.equal(publico.esAdministradora, true);
});

test('normalizarTelefono acepta formatos nacionales e internacionales', () => {
  assert.equal(normalizarTelefono('311 387 0976'), '+573113870976');
  assert.equal(normalizarTelefono('+57 310 427 8831'), '+573104278831');
  assert.equal(normalizarTelefono(''), '');
});

test('agendaVisiblePara aplica alcance, sede y privacidad en servidor', () => {
  const eventos = [
    { id: 'nacional', tipo_alcance: 'Nacional_IPO' },
    { id: 'zonal', tipo_alcance: 'Zonal' },
    { id: 'local-mia', tipo_alcance: 'Local', sede_id: 's1' },
    { id: 'local-ajena', tipo_alcance: 'Local', sede_id: 's2' },
    { id: 'personal-mio', tipo_alcance: 'Personal', usuario_id: 'u1' },
    { id: 'personal-ajeno', tipo_alcance: 'Personal', usuario_id: 'u2' },
    { id: 'descanso-ajeno', tipo_alcance: 'Descanso', usuario_id: 'u2' },
  ];

  const sesion = { sub: 'u1', sedeId: 's1', esDominioGlobal: false };
  assert.deepEqual(
    agendaVisiblePara(eventos, sesion).map((evento) => evento.id),
    ['nacional', 'zonal', 'local-mia', 'personal-mio'],
  );

  const global = { ...sesion, esDominioGlobal: true };
  assert.equal(agendaVisiblePara(eventos, global).length, eventos.length);
});

test('puedeEliminarEvento respeta creador y dominio global', () => {
  const pastor = { sub: 'u1', esDominioGlobal: false };
  const global = { sub: 'u2', esDominioGlobal: true };

  assert.equal(puedeEliminarEvento({ usuario_id: 'u1' }, pastor), true);
  assert.equal(puedeEliminarEvento({ usuario_id: 'u2' }, pastor), false);
  assert.equal(puedeEliminarEvento({ tipo_alcance: 'Nacional_IPO' }, pastor), false);
  assert.equal(puedeEliminarEvento({ tipo_alcance: 'Zonal' }, pastor), false);
  assert.equal(puedeEliminarEvento({ usuario_id: 'u2' }, global), true);
  assert.equal(puedeEliminarEvento({ tipo_alcance: 'Zonal' }, global), true);
});

test('CORS en producción no emite cabeceras sin ALLOWED_ORIGIN', () => {
  const cabeceras = {};
  const res = {
    setHeader(nombre, valor) {
      cabeceras[nombre] = valor;
    },
  };

  const resultado = aplicarCors(
    { headers: { origin: 'https://origen-no-autorizado.example' } },
    res,
    { origenes: [], esProduccion: true },
  );

  assert.equal(resultado, null);
  assert.deepEqual(cabeceras, {});
});

test('CORS solo refleja orígenes autorizados', () => {
  const cabeceras = {};
  const res = {
    setHeader(nombre, valor) {
      cabeceras[nombre] = valor;
    },
  };
  const config = { origenes: ['https://app.example'], esProduccion: true };

  aplicarCors({ headers: { origin: 'https://app.example' } }, res, config);
  assert.equal(cabeceras['Access-Control-Allow-Origin'], 'https://app.example');
  assert.equal(cabeceras['Access-Control-Allow-Credentials'], 'true');

  const cabecerasMalas = {};
  aplicarCors(
    { headers: { origin: 'https://otro.example' } },
    { setHeader: (nombre, valor) => { cabecerasMalas[nombre] = valor; } },
    config,
  );
  assert.equal(cabecerasMalas['Access-Control-Allow-Origin'], 'https://app.example');
});

test('subirSoporte rechaza MIME que no coincide con la extensión', async () => {
  await assert.rejects(
    () => subirSoporte({}, { sub: 'u1' }, {
      deberId: 'd1',
      archivo: {
        nombre: 'soporte.png',
        tipo: 'application/pdf',
        contenidoBase64: 'aGVsbG8=',
      },
    }),
    /Solo se admiten archivos PDF, PNG, JPG o WEBP/,
  );
});
