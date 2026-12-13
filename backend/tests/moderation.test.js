const request = require('supertest');
const bcrypt = require('bcryptjs');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { signToken } = require('../src/auth/middleware');
const { can, RULES } = require('../src/permissions');

function createTestUser(db, role, email) {
  const hash = bcrypt.hashSync('Passw0rd!', 4);
  const info = db
    .prepare(
      'INSERT INTO users (email, password_hash, full_name, role, kvkk_consent) VALUES (?, ?, ?, ?, 1)'
    )
    .run(email, hash, `${role} Tester`, role);
  const user = { id: Number(info.lastInsertRowid), role };
  return { user, token: signToken(user) };
}

function seedClaimScenario(db) {
  const studentOwner = createTestUser(db, 'STUDENT', 'owner@test.edu');
  const claimant = createTestUser(db, 'STUDENT', 'claimant@test.edu');
  const staff = createTestUser(db, 'STAFF', 'staff@test.edu');
  const moderator = createTestUser(db, 'MODERATOR', 'mod@test.edu');

  const categoryId = db.prepare('SELECT id FROM categories LIMIT 1').get().id;
  const itemInfo = db
    .prepare(
      `INSERT INTO items (type, title, description, category_id, location, handover_point, status, owner_id)
       VALUES ('FOUND', 'Silver Keys', 'Found near Engineering building', ?, 'Engineering B-Block', 'Security Desk', 'CLAIM_PENDING', ?)`
    )
    .run(categoryId, studentOwner.user.id);
  const itemId = Number(itemInfo.lastInsertRowid);

  const claimInfo = db
    .prepare(
      `INSERT INTO claims (item_id, claimant_id, message, proof, status)
       VALUES (?, ?, 'Blue keychain with 3 keys', 'Student ID attached', 'PENDING')`
    )
    .run(itemId, claimant.user.id);
  const claimId = Number(claimInfo.lastInsertRowid);

  return { studentOwner, claimant, staff, moderator, itemId, claimId };
}

