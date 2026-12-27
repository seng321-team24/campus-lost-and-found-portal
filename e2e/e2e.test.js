// End-to-end journey test for the Campus Lost and Found Portal.
// It talks to a RUNNING application over HTTP, so the same file works locally and in Docker:
//   BASE_URL=http://localhost:8080 node --test e2e/e2e.test.js
// Needs Node 18+ (built-in fetch and node:test). No npm install is required.
// The app must run with demo accounts (DEMO_SEED=1, the default): staff@campus.edu and moderator@campus.edu.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const BASE_URL = (process.env.BASE_URL || 'http://localhost:8080').trim().replace(/\/+$/, '');
const API = `${BASE_URL}/api/v1`;
const PASSWORD = process.env.E2E_PASSWORD || 'Passw0rd!';
const STAFF_EMAIL = process.env.E2E_STAFF_EMAIL || 'staff@campus.edu';
const MODERATOR_EMAIL = process.env.E2E_MODERATOR_EMAIL || 'moderator@campus.edu';
const RUN_ID = Date.now();

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // some responses have no body
  }
  return { status: res.status, data };
}

async function register(label) {
  const email = `e2e-${label}-${RUN_ID}@test.edu`;
  const res = await api('/auth/register', {
    method: 'POST',
    body: { fullName: `E2E ${label}`, email, password: PASSWORD, kvkkConsent: true },
  });
  assert.equal(res.status, 201, `register ${label}: ${JSON.stringify(res.data)}`);
  return { email, id: res.data.id };
}

