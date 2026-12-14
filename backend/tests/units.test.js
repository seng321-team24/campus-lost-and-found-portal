const { createDb } = require('../src/db');
const { seedDemo } = require('../src/seed');
const { writeAudit } = require('../src/audit');
const { toUser, toCategory, toItem, toClaim } = require('../src/mappers');
const { E, HttpError, errorHandler } = require('../src/errors');

function fakeRes() {
  const res = { headersSent: false, statusCode: null, body: null };
  res.status = (s) => {
    res.statusCode = s;
    return res;
  };
  res.json = (b) => {
    res.body = b;
    return res;
  };
  return res;
}

test('createDb creates the default categories', () => {
  const db = createDb();
  const names = db.prepare('SELECT name FROM categories ORDER BY id').all().map((r) => r.name);
  expect(names).toEqual(['Electronics', 'Documents', 'Clothing', 'Keys', 'Other']);
});

test('seedDemo adds the demo users once and never twice', () => {
  const db = createDb();
  seedDemo(db);
  seedDemo(db);
  const users = db.prepare('SELECT email, role FROM users ORDER BY id').all();
  expect(users).toHaveLength(4);
  expect(users[0].role).toBe('MODERATOR');
  expect(users[1].role).toBe('STAFF');
});

test('seed stores a bcrypt hash, never the plain password', () => {
  const db = createDb();
  seedDemo(db);
  const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('ayse@campus.edu');
  expect(row.password_hash).not.toBe('Passw0rd!');
  expect(row.password_hash.length).toBeGreaterThan(20);
});

test('writeAudit stores exactly one record with JSON before/after values', () => {
  const db = createDb();
  writeAudit(db, {
    actorId: 1,
    action: 'CATEGORY_CHANGE',
    targetType: 'CATEGORY',
    targetId: 2,
    before: { name: 'Keys' },
    after: { name: 'Keychains' },
  });
  const rows = db.prepare('SELECT * FROM audit_logs').all();
  expect(rows).toHaveLength(1);
  expect(rows[0].action).toBe('CATEGORY_CHANGE');
  expect(JSON.parse(rows[0].before_value)).toEqual({ name: 'Keys' });
  expect(JSON.parse(rows[0].after_value)).toEqual({ name: 'Keychains' });
});

test('writeAudit allows empty before/after values', () => {
  const db = createDb();
  writeAudit(db, { actorId: 1, action: 'LOGIN', targetType: 'USER', targetId: 1 });
  const row = db.prepare('SELECT before_value, after_value FROM audit_logs').get();
  expect(row.before_value).toBeNull();
  expect(row.after_value).toBeNull();
});

test('toUser uses camelCase and never returns the password hash', () => {
  const user = toUser({
    id: 1,
    full_name: 'Ayse Demo',
    email: 'ayse@campus.edu',
    role: 'STUDENT',
    password_hash: 'secret',
    created_at: '2026-12-05 10:00:00',
  });
  expect(user.fullName).toBe('Ayse Demo');
  expect(user.createdAt).toBe('2026-12-05T10:00:00Z');
  expect(user.password_hash).toBeUndefined();
  expect(user.passwordHash).toBeUndefined();
});

test('toCategory returns only id and name', () => {
  expect(toCategory({ id: 3, name: 'Clothing', active: 1 })).toEqual({ id: 3, name: 'Clothing' });
});

test('toItem maps column names and leaves out empty values', () => {
  const item = toItem({
    id: 5,
    type: 'FOUND',
    title: 'Black wallet',
    description: 'Found near the library',
    category_id: 2,
    location: 'Library',
    handover_point: 'Security office',
    event_date: '2026-12-01',
    photo_url: null,
    status: 'OPEN',
    owner_id: 3,
    created_at: '2026-12-05 10:00:00',
  });
  expect(item.categoryId).toBe(2);
  expect(item.handoverPoint).toBe('Security office');
  expect(item.ownerId).toBe(3);
  expect(item.photoUrl).toBeUndefined();
});

test('toClaim maps column names and formats the dates', () => {
  const claim = toClaim({
    id: 7,
    item_id: 5,
    claimant_id: 4,
    message: 'It is mine',
    status: 'PENDING',
    decision_note: null,
    created_at: '2026-12-05 11:00:00',
    decided_at: null,
  });
  expect(claim.itemId).toBe(5);
  expect(claim.claimantId).toBe(4);
  expect(claim.createdAt).toBe('2026-12-05T11:00:00Z');
  expect(claim.decidedAt).toBeUndefined();
});

test('error helpers use the status codes and codes of the OpenAPI Error schema', () => {
  expect(E.badRequest('x').status).toBe(400);
  expect(E.badRequest('x').code).toBe('VALIDATION_ERROR');
  expect(E.unauthorized().status).toBe(401);
  expect(E.forbidden().status).toBe(403);
  expect(E.notFound().status).toBe(404);
  expect(E.conflict().status).toBe(409);
  expect(E.conflict()).toBeInstanceOf(HttpError);
});

test('errorHandler returns code, message and details for known errors', () => {
  const res = fakeRes();
  errorHandler(E.badRequest('Invalid input', [{ field: 'title' }]), {}, res, () => {});
  expect(res.statusCode).toBe(400);
  expect(res.body).toEqual({
    code: 'VALIDATION_ERROR',
    message: 'Invalid input',
    details: [{ field: 'title' }],
  });
});

test('errorHandler hides the message of unexpected errors', () => {
  const res = fakeRes();
  const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
  errorHandler(new Error('database exploded'), {}, res, () => {});
  expect(res.statusCode).toBe(500);
  expect(res.body.message).toBe('Internal server error');
  expect(res.body.code).toBe('INTERNAL_ERROR');
  spy.mockRestore();
});
