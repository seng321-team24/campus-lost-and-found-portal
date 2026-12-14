const { E } = require('../errors');
const { writeAudit } = require('../audit');
const { can } = require('../permissions');

const MAX_LEN = 500;

// Item ids come from the URL; anything that is not a positive integer cannot exist.
function parseId(raw) {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw E.notFound('Item not found');
  return n;
}

// Body rules follow api/openapi.yaml ClaimCreate: message (required, <= 500), proof (optional, <= 500).
function validateBody(body) {
  const b = body || {};
  const message = typeof b.message === 'string' ? b.message.trim() : '';
  if (!message) throw E.badRequest('message is required');
  if (message.length > MAX_LEN) throw E.badRequest('message must be at most 500 characters');
  let proof = null;
  if (b.proof !== undefined && b.proof !== null) {
    if (typeof b.proof !== 'string') throw E.badRequest('proof must be a string');
    proof = b.proof.trim();
    if (proof.length > MAX_LEN) throw E.badRequest('proof must be at most 500 characters');
    if (proof === '') proof = null;
  }
  return { message, proof };
}

// US-11/12/13/14. Everything happens in ONE transaction: claim + item status + audit.
function createClaim(db, { itemId, user, body }) {
  const { message, proof } = validateBody(body);
  const id = parseId(itemId);
  return db.transaction(() => {
    const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
    if (!item) throw E.notFound('Item not found');
    if (item.owner_id === user.id) throw E.forbidden('You cannot claim your own listing');
    const existing = db
      .prepare('SELECT id FROM claims WHERE item_id = ? AND claimant_id = ?')
      .get(id, user.id);
    if (existing) throw E.conflict('You have already claimed this listing');
    if (item.type !== 'FOUND') throw E.conflict('Only found items can be claimed');
    if (item.status !== 'OPEN') throw E.conflict('This listing is not open for claims');
    let info;
    try {
      info = db
        .prepare('INSERT INTO claims (item_id, claimant_id, message, proof) VALUES (?,?,?,?)')
        .run(id, user.id, message, proof);
    } catch (e) {
      if (/UNIQUE/i.test(String(e.message))) throw E.conflict('You have already claimed this listing');
      throw e;
    }
    db.prepare("UPDATE items SET status = 'CLAIM_PENDING' WHERE id = ?").run(id);
    writeAudit(db, {
      actorId: user.id,
      action: 'ITEM_STATUS',
      targetType: 'ITEM',
      targetId: id,
      before: { status: 'OPEN' },
      after: { status: 'CLAIM_PENDING' },
    });
    const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(Number(info.lastInsertRowid));
    return { claim, item };
  })();
}

// Mail is sent AFTER the claim is saved and must never break the claim (FR-M3-08).
// The mail module (K1) is loaded lazily so this file also works before that module is merged.
// The message contains no personal data of the claimant (NFR-M3-02).
function notifyOwner(db, item) {
  try {
    const { queueMail } = require('../mail');
    const owner = db.prepare('SELECT email FROM users WHERE id = ?').get(item.owner_id);
    if (!owner) return;
    queueMail(db, {
      to: owner.email,
      subject: 'New claim on your listing',
      body: `A claim was submitted for your listing "${item.title}". Staff will review it.`,
    });
  } catch (e) {
    // ignore: notification problems must not affect the claim
  }
}

// US-15/16: the logged-in user's own claims, newest first.
function listMyClaims(db, user) {
  return db
    .prepare('SELECT * FROM claims WHERE claimant_id = ? ORDER BY created_at DESC, id DESC')
    .all(user.id);
}

// US-17/18: only the listing owner, STAFF or MODERATOR may see the claims (message and proof are private).
function listItemClaims(db, { itemId, user }) {
  const id = parseId(itemId);
  const item = db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  if (!item) throw E.notFound('Item not found');
  if (item.owner_id !== user.id && !can(user.role, 'viewItemClaims')) throw E.forbidden();
  return db
    .prepare('SELECT * FROM claims WHERE item_id = ? ORDER BY created_at DESC, id DESC')
    .all(id);
}

module.exports = { createClaim, notifyOwner, listMyClaims, listItemClaims };
