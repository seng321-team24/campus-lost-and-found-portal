const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

describe('Owner listing management at /api/v1/items/:id', () => {
  let db, app, user, token, id;

  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
    ({ user, token } = makeUser(db));
    const categoryId = db.prepare('SELECT id FROM categories LIMIT 1').get().id;
    id = db.prepare(`
      INSERT INTO items (type, title, description, category_id, location, owner_id)
      VALUES ('LOST', 'Blue bag', 'Canvas backpack', ?, 'Library', ?)
    `).run(categoryId, user.id).lastInsertRowid;
  });

  afterEach(() => db.close());

  const put = (itemId, body) =>
    request(app).put('/api/v1/items/' + itemId).set('Authorization', 'Bearer ' + token).send(body);

  test('edits the owner’s listing and retains omitted fields', async () => {
    const response = await put(id, { title: 'Blue backpack' }).expect(200);
    expect(response.body).toMatchObject({ title: 'Blue backpack', location: 'Library', status: 'OPEN' });
  });

  test('requires authentication', async () => {
    await request(app).put('/api/v1/items/' + id).send({ title: 'New' }).expect(401);
  });

  test('rejects edits from another user', async () => {
    const other = db.prepare(`
      INSERT INTO users (email, password_hash, full_name)
      VALUES ('other@example.com', 'unused', 'Other Owner')
    `).run();
    db.prepare('UPDATE items SET owner_id = ? WHERE id = ?').run(other.lastInsertRowid, id);
    await put(id, { title: 'New' }).expect(403);
    expect(db.prepare('SELECT title FROM items WHERE id = ?').get(id).title).toBe('Blue bag');
  });

  test('returns 404 for a missing listing', async () => {
    await put(id + 1, { title: 'New' }).expect(404);
  });

  test.each([{ title: ' ' }, { status: 'CLAIMED' }, { eventDate: '2026-02-29' }])(
    'rejects invalid changes %j',
    async body => {
      await put(id, body).expect(400);
    }
  );

  test('closes an open listing and records one status audit entry', async () => {
    const response = await put(id, { status: 'CLOSED' }).expect(200);
    expect(response.body.status).toBe('CLOSED');
    const entries = db.prepare('SELECT * FROM audit_logs').all();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ actor_id: user.id, target_id: id, action: 'ITEM_STATUS' });
    expect(JSON.parse(entries[0].after_value)).toEqual({ status: 'CLOSED' });
  });

  test.each(['CLAIM_PENDING', 'CLOSED', 'CLAIMED', 'RETURNED'])(
    'returns 409 and leaves the audit log untouched when closing a %s listing',
    async status => {
      db.prepare('UPDATE items SET status = ? WHERE id = ?').run(status, id);
      await put(id, { status: 'CLOSED' }).expect(409);
      expect(db.prepare('SELECT COUNT(*) AS count FROM audit_logs').get().count).toBe(0);
    }
  );

  describe('DELETE', () => {
    const remove = itemId =>
      request(app).delete('/api/v1/items/' + itemId).set('Authorization', 'Bearer ' + token);

    test('deletes an owned listing without a reason', async () => {
      await remove(id).expect(204);
      expect(db.prepare('SELECT id FROM items WHERE id = ?').get(id)).toBeUndefined();
      await remove(id).expect(404);
    });

    test('returns 401 without authentication', async () => {
      await request(app).delete('/api/v1/items/' + id).expect(401);
    });

    test('returns 403 for a listing owned by another user', async () => {
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO users (email, password_hash, full_name)
        VALUES ('other@example.com', 'unused', 'Other Owner')
      `).run();
      db.prepare('UPDATE items SET owner_id = ? WHERE id = ?').run(lastInsertRowid, id);
      await remove(id).expect(403);
      expect(db.prepare('SELECT owner_id FROM items WHERE id = ?').get(id).owner_id).toBe(lastInsertRowid);
    });

    test('returns 409 and preserves both records when a claim references the listing', async () => {
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO users (email, password_hash, full_name)
        VALUES ('claimant@example.com', 'unused', 'Claimant')
      `).run();
      db.prepare('INSERT INTO claims (item_id, claimant_id, message) VALUES (?, ?, ?)')
        .run(id, lastInsertRowid, 'This is my backpack');
      await remove(id).expect(409);
      expect(db.prepare('SELECT id FROM items WHERE id = ?').get(id)).toBeDefined();
      expect(db.prepare('SELECT id FROM claims WHERE item_id = ?').get(id)).toBeDefined();
    });
  });
});
