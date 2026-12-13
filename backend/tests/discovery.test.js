const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');

let db;
let app;
let ownerId;
let seq;

// Adds an item directly to the database. created_at grows with every call, so the
// order of insertion is also the order of creation (newest = last inserted).
function addItem(fields = {}) {
  seq += 1;
  const item = {
    type: 'FOUND',
    title: `Item ${seq}`,
    description: 'Some description',
    category_id: 1,
    location: 'Main Library',
    handover_point: 'Security office',
    event_date: '2026-11-10',
    status: 'OPEN',
    ...fields,
  };
  const created = `2026-11-01 10:00:${String(seq).padStart(2, '0')}`;
  const info = db
    .prepare(
      `INSERT INTO items (type, title, description, category_id, location, handover_point, event_date, status, owner_id, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?)`
    )
    .run(item.type, item.title, item.description, item.category_id, item.location, item.handover_point, item.event_date, item.status, ownerId, created);
  return Number(info.lastInsertRowid);
}

beforeEach(() => {
  db = createDb();
  app = createApp(db);
  seq = 0;
  ownerId = Number(
    db
      .prepare("INSERT INTO users (email, password_hash, full_name, role, kvkk_consent) VALUES ('owner@test.edu', 'hash', 'Owner Person', 'STUDENT', 1)")
      .run().lastInsertRowid
  );
});

test('GET /items returns an empty page when there are no listings', async () => {
  const res = await request(app).get('/api/v1/items');
  expect(res.status).toBe(200);
  expect(res.body).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
});

test('GET /items needs no token and lists the newest listing first', async () => {
  addItem({ title: 'First' });
  addItem({ title: 'Second' });
  addItem({ title: 'Third' });
  const res = await request(app).get('/api/v1/items');
  expect(res.status).toBe(200);
  expect(res.body.items.map((i) => i.title)).toEqual(['Third', 'Second', 'First']);
  expect(res.body.total).toBe(3);
});

test('pagination: pageSize=2 splits five listings into three pages', async () => {
  for (let i = 1; i <= 5; i += 1) addItem({ title: `Item ${i}` });
  const p1 = await request(app).get('/api/v1/items').query({ pageSize: 2 });
  const p3 = await request(app).get('/api/v1/items').query({ pageSize: 2, page: 3 });
  expect(p1.body.items.map((i) => i.title)).toEqual(['Item 5', 'Item 4']);
  expect(p1.body.page).toBe(1);
  expect(p1.body.pageSize).toBe(2);
  expect(p1.body.total).toBe(5);
  expect(p3.body.items.map((i) => i.title)).toEqual(['Item 1']);
});

test('invalid page or pageSize returns 400 with the Error body', async () => {
  for (const query of [{ page: 0 }, { page: 'abc' }, { pageSize: 0 }, { pageSize: 101 }, { pageSize: 'x' }]) {
    const res = await request(app).get('/api/v1/items').query(query);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  }
});

test('pageSize 100 is accepted', async () => {
  const res = await request(app).get('/api/v1/items').query({ pageSize: 100 });
  expect(res.status).toBe(200);
  expect(res.body.pageSize).toBe(100);
});

test('q searches title and description and ignores upper and lower case', async () => {
  addItem({ title: 'Blue Wallet', description: 'Leather' });
  addItem({ title: 'Keys', description: 'A red WALLET strap' });
  addItem({ title: 'Umbrella', description: 'Black' });
  const res = await request(app).get('/api/v1/items').query({ q: 'wAllEt' });
  expect(res.body.total).toBe(2);
  expect(res.body.items.map((i) => i.title)).toEqual(['Keys', 'Blue Wallet']);
});

test('q treats percent and underscore as plain characters', async () => {
  addItem({ title: '100% cotton scarf' });
  addItem({ title: 'Plain scarf' });
  const res = await request(app).get('/api/v1/items').query({ q: '%' });
  expect(res.body.total).toBe(1);
  expect(res.body.items[0].title).toBe('100% cotton scarf');
});

test('categoryId filters by category', async () => {
  addItem({ title: 'Phone', category_id: 1 });
  addItem({ title: 'Passport', category_id: 2 });
  addItem({ title: 'Charger', category_id: 1 });
  const res = await request(app).get('/api/v1/items').query({ categoryId: 2 });
  expect(res.body.items.map((i) => i.title)).toEqual(['Passport']);
});

