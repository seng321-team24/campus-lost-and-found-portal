const { E } = require('../errors');
const { writeAudit } = require('../audit');

// POST /claims/{claimId}/decision icin cekirdek is mantigi (route dosyasi bunu cagirir).
// Her sey TEK transaction: talep + ilan + audit birlikte olur ya da hic olmaz.
function decideClaim(db, { claimId, user, decision, note }) {
  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw E.badRequest('decision must be APPROVED or REJECTED');
  }
  if (note && note.length > 500) throw E.badRequest('note must be at most 500 characters');
  if (decision === 'REJECTED' && !(note && note.trim())) {
    throw E.badRequest('note is required when rejecting a claim');
  }

  return db.transaction(() => {
    const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(claimId);
    if (!claim) throw E.notFound('Claim not found');
    if (claim.status !== 'PENDING') throw E.conflict('Claim has already been decided');

    const itemStatus = decision === 'APPROVED' ? 'CLAIMED' : 'OPEN';
    db.prepare(
      'UPDATE claims SET status = ?, decision_note = ?, decided_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(decision, note || null, claimId);
    db.prepare('UPDATE items SET status = ? WHERE id = ?').run(itemStatus, claim.item_id);

    writeAudit(db, {
      actorId: user.id,
      action: 'CLAIM_DECISION',
      targetType: 'CLAIM',
      targetId: claimId,
      before: { status: 'PENDING' },
      after: { status: decision, itemStatus },
    });
    return db.prepare('SELECT * FROM claims WHERE id = ?').get(claimId);
  })();
  // Mail: islem basarili olduktan SONRA queueMail cagir (try/catch icinde), hata islemi bozmasin.
}

module.exports = { decideClaim };