describe('M5 Moderation, Decision, Handover, and Audit Log API', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
  });

  afterEach(() => {
    db.close();
  });

  test('can() enforces role matrix across all RULES keys', () => {
    const allActions = Object.keys(RULES);
    expect(allActions).toEqual(
      expect.arrayContaining([
        'decideClaim',
        'recordHandover',
        'viewAuditLog',
        'manageCategories',
        'manageUsers',
        'removeAnyItem',
        'viewItemClaims',
      ])
    );

    allActions.forEach((action) => {
      expect(can('STUDENT', action)).toBe(false);
      expect(can('MODERATOR', action)).toBe(true);
    });

    expect(can('STAFF', 'decideClaim')).toBe(true);
    expect(can('STAFF', 'recordHandover')).toBe(true);
    expect(can('STAFF', 'viewItemClaims')).toBe(true);
    expect(can('STAFF', 'viewAuditLog')).toBe(false);
    expect(can('STAFF', 'manageCategories')).toBe(false);
    expect(can('STAFF', 'manageUsers')).toBe(false);
    expect(can('STAFF', 'removeAnyItem')).toBe(false);
  });

  test('POST /claims/:claimId/decision returns 401 without token', async () => {
    const { claimId } = seedClaimScenario(db);
    const res = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .send({ decision: 'APPROVED' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  test('POST /claims/:claimId/decision returns 403 for STUDENT and leaves DB unchanged', async () => {
    const { claimant, claimId, itemId } = seedClaimScenario(db);
    const auditBefore = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;

    const res = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${claimant.token}`)
      .send({ decision: 'APPROVED' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');

    const claim = db.prepare('SELECT status FROM claims WHERE id = ?').get(claimId);
    const item = db.prepare('SELECT status FROM items WHERE id = ?').get(itemId);
    const auditAfter = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;

    expect(claim.status).toBe('PENDING');
    expect(item.status).toBe('CLAIM_PENDING');
    expect(auditAfter).toBe(auditBefore);
  });

  test('POST /claims/:claimId/decision returns 403 when listing owner attempts to decide', async () => {
    const { itemId, claimId } = seedClaimScenario(db);
    const staffOwner = createTestUser(db, 'STAFF', 'staff-owner@test.edu');
    db.prepare('UPDATE items SET owner_id = ? WHERE id = ?').run(staffOwner.user.id, itemId);

    const res = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staffOwner.token}`)
      .send({ decision: 'APPROVED' });

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  test('POST /claims/:claimId/decision approves claim (200), sets item CLAIMED, and increments audit_logs by 1', async () => {
    const { staff, claimId, itemId } = seedClaimScenario(db);
    const auditBefore = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;

    const res = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'APPROVED', note: 'Verified at security desk' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('APPROVED');
    expect(res.body.decisionNote).toBe('Verified at security desk');

    const item = db.prepare('SELECT status FROM items WHERE id = ?').get(itemId);
    const auditAfter = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;
    expect(item.status).toBe('CLAIMED');
    expect(auditAfter).toBe(auditBefore + 1);
  });

  test('POST /claims/:claimId/decision returns 400 when REJECTED without note, and 200 with note (reopens item)', async () => {
    const { staff, claimId, itemId } = seedClaimScenario(db);

    const badRes = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'REJECTED' });

    expect(badRes.status).toBe(400);
    expect(badRes.body.code).toBe('VALIDATION_ERROR');

    const okRes = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'REJECTED', note: 'Serial number did not match' });

    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe('REJECTED');

    const item = db.prepare('SELECT status FROM items WHERE id = ?').get(itemId);
    expect(item.status).toBe('OPEN');
  });

  test('POST /claims/:claimId/decision returns 409 on second decision and 404 on unknown claim', async () => {
    const { staff, claimId } = seedClaimScenario(db);

    await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'APPROVED' });

    const secondRes = await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'REJECTED', note: 'Duplicate decision' });

    expect(secondRes.status).toBe(409);
    expect(secondRes.body.code).toBe('CONFLICT');

    const missingRes = await request(app)
      .post('/api/v1/claims/999999/decision')
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'APPROVED' });

    expect(missingRes.status).toBe(404);
    expect(missingRes.body.code).toBe('NOT_FOUND');
  });

  test('POST /claims/:claimId/handover enforces 409 if not APPROVED, 400 without receiverName, 201 on valid handover, and 409 on duplicate', async () => {
    const { staff, claimId, itemId } = seedClaimScenario(db);

    const notApprovedRes = await request(app)
      .post(`/api/v1/claims/${claimId}/handover`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ receiverName: 'Ali Veli' });
    expect(notApprovedRes.status).toBe(409);

    await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'APPROVED' });

    const missingNameRes = await request(app)
      .post(`/api/v1/claims/${claimId}/handover`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({});
    expect(missingNameRes.status).toBe(400);

    const auditBefore = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;

    const okRes = await request(app)
      .post(`/api/v1/claims/${claimId}/handover`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ receiverName: 'Ali Veli' });

    expect(okRes.status).toBe(201);
    expect(okRes.body.claimId).toBe(claimId);
    expect(okRes.body.receiverName).toBe('Ali Veli');
    expect(okRes.body.handedOverAt).toBeTruthy();

    const item = db.prepare('SELECT status FROM items WHERE id = ?').get(itemId);
    const auditAfter = db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;
    expect(item.status).toBe('RETURNED');
    expect(auditAfter).toBe(auditBefore + 1);

    const dupRes = await request(app)
      .post(`/api/v1/claims/${claimId}/handover`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ receiverName: 'Ali Veli' });
    expect(dupRes.status).toBe(409);
  });

  test('GET /admin/audit-logs allows MODERATOR with filters, forbids STUDENT/STAFF (403), and returns 404 on DELETE', async () => {
    const { studentOwner, staff, moderator, claimId } = seedClaimScenario(db);

    await request(app)
      .post(`/api/v1/claims/${claimId}/decision`)
      .set('Authorization', `Bearer ${staff.token}`)
      .send({ decision: 'APPROVED' });

    const studentRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${studentOwner.token}`);
    expect(studentRes.status).toBe(403);

    const staffRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${staff.token}`);
    expect(staffRes.status).toBe(403);

    const modRes = await request(app)
      .get('/api/v1/admin/audit-logs?action=CLAIM_DECISION')
      .set('Authorization', `Bearer ${moderator.token}`);
    expect(modRes.status).toBe(200);
    expect(modRes.body.total).toBe(1);
    expect(modRes.body.items[0].action).toBe('CLAIM_DECISION');
    expect(modRes.body.items[0].beforeValue).toEqual({ status: 'PENDING' });
    expect(modRes.body.items[0].afterValue).toEqual({
      status: 'APPROVED',
      itemStatus: 'CLAIMED',
    });

    const deleteRes = await request(app)
      .delete('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${moderator.token}`);
    expect(deleteRes.status).toBe(404);
  });
});
