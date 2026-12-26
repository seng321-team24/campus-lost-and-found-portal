const request = require('supertest');
const { makeUser } = require('./helpers');
const { setup, bearer, addItem, itemStatus, claim } = require('./claim-helpers');

// Integration tests: the claim module together with the decision and hand-over endpoints (M4 + M5).

const decide = (app, token, claimId, body) =>
  request(app).post(`/api/v1/claims/${claimId}/decision`).set(bearer(token)).send(body);

describe('claim life cycle across modules', () => {
  test('approve then hand over: claim APPROVED, item CLAIMED then RETURNED, audit records written', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    const created = await claim(app, itemId, claimant.token);

    const approved = await decide(app, staff.token, created.id, { decision: 'APPROVED', note: 'Verified.' });
    expect(approved.status).toBe(200);
    expect(itemStatus(db, itemId)).toBe('CLAIMED');

    const handover = await request(app)
      .post(`/api/v1/claims/${created.id}/handover`)
      .set(bearer(staff.token))
      .send({ receiverName: 'Claimant Name' });
    expect(handover.status).toBe(201);
    expect(itemStatus(db, itemId)).toBe('RETURNED');

    const mine = await request(app).get('/api/v1/users/me/claims').set(bearer(claimant.token));
    expect(mine.body[0].status).toBe('APPROVED');
    expect(mine.body[0].decisionNote).toBe('Verified.');

    const actions = db.prepare('SELECT action FROM audit_logs ORDER BY id').all().map((r) => r.action);
    expect(actions).toEqual(['ITEM_STATUS', 'CLAIM_DECISION', 'HANDOVER']);
  });

  test('reject: item is OPEN again, the claimant sees REJECTED with the note and cannot claim twice', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    const created = await claim(app, itemId, claimant.token);

    const rejected = await decide(app, staff.token, created.id, { decision: 'REJECTED', note: 'Details do not match.' });
    expect(rejected.status).toBe(200);
    expect(itemStatus(db, itemId)).toBe('OPEN');

    const mine = await request(app).get('/api/v1/users/me/claims').set(bearer(claimant.token));
    expect(mine.body[0].status).toBe('REJECTED');
    expect(mine.body[0].decisionNote).toBe('Details do not match.');

    const again = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(claimant.token))
      .send({ message: 'Trying again.' });
    expect(again.status).toBe(409);
  });

  test('after a rejection another student can claim the listing', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const first = makeUser(db, 'STUDENT');
    const second = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    const created = await claim(app, itemId, first.token);
    await decide(app, staff.token, created.id, { decision: 'REJECTED', note: 'Not the owner.' });

    const next = await claim(app, itemId, second.token, 'It is mine.');
    expect(next.status).toBe('PENDING');
    expect(itemStatus(db, itemId)).toBe('CLAIM_PENDING');
  });

  test('once a claim is approved nobody else can claim the listing (409)', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const first = makeUser(db, 'STUDENT');
    const second = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    const created = await claim(app, itemId, first.token);
    await decide(app, staff.token, created.id, { decision: 'APPROVED' });

    const late = await request(app)
      .post(`/api/v1/items/${itemId}/claims`)
      .set(bearer(second.token))
      .send({ message: 'Too late.' });
    expect(late.status).toBe(409);
  });

  test('the listing owner sees the new claim status in the incoming claims list', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    const created = await claim(app, itemId, claimant.token);
    await decide(app, staff.token, created.id, { decision: 'APPROVED' });

    const incoming = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(owner.token));
    expect(incoming.status).toBe(200);
    expect(incoming.body[0].status).toBe('APPROVED');
  });
});
