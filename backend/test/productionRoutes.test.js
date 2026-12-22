import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import express from 'express';
import jwt from 'jsonwebtoken';
import productionRoutes from '../routers/productionRoutes.js';
import User from '../models/user.js';

const server = express()
  .use('/api/production', productionRoutes)
  .listen(0);

after(() => new Promise((resolve, reject) => {
  server.close((error) => (error ? reject(error) : resolve()));
}));

const getProduction = (token) => fetch(
  `http://127.0.0.1:${server.address().port}/api/production`,
  { headers: token ? { Authorization: `Bearer ${token}` } : {} },
);

test('production routes reject requests without a token', async () => {
  const response = await getProduction();

  assert.equal(response.status, 401);
  assert.deepEqual(await response.json(), { mensaje: 'No autorizado, no hay token' });
});

test('production routes reject authenticated non-admin users', async (t) => {
  t.mock.method(jwt, 'verify', () => ({ id: 'test-user-id' }));
  t.mock.method(User, 'findById', () => ({
    select: async () => ({ role: 'cliente' }),
  }));

  const response = await getProduction('valid-token');

  assert.equal(response.status, 403);
  assert.deepEqual(await response.json(), {
    mensaje: 'Acceso denegado, solo para administradores',
  });
});
