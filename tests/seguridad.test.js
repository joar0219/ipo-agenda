import test from 'node:test';
import assert from 'node:assert/strict';

import {
  esAdministradora,
  esDominioGlobal,
  firmarToken,
  generarPin,
  hashPin,
  verificarPin,
  verificarToken,
} from '../lib/server/seguridad.js';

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
