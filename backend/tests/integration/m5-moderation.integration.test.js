const request = require('supertest');
const { createApp } = require('../../src/app');
const { createDb } = require('../../src/db');
const { seedDemo, DEMO_PASSWORD } = require('../../src/seed');

describe('M5 Moderation, Handover & Audit Integration Tests', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    seedDemo(db);
    app = createApp(db);
  });

  afterEach(() => {
    if (db) db.close();
  });

  async function loginAs(email, password = DEMO_PASSWORD) {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email, password });
    expect(res.status).toBe(200);
    return res.body.accessToken;
  }

  async function setupFoundItemWithPendingClaim() {
    const ownerToken = await loginAs('ayse@campus.edu');
    const claimantToken = await loginAs('mehmet@campus.edu');

    const catRes = await request(app).get('/api/v1/categories');
    expect(catRes.status).toBe(200);
    const categories = Array.isArray(catRes.body) ? catRes.body : catRes.body.items;
    const categoryId = categories[0].id;

    const itemRes = await request(app)
      .post('/api/v1/items')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        type: 'FOUND',
        title: 'Integration Test Wallet',
        description: 'Black leather wallet found near library.',
        categoryId,
        location: 'Library',
        handoverPoint: 'Security Desk',
      });
    expect(itemRes.status).toBe(201);
    expect(itemRes.body.status).toBe('OPEN');

    const claimRes = await request(app)
      .post(`/api/v1/items/${itemRes.body.id}/claims`)
      .set('Authorization', `Bearer ${claimantToken}`)
      .send({
        message: 'This is my wallet.',
        proof: 'Has a blue sticker inside.',
      });
    expect(claimRes.status).toBe(201);
    expect(claimRes.body.status).toBe('PENDING');

    return { item: itemRes.body, claim: claimRes.body };
  }

  test('completes full approval -> handover -> audit flow across modules', async () => {
    const { item, claim } = await setupFoundItemWithPendingClaim();
    const staffToken = await loginAs('staff@campus.edu');
    const moderatorToken = await loginAs('moderator@campus.edu');

    const decideRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'APPROVED', note: 'Ownership verified at desk.' });
    expect(decideRes.status).toBe(200);
    expect(decideRes.body.status).toBe('APPROVED');

    const itemAfterApprove = await request(app).get(`/api/v1/items/${item.id}`);
    expect(itemAfterApprove.status).toBe(200);
    expect(itemAfterApprove.body.status).toBe('CLAIMED');

    const handoverRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ receiverName: 'Mehmet Demo' });
    expect(handoverRes.status).toBe(201);
    expect(handoverRes.body.receiverName).toBe('Mehmet Demo');

    const itemAfterHandover = await request(app).get(`/api/v1/items/${item.id}`);
    expect(itemAfterHandover.status).toBe(200);
    expect(itemAfterHandover.body.status).toBe('RETURNED');

    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs?page=1&pageSize=20')
      .set('Authorization', `Bearer ${moderatorToken}`);
    expect(auditRes.status).toBe(200);
    expect(Array.isArray(auditRes.body.items)).toBe(true);
    expect(auditRes.body.total).toBeGreaterThanOrEqual(2);

    const actions = auditRes.body.items.map((entry) => entry.action);
    expect(actions).toContain('CLAIM_DECISION');
    expect(actions).toContain('HANDOVER');
  });

  test('rejects claim with note, reopens item, and blocks duplicate decision or handover', async () => {
    const { item, claim } = await setupFoundItemWithPendingClaim();
    const staffToken = await loginAs('staff@campus.edu');

    const noNoteRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'REJECTED' });
    expect(noNoteRes.status).toBe(400);

    const rejectRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'REJECTED', note: 'Proof does not match item details.' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.status).toBe('REJECTED');

    const itemAfterReject = await request(app).get(`/api/v1/items/${item.id}`);
    expect(itemAfterReject.status).toBe(200);
    expect(itemAfterReject.body.status).toBe('OPEN');

    const secondDecisionRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'APPROVED' });
    expect(secondDecisionRes.status).toBe(409);

    const handoverRejectedRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ receiverName: 'Mehmet Demo' });
    expect(handoverRejectedRes.status).toBe(409);
  });

  test('enforces authentication and role-based permissions across M5 endpoints', async () => {
    const { claim } = await setupFoundItemWithPendingClaim();
    const studentToken = await loginAs('ayse@campus.edu');
    const staffToken = await loginAs('staff@campus.edu');

    const unauthDecision = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .send({ decision: 'APPROVED' });
    expect(unauthDecision.status).toBe(401);

    const studentDecision = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ decision: 'APPROVED' });
    expect(studentDecision.status).toBe(403);

    const studentHandover = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ receiverName: 'Ayse Demo' });
    expect(studentHandover.status).toBe(403);

    const studentAudit = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(studentAudit.status).toBe(403);

    const staffAudit = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(staffAudit.status).toBe(403);
  });

  test('validates handover input, prevents double handover, and keeps audit logs immutable', async () => {
    const { claim } = await setupFoundItemWithPendingClaim();
    const staffToken = await loginAs('staff@campus.edu');
    const moderatorToken = await loginAs('moderator@campus.edu');

    const approveRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/decision`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ decision: 'APPROVED', note: 'Verified.' });
    expect(approveRes.status).toBe(200);

    const missingReceiverRes = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({});
    expect(missingReceiverRes.status).toBe(400);

    const firstHandover = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ receiverName: 'Mehmet Demo' });
    expect(firstHandover.status).toBe(201);

    const duplicateHandover = await request(app)
      .post(`/api/v1/claims/${claim.id}/handover`)
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ receiverName: 'Mehmet Demo' });
    expect(duplicateHandover.status).toBe(409);

    const deleteAudit = await request(app)
      .delete('/api/v1/admin/audit-logs/1')
      .set('Authorization', `Bearer ${moderatorToken}`);
    expect(deleteAudit.status).toBe(404);

    const putAudit = await request(app)
      .put('/api/v1/admin/audit-logs/1')
      .set('Authorization', `Bearer ${moderatorToken}`)
      .send({ action: 'TAMPERED' });
    expect(putAudit.status).toBe(404);
  });
});
