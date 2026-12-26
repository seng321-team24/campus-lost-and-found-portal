const request = require('supertest');
const { makeUser } = require('./helpers');
const { setup, bearer, addItem, claim } = require('./claim-helpers');

describe('GET /api/v1/users/me/claims', () => {
  test('returns only my own claims with their status', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const me = makeUser(db, 'STUDENT');
    const other = makeUser(db, 'STUDENT');
    const item1 = addItem(db, owner.user.id, { title: 'Wallet' });
    const item2 = addItem(db, owner.user.id, { title: 'Keys' });
    await claim(app, item1, me.token);
    await claim(app, item2, other.token);
    const res = await request(app).get('/api/v1/users/me/claims').set(bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].itemId).toBe(item1);
    expect(res.body[0].status).toBe('PENDING');
    expect(res.body[0].claimantId).toBe(me.user.id);
  });

  test('returns an empty list when I have no claims', async () => {
    const { db, app } = setup();
    const me = makeUser(db, 'STUDENT');
    const res = await request(app).get('/api/v1/users/me/claims').set(bearer(me.token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  test('without a token returns 401', async () => {
    const { app } = setup();
    const res = await request(app).get('/api/v1/users/me/claims');
    expect(res.status).toBe(401);
  });
});

describe('GET /api/v1/items/:id/claims', () => {
  test('the listing owner sees the claims including message and proof', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    await claim(app, itemId, claimant.token, 'It is my wallet.');
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(owner.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].message).toBe('It is my wallet.');
  });

  test('STAFF can see the claims', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const staff = makeUser(db, 'STAFF');
    const itemId = addItem(db, owner.user.id);
    await claim(app, itemId, claimant.token);
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(staff.token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  test('MODERATOR can see the claims', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const moderator = makeUser(db, 'MODERATOR');
    const itemId = addItem(db, owner.user.id);
    await claim(app, itemId, claimant.token);
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(moderator.token));
    expect(res.status).toBe(200);
  });

  test('an unrelated student gets 403 and no claim data', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const stranger = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    await claim(app, itemId, claimant.token, 'Secret detail.');
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(stranger.token));
    expect(res.status).toBe(403);
    expect(JSON.stringify(res.body)).not.toContain('Secret detail.');
  });

  test('the claimant of another claim cannot see the list (403)', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const claimant = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    await claim(app, itemId, claimant.token);
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`).set(bearer(claimant.token));
    expect(res.status).toBe(403);
  });

  test('unknown listing returns 404', async () => {
    const { db, app } = setup();
    const staff = makeUser(db, 'STAFF');
    const res = await request(app).get('/api/v1/items/9999/claims').set(bearer(staff.token));
    expect(res.status).toBe(404);
  });

  test('without a token returns 401', async () => {
    const { db, app } = setup();
    const owner = makeUser(db, 'STUDENT');
    const itemId = addItem(db, owner.user.id);
    const res = await request(app).get(`/api/v1/items/${itemId}/claims`);
    expect(res.status).toBe(401);
  });
});