test('filters can be combined', async () => {
  addItem({ title: 'Blue wallet', type: 'FOUND', category_id: 2, status: 'OPEN' });
  addItem({ title: 'Blue wallet', type: 'LOST', category_id: 2, status: 'OPEN' });
  addItem({ title: 'Blue wallet', type: 'FOUND', category_id: 3, status: 'OPEN' });
  addItem({ title: 'Blue wallet', type: 'FOUND', category_id: 2, status: 'CLOSED' });
  const res = await request(app)
    .get('/api/v1/items')
    .query({ q: 'wallet', type: 'FOUND', categoryId: 2, status: 'OPEN' });
  expect(res.body.total).toBe(1);
  expect(res.body.items[0].type).toBe('FOUND');
  expect(res.body.items[0].status).toBe('OPEN');
});

test('dateFrom, dateTo and location narrow the result', async () => {
  addItem({ title: 'Old', event_date: '2026-10-01', location: 'Library' });
  addItem({ title: 'Middle', event_date: '2026-11-10', location: 'Cafeteria' });
  addItem({ title: 'Recent', event_date: '2026-11-20', location: 'Main library' });
  const range = await request(app).get('/api/v1/items').query({ dateFrom: '2026-11-01', dateTo: '2026-11-30' });
  expect(range.body.items.map((i) => i.title)).toEqual(['Recent', 'Middle']);
  const place = await request(app).get('/api/v1/items').query({ location: 'LIBRARY' });
  expect(place.body.items.map((i) => i.title)).toEqual(['Recent', 'Old']);
});

test('dateFrom later than dateTo returns 400', async () => {
  const res = await request(app).get('/api/v1/items').query({ dateFrom: '2026-12-01', dateTo: '2026-11-01' });
  expect(res.status).toBe(400);
  expect(res.body.code).toBe('VALIDATION_ERROR');
});

test('an impossible date, an unknown type and an unknown status return 400', async () => {
  for (const query of [{ dateFrom: '2026-02-30' }, { dateTo: 'yesterday' }, { type: 'STOLEN' }, { status: 'DONE' }, { categoryId: 'x' }]) {
    const res = await request(app).get('/api/v1/items').query(query);
    expect(res.status).toBe(400);
  }
});

test('GET /items/{id} returns the listing without any personal data', async () => {
  const id = addItem({ title: 'Black wallet' });
  const res = await request(app).get(`/api/v1/items/${id}`);
  expect(res.status).toBe(200);
  expect(res.body.id).toBe(id);
  expect(res.body.title).toBe('Black wallet');
  expect(res.body.ownerId).toBe(ownerId);
  expect(res.body.categoryId).toBe(1);
  expect(JSON.stringify(res.body)).not.toContain('owner@test.edu');
  expect(JSON.stringify(res.body)).not.toContain('Owner Person');
  expect(res.body).not.toHaveProperty('email');
  expect(res.body).not.toHaveProperty('fullName');
  expect(res.body).not.toHaveProperty('phone');
});

test('list entries do not contain personal data either', async () => {
  addItem();
  const res = await request(app).get('/api/v1/items');
  const text = JSON.stringify(res.body);
  expect(text).not.toContain('owner@test.edu');
  expect(text).not.toContain('Owner Person');
});

test('GET /items/{id} returns 404 for a missing or malformed id', async () => {
  const missing = await request(app).get('/api/v1/items/9999');
  expect(missing.status).toBe(404);
  expect(missing.body.code).toBe('NOT_FOUND');
  const bad = await request(app).get('/api/v1/items/abc');
  expect(bad.status).toBe(404);
});

test('GET /categories lists only active categories', async () => {
  db.prepare("UPDATE categories SET active = 0 WHERE name = 'Clothing'").run();
  const res = await request(app).get('/api/v1/categories');
  expect(res.status).toBe(200);
  expect(res.body.map((c) => c.name)).toEqual(['Electronics', 'Documents', 'Keys', 'Other']);
  expect(res.body[0]).toEqual({ id: 1, name: 'Electronics' });
});
