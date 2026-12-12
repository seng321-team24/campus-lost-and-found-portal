const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

describe('M5 Admin User Management (US-26)', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
  });

  test('GET /admin/users returns 403 for STUDENT', async () => {
    const { token } = makeUser(db, 'STUDENT');
    const res = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });

  test('PATCH /admin/users/:userId changes role (200) and writes audit log', async () => {
    const { token: modToken } = makeUser(db, 'MODERATOR');
    const { user: target } = makeUser(db, 'STUDENT');

    const res = await request(app)
      .patch(`/api/v1/admin/users/${target.id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ role: 'STAFF' });

    expect(res.status).toBe(200);
    expect(res.body.role).toBe('STAFF');

    const audit = db
      .prepare("SELECT * FROM audit_logs WHERE action = 'ROLE_CHANGE' AND target_id = ?")
      .get(target.id);
    expect(audit).toBeTruthy();
  });

  test('Suspended user cannot login (403)', async () => {
    const { token: modToken } = makeUser(db, 'MODERATOR');
    const { user: target } = makeUser(db, 'STUDENT', 'suspended@campus.edu');

    await request(app)
      .patch(`/api/v1/admin/users/${target.id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ suspended: true });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'suspended@campus.edu',
      password: 'Password!',
    });
    expect(loginRes.status).toBe(403);
  });

  test('PATCH /admin/users/:userId returns 404 for nonexistent user', async () => {
    const { token: modToken } = makeUser(db, 'MODERATOR');
    const res = await request(app)
      .patch('/api/v1/admin/users/99999')
      .set('Authorization', `Bearer ${modToken}`)
      .send({ role: 'STAFF' });
    expect(res.status).toBe(404);
  });
});
