const request = require('supertest');
const { makeUser } = require('./helpers');
const { setup, bearer, addItem, itemStatus } = require('./claim-helpers');

describe('POST /api/v1/items/:id/claims', () => {
  test('creates a PENDING claim, moves the item to CLAIM_PENDING and writes one audit record', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'This is my wallet.', proof: 'It contains my student card.' });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe('PENDING');
    expect(res.body.itemId).toBe(itemId);
    expect(res.body.claimantId).toBe(claimant.user.id);
    expect(res.body.proof).toBe('It contains my student card.');
    expect(itemStatus(db, itemId)).toBe('CLAIM_PENDING');
    const audit = db.prepare("SELECT COUNT(*) AS c FROM audit_logs WHERE action = 'ITEM_STATUS'").get().c;
    expect(audit).toBe(1);
  });

  test('proof is optional', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'Mine.' });
    expect(res.status).toBe(201);
    expect(res.body.proof).toBeUndefined();
  });

  test('empty message returns 400 and creates nothing', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: '   ' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
    expect(db.prepare('SELECT COUNT(*) AS c FROM claims').get().c).toBe(0);
    expect(itemStatus(db, itemId)).toBe('OPEN');
  });

  test('message longer than 500 characters returns 400', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'a'.repeat(501) });
    expect(res.status).toBe(400);
  });

  test('proof longer than 500 characters returns 400', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'Mine.', proof: 'b'.repeat(501) });
    expect(res.status).toBe(400);
  });

  test('unknown listing returns 404', async () => {
    const { db, app } = setup();
    const claimant = makeUser(db, 'STUDENT');
    const res = await request(app)
      .post('/api/v1/items/9999/claims')
      .set(bearer(claimant.token))
      .send({ message: 'Mine.' });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });

  test('claiming your own listing returns 403', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(owner.token))
      .send({ message: 'Mine.' });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });

  test('a second claim by the same user returns 409', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const url = `/api/v1/items/${itemId}/claims`;
    await request(app).post(url).set(bearer(claimant.token)).send({ message: 'First.' });
    const res = await request(app).post(url).set(bearer(claimant.token)).send({ message: 'Second.' });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CONFLICT');
    expect(db.prepare('SELECT COUNT(*) AS c FROM claims').get().c).toBe(1);
  });

  test('claiming a LOST listing returns 409', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id, { type: 'LOST' });
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'Mine.' });
    expect(res.status).toBe(409);
  });

  test('claiming a listing that is not OPEN returns 409', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id, { status: 'CLOSED' });
    const res = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'Mine.' });
    expect(res.status).toBe(409);
  });

  test('a second user cannot claim a listing that is already CLAIM_PENDING (409)', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const first = makeUser(db, 'STUDENT');
    const second = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const url = `/api/v1/items/${itemId}/claims`;
    await request(app).post(url).set(bearer(first.token)).send({ message: 'First.' });
    const res = await request(app).post(url).set(bearer(second.token)).send({ message: 'Me too.' });
    expect(res.status).toBe(409);
  });

  test('request without a token returns 401', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app).post(`/api/v1/items/${itemId}/claims`).send({ message: 'Mine.' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });
});
