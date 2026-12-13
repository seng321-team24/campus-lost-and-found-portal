const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

describe('POST /api/v1/items', () => {
  let db, app, user, token, lost;
  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
    ({ user, token } = makeUser(db));
    const categoryId = db.prepare('SELECT id FROM categories LIMIT 1').get().id;
    lost = { type: 'LOST', title: 'Blue bag', description: 'Canvas backpack', location: 'Library', categoryId };
  });
  afterEach(() => db.close());

  const post = body => request(app).post('/api/v1/items').set('Authorization', 'Bearer ' + token).send(body);

  test('creates an open lost listing owned by the authenticated user', async () => {
    const res = await post({ ...lost, ownerId: user.id + 1, status: 'CLOSED' }).expect(201);
    expect(res.body).toMatchObject({ ...lost, id: expect.any(Number), ownerId: user.id, status: 'OPEN' });
    expect(db.prepare('SELECT owner_id FROM items WHERE id = ?').get(res.body.id).owner_id).toBe(user.id);
  });

  test('returns the found listing with its handover point and date', async () => {
    const body = { ...lost, type: 'FOUND', handoverPoint: 'Security desk', eventDate: '2024-02-29' };
    const res = await post(body).expect(201);
    expect(res.body).toMatchObject(body);
  });

  test.each([
    { type: 'OTHER' }, { title: ' ' }, { title: 'x'.repeat(121) },
    { description: '' }, { description: 'x'.repeat(1001) }, { location: '' },
    { categoryId: 999999 }, { categoryId: '1' }, { eventDate: '2026-02-29' },
    { type: 'FOUND' }, { type: 'FOUND', handoverPoint: ' ' },
  ])('rejects invalid fields %j without inserting an item', async fields => {
    const res = await post({ ...lost, ...fields }).expect(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(db.prepare('SELECT COUNT(*) AS n FROM items').get().n).toBe(0);
  });

  test('requires a token', async () => {
    const res = await request(app).post('/api/v1/items').send(lost).expect(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });
});
