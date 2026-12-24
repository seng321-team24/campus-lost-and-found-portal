const fs = require('fs');
const os = require('os');
const path = require('path');

// The upload folder is read when the modules load, so it is set before they are required.
const previousUploadDir = process.env.UPLOAD_DIR;
const uploadDir = fs.mkdtempSync(path.join(os.tmpdir(), 'm2-integration-'));
process.env.UPLOAD_DIR = uploadDir;

const request = require('supertest');
const { createApp } = require('../../src/app');
const { createDb } = require('../../src/db');
const { seedDemo, DEMO_PASSWORD } = require('../../src/seed');

const API = '/api/v1';
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

describe('M2 Listing Management Integration Tests', () => {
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

  afterAll(() => {
    fs.rmSync(uploadDir, { recursive: true, force: true });
    if (previousUploadDir === undefined) delete process.env.UPLOAD_DIR;
    else process.env.UPLOAD_DIR = previousUploadDir;
  });

  // Logs in through M1 and returns a helper that sends requests as that user.
  async function loginAs(email) {
    const res = await request(app).post(`${API}/auth/login`).send({ email, password: DEMO_PASSWORD });
    expect(res.status).toBe(200);
    const token = res.body.accessToken;
    return (method, url) => request(app)[method](`${API}${url}`).set('Authorization', `Bearer ${token}`);
  }

  async function createFoundItem(asUser, title = 'Silver umbrella') {
    const categories = await request(app).get(`${API}/categories`);
    expect(categories.status).toBe(200);
    const res = await asUser('post', '/items').send({
      type: 'FOUND',
      title,
      description: 'Left under a desk.',
      categoryId: categories.body[0].id,
      location: 'Room B-204',
      handoverPoint: 'Security office',
    });
    expect(res.status).toBe(201);
    return res.body;
  }

  const search = (q, status) => request(app).get(`${API}/items`).query({ q, status });

  test('M1 + M2 + M3 + M5: a listing is created, found, edited, closed and audited', async () => {
    const asOwner = await loginAs('ayse@campus.edu');
    const asModerator = await loginAs('moderator@campus.edu');
    const item = await createFoundItem(asOwner);

    const found = await search('Silver umbrella', 'OPEN');
    expect(found.body.items.map((i) => i.id)).toEqual([item.id]);

    const mine = await asOwner('get', '/users/me/items');
    expect(mine.body.map((i) => i.id)).toContain(item.id);

    const edited = await asOwner('put', `/items/${item.id}`).send({ title: 'Golden umbrella' });
    expect(edited.status).toBe(200);
    expect((await search('Silver umbrella')).body.total).toBe(0);
    expect((await search('Golden umbrella')).body.total).toBe(1);

    const closed = await asOwner('put', `/items/${item.id}`).send({ status: 'CLOSED' });
    expect(closed.status).toBe(200);
    expect((await search('Golden umbrella', 'OPEN')).body.total).toBe(0);
    expect((await search('Golden umbrella', 'CLOSED')).body.total).toBe(1);

    const audit = await asModerator('get', '/admin/audit-logs?action=ITEM_STATUS');
    expect(audit.status).toBe(200);
    expect(audit.body.items).toHaveLength(1);
    expect(audit.body.items[0]).toMatchObject({
      targetType: 'ITEM',
      targetId: item.id,
      beforeValue: { status: 'OPEN' },
      afterValue: { status: 'CLOSED' },
    });
  });

  test('M2 + M3: an uploaded photo is visible in the public detail and is served', async () => {
    const asOwner = await loginAs('ayse@campus.edu');
    const item = await createFoundItem(asOwner);

    const upload = await asOwner('post', `/items/${item.id}/photo`).attach('file', PNG, 'umbrella.png');
    expect(upload.status).toBe(200);

    const detail = await request(app).get(`${API}/items/${item.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.photoUrl).toMatch(/^\/uploads\/[0-9a-f]{32}\.png$/);

    const photo = await request(app).get(detail.body.photoUrl);
    expect(photo.status).toBe(200);
    expect(photo.headers['content-type']).toMatch(/image\/png/);
    expect(Buffer.compare(photo.body, PNG)).toBe(0);
  });

  test('M2 + M3 + M5 + mail: a moderator removal is hidden, audited and e-mailed', async () => {
    const asOwner = await loginAs('ayse@campus.edu');
    const asOther = await loginAs('mehmet@campus.edu');
    const asModerator = await loginAs('moderator@campus.edu');
    const item = await createFoundItem(asOwner);

    expect((await asOther('delete', `/items/${item.id}`).query({ reason: 'x' })).status).toBe(403);
    expect((await asModerator('delete', `/items/${item.id}`)).status).toBe(400);

    const removed = await asModerator('delete', `/items/${item.id}`).query({ reason: 'Duplicate listing' });
    expect(removed.status).toBe(204);
    expect((await request(app).get(`${API}/items/${item.id}`)).status).toBe(404);
    expect((await search('Silver umbrella')).body.total).toBe(0);

    const audit = await asModerator('get', '/admin/audit-logs?action=ITEM_REMOVED');
    expect(audit.body.items).toHaveLength(1);
    expect(audit.body.items[0]).toMatchObject({
      targetId: item.id,
      afterValue: { reason: 'Duplicate listing' },
    });

    const mails = db.prepare('SELECT * FROM email_outbox WHERE to_email = ?').all('ayse@campus.edu');
    expect(mails).toHaveLength(1);
    expect(mails[0].subject).toBe('Your listing was removed');
    expect(mails[0].body).toContain('Duplicate listing');
  });

  test('M2 + M4 + M5: a claim locks the listing and a rejection unlocks editing', async () => {
    const asOwner = await loginAs('ayse@campus.edu');
    const asClaimant = await loginAs('mehmet@campus.edu');
    const asStaff = await loginAs('staff@campus.edu');
    const item = await createFoundItem(asOwner);

    const claim = await asClaimant('post', `/items/${item.id}/claims`).send({ message: 'It is mine.' });
    expect(claim.status).toBe(201);

    expect((await asOwner('put', `/items/${item.id}`).send({ title: 'Changed' })).status).toBe(409);
    expect((await asOwner('delete', `/items/${item.id}`)).status).toBe(409);
    const locked = await request(app).get(`${API}/items/${item.id}`);
    expect(locked.body).toMatchObject({ title: 'Silver umbrella', status: 'CLAIM_PENDING' });

    const decision = await asStaff('post', `/claims/${claim.body.id}/decision`)
      .send({ decision: 'REJECTED', note: 'Proof does not match.' });
    expect(decision.status).toBe(200);

    const edited = await asOwner('put', `/items/${item.id}`).send({ title: 'Changed' });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ title: 'Changed', status: 'OPEN' });

    // The claim record is kept, so the listing still cannot be deleted.
    expect((await asOwner('delete', `/items/${item.id}`)).status).toBe(409);
  });
});
