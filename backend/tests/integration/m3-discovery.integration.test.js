const request = require('supertest');
const { createApp } = require('../../src/app');
const { createDb } = require('../../src/db');
const { seedDemo, DEMO_PASSWORD } = require('../../src/seed');

const API = '/api/v1';

// M3 integration tests: the public discovery endpoints work together with the
// listing endpoints (M2), login (M1), category management (M3) and the audit log (M5).
describe('M3 Discovery and Category Integration Tests', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    seedDemo(db);
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  // Logs in through M1 and returns a helper that sends requests as that user.
  async function loginAs(email) {
    const res = await request(app).post(`${API}/auth/login`).send({ email, password: DEMO_PASSWORD });
    expect(res.status).toBe(200);
    const token = res.body.accessToken;
    return (method, url) => request(app)[method](`${API}${url}`).set('Authorization', `Bearer ${token}`);
  }

  async function categoryIdByName(name) {
    const res = await request(app).get(`${API}/categories`);
    expect(res.status).toBe(200);
    const found = res.body.find((c) => c.name === name);
    expect(found).toBeDefined();
    return found.id;
  }

  const titlesOf = (res) => res.body.items.map((i) => i.title).sort();

  test('visitors without a token can search and filter the demo listings', async () => {
    const all = await request(app).get(`${API}/items`);
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(3);
    expect(all.body.items).toHaveLength(3);

    const documents = await categoryIdByName('Documents');

    const byKeyword = await request(app).get(`${API}/items`).query({ q: 'wallet' });
    expect(titlesOf(byKeyword)).toEqual(['Black wallet']);

    const lost = await request(app).get(`${API}/items`).query({ type: 'LOST' });
    expect(titlesOf(lost)).toEqual(['Student card']);

    const byCategory = await request(app).get(`${API}/items`).query({ categoryId: documents });
    expect(titlesOf(byCategory)).toEqual(['Black wallet', 'Student card']);

    const byLocation = await request(app).get(`${API}/items`).query({ location: 'cafeteria' });
    expect(titlesOf(byLocation)).toEqual(['Blue backpack']);

    const fromDate = await request(app).get(`${API}/items`).query({ dateFrom: '2026-12-02' });
    expect(titlesOf(fromDate)).toEqual(['Blue backpack', 'Student card']);

    const toDate = await request(app).get(`${API}/items`).query({ dateTo: '2026-12-01' });
    expect(titlesOf(toDate)).toEqual(['Black wallet']);

    const combined = await request(app).get(`${API}/items`).query({ type: 'FOUND', categoryId: documents });
    expect(titlesOf(combined)).toEqual(['Black wallet']);

    const nothing = await request(app).get(`${API}/items`).query({ q: 'no-such-item' });
    expect(nothing.status).toBe(200);
    expect(nothing.body.total).toBe(0);
    expect(nothing.body.items).toEqual([]);
  });

  test('a listing created by a student is found through discovery and shows no personal data', async () => {
    const asAyse = await loginAs('ayse@campus.edu');
    const categoryId = await categoryIdByName('Other');

    const created = await asAyse('post', '/items').send({
      type: 'FOUND',
      title: 'Green thermos',
      description: 'Left on a bench in the garden.',
      categoryId,
      location: 'Garden',
      handoverPoint: 'Security office',
    });
    expect(created.status).toBe(201);

    const search = await request(app).get(`${API}/items`).query({ q: 'thermos' });
    expect(search.status).toBe(200);
    expect(search.body.total).toBe(1);
    expect(search.body.items[0].id).toBe(created.body.id);
    expect(search.body.items[0].status).toBe('OPEN');

    const detail = await request(app).get(`${API}/items/${created.body.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe('Green thermos');
    expect(detail.body.categoryId).toBe(categoryId);

    const text = JSON.stringify([search.body, detail.body]);
    expect(text).not.toContain('ayse@campus.edu');
    expect(text).not.toContain('Ayse Demo');
  });

  test('pagination returns every listing exactly once', async () => {
    const first = await request(app).get(`${API}/items`).query({ page: 1, pageSize: 2 });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ page: 1, pageSize: 2, total: 3 });
    expect(first.body.items).toHaveLength(2);

    const second = await request(app).get(`${API}/items`).query({ page: 2, pageSize: 2 });
    expect(second.status).toBe(200);
    expect(second.body.items).toHaveLength(1);

    const ids = [...first.body.items, ...second.body.items].map((i) => i.id);
    expect(new Set(ids).size).toBe(3);
  });

  test('invalid queries and unknown listings are rejected', async () => {
    const badQueries = [
      { type: 'BROKEN' },
      { status: 'GONE' },
      { page: '0' },
      { pageSize: '101' },
      { categoryId: 'abc' },
      { dateFrom: '2026-13-01' },
      { dateFrom: '2026-12-05', dateTo: '2026-12-01' },
    ];
    for (const query of badQueries) {
      const res = await request(app).get(`${API}/items`).query(query);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    }

    // "%" typed by the user is plain text, not a wildcard.
    const wildcard = await request(app).get(`${API}/items`).query({ q: '%' });
    expect(wildcard.status).toBe(200);
    expect(wildcard.body.total).toBe(0);

    expect((await request(app).get(`${API}/items/9999`)).status).toBe(404);
    expect((await request(app).get(`${API}/items/abc`)).status).toBe(404);
  });

  test('a moderator manages the category lifecycle and every change is audited', async () => {
    const asModerator = await loginAs('moderator@campus.edu');
    const asStudent = await loginAs('ayse@campus.edu');

    const noToken = await request(app).post(`${API}/categories`).send({ name: 'Sports gear' });
    expect(noToken.status).toBe(401);
    const asStudentRes = await asStudent('post', '/categories').send({ name: 'Sports gear' });
    expect(asStudentRes.status).toBe(403);

    const created = await asModerator('post', '/categories').send({ name: 'Sports gear' });
    expect(created.status).toBe(201);
    const id = created.body.id;

    const visible = await request(app).get(`${API}/categories`);
    expect(visible.body.map((c) => c.name)).toContain('Sports gear');

    const duplicate = await asModerator('post', '/categories').send({ name: 'sports GEAR' });
    expect(duplicate.status).toBe(409);

    const renamed = await asModerator('patch', `/categories/${id}`).send({ name: 'Sports equipment' });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe('Sports equipment');

    const deactivated = await asModerator('patch', `/categories/${id}`).send({ active: false });
    expect(deactivated.status).toBe(200);

    const afterwards = await request(app).get(`${API}/categories`);
    expect(afterwards.body.map((c) => c.name)).not.toContain('Sports equipment');

    const audit = await asModerator('get', '/admin/audit-logs?action=CATEGORY_CHANGE&pageSize=100');
    expect(audit.status).toBe(200);
    const entries = audit.body.items.filter((e) => e.targetId === id);
    expect(entries).toHaveLength(3);
  });
});