async function login(email, password = PASSWORD) {
  const res = await api('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(res.status, 200, `login ${email}: ${JSON.stringify(res.data)} (are the demo accounts seeded? DEMO_SEED=1)`);
  assert.equal(res.data.tokenType, 'Bearer');
  return res.data.accessToken;
}

async function createFoundItem(token, title, categoryId) {
  const res = await api('/items', {
    method: 'POST',
    token,
    body: {
      type: 'FOUND',
      title,
      description: 'Found during the end-to-end test.',
      categoryId,
      location: 'Library entrance',
      handoverPoint: 'Security office',
    },
  });
  assert.equal(res.status, 201, `create item: ${JSON.stringify(res.data)}`);
  return res.data;
}

const itemStatus = async (id) => (await api(`/items/${id}`)).data.status;

describe('E2E core journey: register → listing → search → claim → decision → handover → audit', () => {
  const s = {}; // shared state between the ordered steps

  it('the application is healthy', async () => {
    const res = await api('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('a finder and a claimant register (with KVKK consent) and log in', async () => {
    s.owner = await register('owner');
    s.claimant = await register('claimant');
    s.ownerToken = await login(s.owner.email);
    s.claimantToken = await login(s.claimant.email);
    const me = await api('/users/me', { token: s.ownerToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.role, 'STUDENT');
    assert.equal(me.data.passwordHash, undefined);
    assert.equal(me.data.password_hash, undefined);
  });

  it('staff and moderator demo accounts can log in', async () => {
    s.staffToken = await login(STAFF_EMAIL);
    s.moderatorToken = await login(MODERATOR_EMAIL);
  });

  it('the finder creates a FOUND listing that starts as OPEN', async () => {
    const categories = await api('/categories');
    assert.equal(categories.status, 200);
    assert.ok(categories.data.length > 0, 'at least one category is expected');
    s.categoryId = categories.data[0].id;
    s.keyword = `e2ewallet${RUN_ID}`;
    s.item = await createFoundItem(s.ownerToken, `Black ${s.keyword}`, s.categoryId);
    assert.equal(s.item.status, 'OPEN');
    assert.equal(s.item.type, 'FOUND');
  });

  it('anyone can find the listing by keyword and no personal data is exposed', async () => {
    const res = await api(`/items?q=${s.keyword}`);
    assert.equal(res.status, 200);
    assert.ok(res.data.items.some((i) => i.id === s.item.id), 'listing must appear in the search result');
    const text = JSON.stringify(res.data);
    assert.ok(!text.includes(s.owner.email), 'owner e-mail must not be exposed');
  });

  it('the claimant submits a claim: it is PENDING and the listing becomes CLAIM_PENDING', async () => {
    const res = await api(`/items/${s.item.id}/claims`, {
      method: 'POST',
      token: s.claimantToken,
      body: { message: 'This wallet is mine.', proof: 'It contains my student card.' },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.equal(res.data.status, 'PENDING');
    s.claim = res.data;
    assert.equal(await itemStatus(s.item.id), 'CLAIM_PENDING');
  });

  it('the claimant sees the claim in "my claims"', async () => {
    const res = await api('/users/me/claims', { token: s.claimantToken });
    assert.equal(res.status, 200);
    const mine = res.data.find((c) => c.id === s.claim.id);
    assert.ok(mine, 'claim must be listed');
    assert.equal(mine.status, 'PENDING');
  });

  it('the listing owner sees the incoming claim with its message', async () => {
    const res = await api(`/items/${s.item.id}/claims`, { token: s.ownerToken });
    assert.equal(res.status, 200);
    const incoming = res.data.find((c) => c.id === s.claim.id);
    assert.ok(incoming, 'incoming claim must be listed');
    assert.equal(incoming.message, 'This wallet is mine.');
  });

  it('staff approves the claim: claim APPROVED and listing CLAIMED', async () => {
    const res = await api(`/claims/${s.claim.id}/decision`, {
      method: 'POST',
      token: s.staffToken,
      body: { decision: 'APPROVED', note: 'Verified at the security desk.' },
    });
    assert.equal(res.status, 200, JSON.stringify(res.data));
    assert.equal(res.data.status, 'APPROVED');
    assert.equal(await itemStatus(s.item.id), 'CLAIMED');
  });

  it('staff records the hand-over: listing RETURNED', async () => {
    const res = await api(`/claims/${s.claim.id}/handover`, {
      method: 'POST',
      token: s.staffToken,
      body: { receiverName: 'E2E claimant' },
    });
    assert.equal(res.status, 201, JSON.stringify(res.data));
    assert.equal(await itemStatus(s.item.id), 'RETURNED');
  });

  it('the moderator finds the decision and hand-over in the audit log', async () => {
    for (const action of ['CLAIM_DECISION', 'HANDOVER']) {
      const res = await api(`/admin/audit-logs?action=${action}&pageSize=100`, { token: s.moderatorToken });
      assert.equal(res.status, 200);
      assert.ok(
        res.data.items.some((e) => e.action === action && e.targetId === s.claim.id),
        `audit log must contain ${action} for claim ${s.claim.id}`
      );
    }
  });
});

describe('E2E error paths', () => {
  const s = {};

  it('setup: two users and a second FOUND listing', async () => {
    s.owner = await register('owner2');
    s.other = await register('other');
    s.ownerToken = await login(s.owner.email);
    s.otherToken = await login(s.other.email);
    s.staffToken = await login(STAFF_EMAIL);
    const categories = await api('/categories');
    s.item = await createFoundItem(s.ownerToken, `Blue keys e2e${RUN_ID}`, categories.data[0].id);
  });

  it('claiming your own listing returns 403', async () => {
    const res = await api(`/items/${s.item.id}/claims`, {
      method: 'POST',
      token: s.ownerToken,
      body: { message: 'Mine.' },
    });
    assert.equal(res.status, 403);
    assert.equal(res.data.code, 'FORBIDDEN');
  });

  it('a second claim by the same user returns 409', async () => {
    const first = await api(`/items/${s.item.id}/claims`, {
      method: 'POST',
      token: s.otherToken,
      body: { message: 'First claim.' },
    });
    assert.equal(first.status, 201);
    s.claimId = first.data.id;
    const second = await api(`/items/${s.item.id}/claims`, {
      method: 'POST',
      token: s.otherToken,
      body: { message: 'Second claim.' },
    });
    assert.equal(second.status, 409);
    assert.equal(second.data.code, 'CONFLICT');
  });

  it('a student cannot decide a claim (403) and a request without token gets 401', async () => {
    const asStudent = await api(`/claims/${s.claimId}/decision`, {
      method: 'POST',
      token: s.otherToken,
      body: { decision: 'APPROVED' },
    });
    assert.equal(asStudent.status, 403);
    const noToken = await api(`/claims/${s.claimId}/decision`, {
      method: 'POST',
      body: { decision: 'APPROVED' },
    });
    assert.equal(noToken.status, 401);
  });

  it('rejecting a claim without a note returns 400 and keeps the claim PENDING', async () => {
    const res = await api(`/claims/${s.claimId}/decision`, {
      method: 'POST',
      token: s.staffToken,
      body: { decision: 'REJECTED' },
    });
    assert.equal(res.status, 400);
    const mine = await api('/users/me/claims', { token: s.otherToken });
    assert.equal(mine.data.find((c) => c.id === s.claimId).status, 'PENDING');
  });

  it('a student cannot read the audit log (403)', async () => {
    const res = await api('/admin/audit-logs', { token: s.otherToken });
    assert.equal(res.status, 403);
  });
});
