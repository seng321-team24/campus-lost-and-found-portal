const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

// Dates relative to the campus calendar (Europe/Istanbul), as in items/index.js.
const campusToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
const campusTomorrow = () => {
  const d = new Date(campusToday() + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

// Extra M2 checks for PR #125 / #126 (m2-fixes.patch).
// Contract: api/openapi.yaml (ItemCreate, ItemUpdate, deleteItem, Error),
// docs/srs/m2-listings.md, src/permissions.js (removeAnyItem), src/audit.js.
describe('M2 listing management - extra cases', () => {
  let db, app, owner, ownerToken, categoryId, otherCategoryId, id;

  const auth = token => ({ Authorization: 'Bearer ' + token });
  const insertItem = (fields = {}) => {
    const row = {
      type: 'LOST', title: 'Blue bag', description: 'Canvas backpack', category_id: categoryId,
      location: 'Library', handover_point: null, event_date: null, status: 'OPEN', owner_id: owner.id, ...fields,
    };
    return Number(db.prepare(`
      INSERT INTO items (type, title, description, category_id, location, handover_point, event_date, status, owner_id)
      VALUES (@type, @title, @description, @category_id, @location, @handover_point, @event_date, @status, @owner_id)
    `).run(row).lastInsertRowid);
  };
  const row = itemId => db.prepare('SELECT * FROM items WHERE id = ?').get(itemId);
  const auditCount = () => db.prepare('SELECT COUNT(*) AS n FROM audit_logs').get().n;
  const itemCount = () => db.prepare('SELECT COUNT(*) AS n FROM items').get().n;
  const mailCount = () => db.prepare('SELECT COUNT(*) AS n FROM email_outbox').get().n;
  const emailOf = (userId) => db.prepare('SELECT email FROM users WHERE id = ?').get(userId).email;
  const expectValidation = (res, ...messages) => {
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(typeof res.body.message).toBe('string');
    expect(Array.isArray(res.body.details)).toBe(true);
    res.body.details.forEach(d => expect(typeof d).toBe('string'));
    expect(res.body.details).toEqual(expect.arrayContaining(messages));
  };

  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
    ({ user: owner, token: ownerToken } = makeUser(db, 'STUDENT'));
    [categoryId, otherCategoryId] = db.prepare('SELECT id FROM categories ORDER BY id LIMIT 2').all().map(r => r.id);
    id = insertItem();
  });
  afterEach(() => db.close());

  // ------------------------------------------------------------------ DELETE
  describe('DELETE /api/v1/items/:id by a moderator', () => {
    let modToken, mod;
    beforeEach(() => ({ user: mod, token: modToken } = makeUser(db, 'MODERATOR')));

    test('removes another user\'s listing with a reason and writes exactly one audit record', async () => {
      await request(app).delete(`/api/v1/items/${id}?reason=%20Spam%20listing%20`).set(auth(modToken)).expect(204);
      expect(row(id)).toBeUndefined();
      const logs = db.prepare('SELECT * FROM audit_logs').all();
      expect(logs).toHaveLength(1);
      expect(logs[0]).toMatchObject({ actor_id: mod.id, action: 'ITEM_REMOVED', target_type: 'ITEM', target_id: id });
      expect(JSON.parse(logs[0].before_value)).toEqual({ status: 'OPEN', ownerId: owner.id });
      expect(JSON.parse(logs[0].after_value)).toEqual({ reason: 'Spam listing' });
    });

    test.each([
      ['no reason', '', "reason is required to remove another user's listing"],
      ['a blank reason', '?reason=%20%20', "reason is required to remove another user's listing"],
      ['a reason over 500 characters', '?reason=' + 'x'.repeat(501), 'reason must be a single string of at most 500 characters'],
      ['a repeated reason parameter', '?reason=a&reason=b', 'reason must be a single string of at most 500 characters'],
    ])('returns 400 for %s and keeps the listing', async (_, query, message) => {
      const res = await request(app).delete(`/api/v1/items/${id}${query}`).set(auth(modToken)).expect(400);
      expectValidation(res, message);
      expect(row(id)).toBeDefined();
      expect(auditCount()).toBe(0);
      expect(mailCount()).toBe(0);
    });

    test('queues exactly one e-mail to the listing owner with the reason', async () => {
      await request(app).delete(`/api/v1/items/${id}?reason=Spam%20listing`).set(auth(modToken)).expect(204);
      const mails = db.prepare('SELECT * FROM email_outbox').all();
      expect(mails).toHaveLength(1);
      expect(mails[0]).toMatchObject({ to_email: emailOf(owner.id), status: 'PENDING' });
      expect(mails[0].body).toContain('Blue bag');
      expect(mails[0].body).toContain('Reason: Spam listing');
      expect(mails[0].body).not.toContain(emailOf(mod.id));
    });

    test('a failing mail queue does not undo the removal', async () => {
      db.exec('DROP TABLE email_outbox');
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      await request(app).delete(`/api/v1/items/${id}?reason=Spam`).set(auth(modToken)).expect(204);
      expect(row(id)).toBeUndefined();
      expect(auditCount()).toBe(1);
      expect(spy).toHaveBeenCalled();
      spy.mockRestore();
    });

    test('checks the 500-character limit after trimming the reason', async () => {
      await request(app).delete(`/api/v1/items/${id}?reason=%20${'x'.repeat(500)}%20`).set(auth(modToken)).expect(204);
    });

    test('can delete its own listing without a reason and without an audit record', async () => {
      const ownId = insertItem({ owner_id: mod.id });
      await request(app).delete(`/api/v1/items/${ownId}`).set(auth(modToken)).expect(204);
      expect(auditCount()).toBe(0);
      expect(mailCount()).toBe(0);
    });

    test('still gets 409 when a claim references the listing', async () => {
      const { user: claimant } = makeUser(db, 'STUDENT');
      db.prepare('INSERT INTO claims (item_id, claimant_id, message) VALUES (?, ?, ?)').run(id, claimant.id, 'Mine');
      await request(app).delete(`/api/v1/items/${id}?reason=Spam`).set(auth(modToken)).expect(409);
      expect(row(id)).toBeDefined();
      expect(auditCount()).toBe(0);
      expect(mailCount()).toBe(0);
    });

    test('gets 404 for a missing listing', async () => {
      await request(app).delete(`/api/v1/items/${id + 100}?reason=Spam`).set(auth(modToken)).expect(404);
    });
  });

  describe('DELETE /api/v1/items/:id by other roles', () => {
    test.each(['STUDENT', 'STAFF'])('%s cannot remove another user\'s listing even with a reason', async role => {
      const { token } = makeUser(db, role);
      await request(app).delete(`/api/v1/items/${id}?reason=Spam`).set(auth(token)).expect(403);
      expect(row(id)).toBeDefined();
      expect(auditCount()).toBe(0);
    });

    test('the owner may pass an optional reason; no audit record is written', async () => {
      await request(app).delete(`/api/v1/items/${id}?reason=Found%20it`).set(auth(ownerToken)).expect(204);
      expect(row(id)).toBeUndefined();
      expect(auditCount()).toBe(0);
      expect(mailCount()).toBe(0);
    });

    test.each(['abc', '0', '-1', '1.5'])('returns 400 with details for the invalid id %s', async bad => {
      const res = await request(app).delete('/api/v1/items/' + bad).set(auth(ownerToken)).expect(400);
      expectValidation(res, 'itemId must be a positive integer');
    });
  });

  // ------------------------------------------------------------------ POST
  describe('POST /api/v1/items', () => {
    const base = () => ({ type: 'LOST', title: 'Black wallet', description: 'Leather', categoryId, location: 'Cafeteria' });
    const post = body => request(app).post('/api/v1/items').set(auth(ownerToken)).send(body);

    test('lists every invalid field in details as strings', async () => {
      const res = await post({ type: 'OTHER', title: '', categoryId: 'x', eventDate: '2026-13-01' }).expect(400);
      expectValidation(res,
        'type must be LOST or FOUND', 'title must be a non-empty string', 'description is required',
        'location is required', 'categoryId must be an integer', 'eventDate must be a valid date in YYYY-MM-DD format');
      expect(itemCount()).toBe(1);
    });

    test('reports a missing and an inactive category differently', async () => {
      const { categoryId: _, ...noCategory } = base();
      expectValidation(await post(noCategory).expect(400), 'categoryId is required');
      db.prepare('UPDATE categories SET active = 0 WHERE id = ?').run(categoryId);
      expectValidation(await post(base()).expect(400), 'categoryId must refer to an active category');
    });

    test('rejects a non-object body with details', async () => {
      expectValidation(await post([base()]).expect(400), 'request body must be a JSON object');
    });

    test('checks title and description lengths after trimming and stores trimmed values', async () => {
      const title = 't'.repeat(120);
      const description = 'd'.repeat(1000);
      const res = await post({ ...base(), title: `  ${title}  `, description: `\n${description}\t` }).expect(201);
      expect(res.body.title).toBe(title);
      expect(row(res.body.id).description).toBe(description);
    });

    test.each([
      ['title', 121, 'title must be at most 120 characters'],
      ['description', 1001, 'description must be at most 1000 characters'],
    ])('still rejects a %s longer than the limit after trimming', async (field, n, message) => {
      expectValidation(await post({ ...base(), [field]: ` ${'x'.repeat(n)} ` }).expect(400), message);
    });

    test('counts characters, not UTF-16 units (Turkish and emoji)', async () => {
      const title = 'ğ'.repeat(119) + '😀';
      const res = await post({ ...base(), title }).expect(201);
      expect(res.body.title).toBe(title);
    });

    test('FOUND requires handoverPoint and stores it trimmed', async () => {
      expectValidation(await post({ ...base(), type: 'FOUND' }).expect(400), 'handoverPoint is required');
      const res = await post({ ...base(), type: 'FOUND', handoverPoint: ' Security desk ' }).expect(201);
      expect(res.body.handoverPoint).toBe('Security desk');
    });

    test('LOST ignores handoverPoint (current behaviour, open team decision)', async () => {
      const res = await post({ ...base(), handoverPoint: 'Security desk' }).expect(201);
      expect(res.body).not.toHaveProperty('handoverPoint');
      expect(row(res.body.id).handover_point).toBeNull();
    });

    test('eventDate is optional and omitted from the response when absent', async () => {
      const res = await post(base()).expect(201);
      expect(res.body).not.toHaveProperty('eventDate');
      expect(row(res.body.id).event_date).toBeNull();
    });

    test.each(['2024-02-29', '2000-01-01'])('accepts the valid date %s', async eventDate => {
      const res = await post({ ...base(), eventDate }).expect(201);
      expect(res.body.eventDate).toBe(eventDate);
    });

    test("accepts today's campus date", async () => {
      const res = await post({ ...base(), eventDate: campusToday() }).expect(201);
      expect(res.body.eventDate).toBe(campusToday());
    });

    test.each([['tomorrow', campusTomorrow], ['a later year', () => '2999-01-01']])(
      'rejects a date in the future (%s) without inserting', async (_, date) => {
        expectValidation(await post({ ...base(), eventDate: date() }).expect(400), 'eventDate must not be in the future');
        expect(itemCount()).toBe(1);
      });

    test.each([
      ['2023-02-29'], ['2026-04-31'], ['2026-13-01'], ['2026-1-5'], ['05.01.2026'],
      ['2026-01-05T10:00:00Z'], [''], [null], [20260105],
    ])('rejects the invalid eventDate %j', async eventDate => {
      expectValidation(await post({ ...base(), eventDate }).expect(400), 'eventDate must be a valid date in YYYY-MM-DD format');
      expect(itemCount()).toBe(1);
    });
  });

  // ------------------------------------------------------------------ PUT
  describe('PUT /api/v1/items/:id', () => {
    const put = (itemId, body, token = ownerToken) =>
      request(app).put('/api/v1/items/' + itemId).set(auth(token)).send(body);

    describe('category', () => {
      test('accepts the listing\'s own category even after it was deactivated', async () => {
        db.prepare('UPDATE categories SET active = 0 WHERE id = ?').run(categoryId);
        const res = await put(id, { categoryId, title: 'Blue backpack' }).expect(200);
        expect(res.body).toMatchObject({ categoryId, title: 'Blue backpack' });
      });

      test('rejects a different inactive category', async () => {
        db.prepare('UPDATE categories SET active = 0 WHERE id = ?').run(otherCategoryId);
        expectValidation(await put(id, { categoryId: otherCategoryId }).expect(400),
          'categoryId must refer to an active category');
        expect(row(id).category_id).toBe(categoryId);
      });

      test('changes to another active category', async () => {
        const res = await put(id, { categoryId: otherCategoryId }).expect(200);
        expect(res.body.categoryId).toBe(otherCategoryId);
      });

      test.each([['1'], [null], [1.5], [999999]])('rejects categoryId %j', async value => {
        const res = await put(id, { categoryId: value }).expect(400);
        expect(res.body.code).toBe('VALIDATION_ERROR');
        expect(res.body.details).toHaveLength(1);
      });
    });

    describe('text fields', () => {
      test('checks lengths after trimming and stores trimmed values', async () => {
        const res = await put(id, { title: ` ${'t'.repeat(120)} `, description: ` ${'d'.repeat(1000)} `, location: ' Gym ' }).expect(200);
        expect(res.body).toMatchObject({ title: 't'.repeat(120), location: 'Gym' });
        expect(row(id).description).toBe('d'.repeat(1000));
      });

      test('lists every invalid field and changes nothing', async () => {
        const res = await put(id, { title: 'x'.repeat(121), description: '', location: 5 }).expect(400);
        expectValidation(res, 'title must be at most 120 characters',
          'description must be a non-empty string', 'location must be a non-empty string');
        expect(row(id)).toMatchObject({ title: 'Blue bag', description: 'Canvas backpack', location: 'Library' });
      });

      test.each([['title'], ['description'], ['location']])('rejects null for %s', async field => {
        expectValidation(await put(id, { [field]: null }).expect(400), `${field} must be a non-empty string`);
      });
    });

    describe('handoverPoint', () => {
      test('is rejected on a LOST listing with a field message', async () => {
        expectValidation(await put(id, { handoverPoint: 'Security desk' }).expect(400),
          'handoverPoint is only allowed for FOUND listings');
      });

      test('updates a FOUND listing (trimmed) and rejects a blank value', async () => {
        const found = insertItem({ type: 'FOUND', handover_point: 'Security desk' });
        const res = await put(found, { handoverPoint: ' Library desk ' }).expect(200);
        expect(res.body.handoverPoint).toBe('Library desk');
        expectValidation(await put(found, { handoverPoint: '  ' }).expect(400), 'handoverPoint must be a non-empty string');
        expect(row(found).handover_point).toBe('Library desk');
      });
    });

    describe('eventDate', () => {
      test('sets, then keeps the date when it is omitted', async () => {
        await put(id, { eventDate: '2024-02-29' }).expect(200);
        const res = await put(id, { title: 'Blue backpack' }).expect(200);
        expect(res.body.eventDate).toBe('2024-02-29');
      });

      test.each([['2023-02-29'], ['2026-1-5'], ['2026-01-05T10:00:00Z'], [null], ['']])(
        'rejects %j and keeps the stored date', async eventDate => {
          db.prepare('UPDATE items SET event_date = ? WHERE id = ?').run('2026-01-01', id);
          expectValidation(await put(id, { eventDate }).expect(400), 'eventDate must be a valid date in YYYY-MM-DD format');
          expect(row(id).event_date).toBe('2026-01-01');
        });

      test('rejects a future date and keeps the stored date', async () => {
        db.prepare('UPDATE items SET event_date = ? WHERE id = ?').run('2026-01-01', id);
        expectValidation(await put(id, { eventDate: campusTomorrow() }).expect(400), 'eventDate must not be in the future');
        expect(row(id).event_date).toBe('2026-01-01');
      });
    });

    describe('only OPEN listings can be edited', () => {
      test.each(['CLAIM_PENDING', 'CLAIMED', 'RETURNED', 'CLOSED'])(
        'returns 409 and changes nothing for a %s listing', async status => {
          db.prepare('UPDATE items SET status = ? WHERE id = ?').run(status, id);
          const before = row(id);
          const res = await put(id, { title: 'Changed title', location: 'Cafeteria' }).expect(409);
          expect(res.body.message).toBe('Only open listings can be edited');
          expect(row(id)).toEqual(before);
        });

      test('still reports field errors (400) before the lock (409)', async () => {
        db.prepare("UPDATE items SET status = 'CLAIMED' WHERE id = ?").run(id);
        await put(id, { title: ' ' }).expect(400);
      });

      test('a non-owner still gets 403, not 409', async () => {
        db.prepare("UPDATE items SET status = 'CLAIMED' WHERE id = ?").run(id);
        const { token } = makeUser(db, 'STUDENT');
        await put(id, { title: 'Changed title' }, token).expect(403);
      });
    });

    describe('status and order of checks', () => {
      test('rejects any status other than CLOSED with a field message', async () => {
        expectValidation(await put(id, { status: 'OPEN' }).expect(400), 'status must be CLOSED');
      });

      test('a non-owner cannot close the listing and no audit is written', async () => {
        const { token } = makeUser(db, 'STUDENT');
        await put(id, { status: 'CLOSED' }, token).expect(403);
        expect(row(id).status).toBe('OPEN');
        expect(auditCount()).toBe(0);
      });

      test('a moderator who is not the owner cannot edit the listing', async () => {
        const { token } = makeUser(db, 'MODERATOR');
        await put(id, { title: 'Changed' }, token).expect(403);
      });

      test('404 and 403 come before body validation', async () => {
        await put(id + 100, { title: ' ' }).expect(404);
        const { token } = makeUser(db, 'STUDENT');
        await put(id, { title: ' ' }, token).expect(403);
      });

      test('400 for invalid fields comes before 409 for closing a non-open listing', async () => {
        db.prepare("UPDATE items SET status = 'CLAIMED' WHERE id = ?").run(id);
        await put(id, { title: ' ', status: 'CLOSED' }).expect(400);
        await put(id, { status: 'CLOSED' }).expect(409);
      });

      test('close keeps edits in the same request and audits only the status', async () => {
        const res = await put(id, { title: 'Blue backpack', status: 'CLOSED' }).expect(200);
        expect(res.body).toMatchObject({ title: 'Blue backpack', status: 'CLOSED' });
        const logs = db.prepare('SELECT before_value, after_value FROM audit_logs').all();
        expect(logs).toHaveLength(1);
        expect(JSON.parse(logs[0].before_value)).toEqual({ status: 'OPEN' });
      });

      test('a failed edit inside the close request rolls back the close and the audit', async () => {
        await put(id, { title: ' ', status: 'CLOSED' }).expect(400);
        expect(row(id).status).toBe('OPEN');
        expect(auditCount()).toBe(0);
      });

      test('plain edits are not audited', async () => {
        await put(id, { title: 'Blue backpack' }).expect(200);
        expect(auditCount()).toBe(0);
      });
    });

    describe('request shape', () => {
      test('an empty object changes nothing', async () => {
        const before = row(id);
        await put(id, {}).expect(200);
        expect(row(id)).toEqual(before);
      });

      test('fields that are not in ItemUpdate are ignored (ownerId, type, photoUrl)', async () => {
        const { user: other } = makeUser(db, 'STUDENT');
        await put(id, { ownerId: other.id, type: 'FOUND', photoUrl: 'https://x.test/a.png' }).expect(200);
        expect(row(id)).toMatchObject({ owner_id: owner.id, type: 'LOST', photo_url: null });
      });

      test('rejects a JSON array body with details', async () => {
        expectValidation(await put(id, [{ title: 'x' }]).expect(400), 'request body must be a JSON object');
      });

      test('returns 400 with details for an invalid id', async () => {
        expectValidation(await put('abc', { title: 'x' }).expect(400), 'itemId must be a positive integer');
      });

      test('returns 401 for an invalid token', async () => {
        const res = await put(id, { title: 'x' }, 'not-a-token').expect(401);
        expect(res.body.code).toBe('UNAUTHORIZED');
      });
    });
  });
});
