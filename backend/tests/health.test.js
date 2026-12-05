const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');

test('GET /api/v1/health returns ok', async () => {
  const res = await request(createApp(createDb())).get('/api/v1/health');
  expect(res.status).toBe(200);
  expect(res.body.status).toBe('ok');
});

test('unknown API route returns the OpenAPI Error body', async () => {
  const res = await request(createApp(createDb())).get('/api/v1/nope');
  expect(res.status).toBe(404);
  expect(res.body.code).toBe('NOT_FOUND');
});
