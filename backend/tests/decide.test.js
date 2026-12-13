const { createDb } = require('../src/db');
const { decideClaim } = require('../src/moderation/decide');

// Her test kendi bos veritabanini kurar: 1 personel, 1 bulan, 1 talep sahibi, 1 FOUND ilan, 1 talep
function setup() {
  const db = createDb();
  const insUser = db.prepare('INSERT INTO users (email, password_hash, full_name, role) VALUES (?,?,?,?)');
  const staffId = Number(insUser.run('staff@test.edu', 'x', 'Staff', 'STAFF').lastInsertRowid);
  const finderId = Number(insUser.run('finder@test.edu', 'x', 'Finder', 'STUDENT').lastInsertRowid);
  const claimantId = Number(insUser.run('claimant@test.edu', 'x', 'Claimant', 'STUDENT').lastInsertRowid);
  const itemId = Number(
    db
      .prepare(
        `INSERT INTO items (type, title, description, category_id, location, handover_point, owner_id, status)
         VALUES ('FOUND', 'Wallet', 'Black wallet', 1, 'Library', 'Security office', ?, 'CLAIM_PENDING')`
      )
      .run(finderId).lastInsertRowid
  );
  const claimId = Number(
    db
      .prepare('INSERT INTO claims (item_id, claimant_id, message) VALUES (?,?,?)')
      .run(itemId, claimantId, 'It is mine').lastInsertRowid
  );
  return { db, staff: { id: staffId, role: 'STAFF' }, itemId, claimId };
}

const itemStatus = (db, id) => db.prepare('SELECT status FROM items WHERE id = ?').get(id).status;
const auditCount = (db) => db.prepare('SELECT COUNT(*) AS c FROM audit_logs').get().c;
const statusOf = (fn) => {
  try {
    fn();
  } catch (e) {
    return e.status;
  }
  return null;
};

test('approving sets the claim to APPROVED, the item to CLAIMED and writes one audit record', () => {
  const { db, staff, itemId, claimId } = setup();
  const claim = decideClaim(db, { claimId, user: staff, decision: 'APPROVED' });
  expect(claim.status).toBe('APPROVED');
  expect(itemStatus(db, itemId)).toBe('CLAIMED');
  expect(auditCount(db)).toBe(1);
});

test('rejecting needs a note and puts the item back to OPEN', () => {
  const { db, staff, itemId, claimId } = setup();
  expect(statusOf(() => decideClaim(db, { claimId, user: staff, decision: 'REJECTED' }))).toBe(400);
  const claim = decideClaim(db, { claimId, user: staff, decision: 'REJECTED', note: 'Proof does not match' });
  expect(claim.status).toBe('REJECTED');
  expect(itemStatus(db, itemId)).toBe('OPEN');
});

test('an invalid decision returns 400 and a missing claim returns 404', () => {
  const { db, staff, claimId } = setup();
  expect(statusOf(() => decideClaim(db, { claimId, user: staff, decision: 'MAYBE' }))).toBe(400);
  expect(statusOf(() => decideClaim(db, { claimId: 9999, user: staff, decision: 'APPROVED' }))).toBe(404);
});

test('a note longer than 500 characters returns 400', () => {
  const { db, staff, claimId } = setup();
  const note = 'x'.repeat(501);
  expect(statusOf(() => decideClaim(db, { claimId, user: staff, decision: 'REJECTED', note }))).toBe(400);
});

test('deciding twice returns 409 and writes no second audit record', () => {
  const { db, staff, claimId } = setup();
  decideClaim(db, { claimId, user: staff, decision: 'APPROVED' });
  expect(statusOf(() => decideClaim(db, { claimId, user: staff, decision: 'APPROVED' }))).toBe(409);
  expect(auditCount(db)).toBe(1);
});
