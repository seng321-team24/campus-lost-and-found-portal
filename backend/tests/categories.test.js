const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

let db;
let app;
let moderator;
let student;

const bearer = (u) => `Bearer ${u.token}`;
const auditRows = () => db.prepare("SELECT * FROM audit_logs WHERE action = 'CATEGORY_CHANGE' ORDER BY id").all();

beforeEach(() => {
  db = createDb();
  app = createApp(db);
  moderator = makeUser(db, 'MODERATOR');
  student = makeUser(db, 'STUDENT');
});

describe('POST /api/v1/categories', () => {
  test('without a token returns 401', async () => {
    const res = await request(app).post('/api/v1/categories').send({ name: 'Bags' });
    expect(res.status).toBe(401);
  });

  test('student gets 403 and nothing is created', async () => {
    const res = await request(app).post('/api/v1/categories').set('Authorization', bearer(student)).send({ name: 'Bags' });
    expect(res.status).toBe(403);
    expect(db.prepare("SELECT COUNT(*) AS n FROM categories WHERE name = 'Bags'").get().n).toBe(0);
  });

  test('staff gets 403 (only moderators manage categories)', async () => {
    const staff = makeUser(db, 'STAFF');
    const res = await request(app).post('/api/v1/categories').set('Authorization', bearer(staff)).send({ name: 'Bags' });
    expect(res.status).toBe(403);
  });

  test('moderator creates a category: 201 and it appears in the public list', async () => {
    const res = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: '  Bags  ' });
    expect(res.status).toBe(201);
    expect(res.body.name).toBe('Bags');
    expect(res.body).not.toHaveProperty('active');
    const list = await request(app).get('/api/v1/categories');
    expect(list.body.map((c) => c.name)).toContain('Bags');
  });

  test('empty or missing name returns 400', async () => {
    const empty = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: '   ' });
    expect(empty.status).toBe(400);
    expect(empty.body.code).toBe('VALIDATION_ERROR');
    const missing = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({});
    expect(missing.status).toBe(400);
  });

  test('duplicate name returns 409 (also with different letter case)', async () => {
    const same = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: 'Electronics' });
    expect(same.status).toBe(409);
    const other = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: 'electronics' });
    expect(other.status).toBe(409);
  });

  test('writes exactly one CATEGORY_CHANGE audit record', async () => {
    const res = await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: 'Bags' });
    const rows = auditRows();
    expect(rows).toHaveLength(1);
    expect(rows[0].actor_id).toBe(moderator.user.id);
    expect(rows[0].target_type).toBe('CATEGORY');
    expect(rows[0].target_id).toBe(res.body.id);
    expect(rows[0].before_value).toBeNull();
  });

  test('a rejected request writes no audit record', async () => {
    await request(app).post('/api/v1/categories').set('Authorization', bearer(moderator)).send({ name: 'Electronics' });
    await request(app).post('/api/v1/categories').set('Authorization', bearer(student)).send({ name: 'Bags' });
    expect(auditRows()).toHaveLength(0);
  });
});

describe('PATCH /api/v1/categories/{categoryId}', () => {
  test('student gets 403', async () => {
    const res = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(student)).send({ name: 'Gadgets' });
    expect(res.status).toBe(403);
  });

  test('moderator renames a category and an audit record is written', async () => {
    const res = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ name: 'Gadgets' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ id: 1, name: 'Gadgets' });
    const rows = auditRows();
    expect(rows).toHaveLength(1);
    expect(rows[0].target_id).toBe(1);
    expect(JSON.parse(rows[0].before_value).name).toBe('Electronics');
    expect(JSON.parse(rows[0].after_value).name).toBe('Gadgets');
  });

  test('active:false removes the category from the public list, active:true brings it back', async () => {
    const off = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ active: false });
    expect(off.status).toBe(200);
    const hidden = await request(app).get('/api/v1/categories');
    expect(hidden.body.map((c) => c.id)).not.toContain(1);
    const on = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ active: true });
    expect(on.status).toBe(200);
    const shown = await request(app).get('/api/v1/categories');
    expect(shown.body.map((c) => c.id)).toContain(1);
    expect(auditRows()).toHaveLength(2);
  });

  test('renaming to an existing name returns 409', async () => {
    const res = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ name: 'Documents' });
    expect(res.status).toBe(409);
  });

  test('unknown or malformed id returns 404', async () => {
    const missing = await request(app).patch('/api/v1/categories/9999').set('Authorization', bearer(moderator)).send({ name: 'X' });
    expect(missing.status).toBe(404);
    const bad = await request(app).patch('/api/v1/categories/abc').set('Authorization', bearer(moderator)).send({ name: 'X' });
    expect(bad.status).toBe(404);
  });

  test('empty body, empty name or non-boolean active returns 400', async () => {
    const none = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({});
    expect(none.status).toBe(400);
    const empty = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ name: '' });
    expect(empty.status).toBe(400);
    const wrong = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ active: 'no' });
    expect(wrong.status).toBe(400);
  });

  test('a change that changes nothing writes no audit record', async () => {
    const res = await request(app).patch('/api/v1/categories/1').set('Authorization', bearer(moderator)).send({ name: 'Electronics' });
    expect(res.status).toBe(200);
    expect(auditRows()).toHaveLength(0);
  });
});
