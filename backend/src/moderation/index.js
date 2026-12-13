const express = require('express');
const { E } = require('../errors');
const { toClaim } = require('../mappers');
const { writeAudit } = require('../audit');
const { requirePermission } = require('../permissions');
const { authenticate } = require('../auth/middleware');
const { decideClaim } = require('./decide');

function toIsoUtc(value) {
  if (!value) return null;
  const text = String(value);
  return text.endsWith('Z') ? text : `${text.replace(' ', 'T')}Z`;
}

function parseJsonSafe(raw) {
  if (raw === null || raw === undefined) return null;
  try {
    return JSON.parse(raw);
  } catch (err) {
    return raw;
  }
}

function safeQueueMail(db, payload) {
  try {
    const mailModule = require('../mail');
    if (mailModule && typeof mailModule.queueMail === 'function') {
      mailModule.queueMail(db, payload);
    }
  } catch (err) {
    // Mail delivery failures must never fail the primary HTTP transaction (FR-M3-08)
  }
}

module.exports = function moderationRouter(db) {
  const router = express.Router();

  // POST /api/v1/claims/:claimId/decision (US-20, US-21, US-23)
  router.post(
    '/claims/:claimId/decision',
    authenticate,
    requirePermission('decideClaim'),
    (req, res, next) => {
      try {
        const claimId = Number(req.params.claimId);
        if (!Number.isInteger(claimId) || claimId <= 0) {
          throw E.badRequest('Invalid claimId');
        }

        const existingClaim = db
          .prepare('SELECT id, item_id, claimant_id FROM claims WHERE id = ?')
          .get(claimId);
        if (!existingClaim) {
          throw E.notFound('Claim not found');
        }

        const item = db
          .prepare('SELECT id, title, owner_id FROM items WHERE id = ?')
          .get(existingClaim.item_id);
        if (item && item.owner_id === req.user.id) {
          throw E.forbidden('Listing owner cannot decide on their own claim');
        }

        const { decision, note } = req.body || {};
        const updatedClaim = decideClaim(db, {
          claimId,
          user: req.user,
          decision,
          note,
        });

        // Notify claimant without exposing third-party personal details (NFR-M3-02)
        if (updatedClaim.claimant_id !== req.user.id) {
          const claimant = db
            .prepare('SELECT id, email FROM users WHERE id = ?')
            .get(updatedClaim.claimant_id);
          if (claimant && claimant.email) {
            const itemTitle = item ? item.title : `Item #${updatedClaim.item_id}`;
            const outcome = updatedClaim.status === 'APPROVED' ? 'approved' : 'rejected';
            const noteLine = updatedClaim.decision_note
              ? `\nDecision note: ${updatedClaim.decision_note}`
              : '';
            safeQueueMail(db, {
              to: claimant.email,
              subject: `Ownership claim #${updatedClaim.id} ${outcome}`,
              body: `Your ownership claim for "${itemTitle}" has been ${outcome}.${noteLine}`,
            });
          }
        }

        return res.status(200).json(toClaim(updatedClaim));
      } catch (err) {
        return next(err);
      }
    }
  );

  // POST /api/v1/claims/:claimId/handover (US-22, US-23)
  router.post(
    '/claims/:claimId/handover',
    authenticate,
    requirePermission('recordHandover'),
    (req, res, next) => {
      try {
        const claimId = Number(req.params.claimId);
        if (!Number.isInteger(claimId) || claimId <= 0) {
          throw E.badRequest('Invalid claimId');
        }

        const { receiverName } = req.body || {};
        if (typeof receiverName !== 'string' || !receiverName.trim()) {
          throw E.badRequest('receiverName is required');
        }
        const cleanReceiver = receiverName.trim();
        if (cleanReceiver.length > 120) {
          throw E.badRequest('receiverName must be at most 120 characters');
        }

        let itemRecord = null;

        const handoverRow = db.transaction(() => {
          const claim = db.prepare('SELECT * FROM claims WHERE id = ?').get(claimId);
          if (!claim) {
            throw E.notFound('Claim not found');
          }
          if (claim.status !== 'APPROVED') {
            throw E.conflict('Claim must be APPROVED before recording handover');
          }

          const existingHandover = db
            .prepare('SELECT id FROM handovers WHERE claim_id = ?')
            .get(claimId);
          if (existingHandover) {
            throw E.conflict('Handover has already been recorded for this claim');
          }

          const item = db.prepare('SELECT * FROM items WHERE id = ?').get(claim.item_id);
          if (!item) {
            throw E.notFound('Item not found');
          }
          itemRecord = item;

          const info = db
            .prepare(
              'INSERT INTO handovers (claim_id, recorded_by, receiver_name) VALUES (?, ?, ?)'
            )
            .run(claimId, req.user.id, cleanReceiver);

          db.prepare("UPDATE items SET status = 'RETURNED' WHERE id = ?").run(claim.item_id);

          writeAudit(db, {
            actorId: req.user.id,
            action: 'HANDOVER',
            targetType: 'CLAIM',
            targetId: claimId,
            before: { status: claim.status, itemStatus: item.status },
            after: { status: 'RETURNED', receiverName: cleanReceiver },
          });

          return db
            .prepare('SELECT * FROM handovers WHERE id = ?')
            .get(Number(info.lastInsertRowid));
        })();

        // Notify listing owner if a staff member or moderator recorded the handover
        if (itemRecord && itemRecord.owner_id !== req.user.id) {
          const owner = db
            .prepare('SELECT id, email FROM users WHERE id = ?')
            .get(itemRecord.owner_id);
          if (owner && owner.email) {
            safeQueueMail(db, {
              to: owner.email,
              subject: `Item handover completed: ${itemRecord.title}`,
              body: `Your listing "${itemRecord.title}" has been marked as RETURNED after verified handover.`,
            });
          }
        }

        return res.status(201).json({
          id: handoverRow.id,
          claimId: handoverRow.claim_id,
          receiverName: handoverRow.receiver_name,
          handedOverAt: toIsoUtc(handoverRow.handed_over_at),
        });
      } catch (err) {
        return next(err);
      }
    }
  );

  // GET /api/v1/admin/audit-logs (US-27)
  router.get(
    '/admin/audit-logs',
    authenticate,
    requirePermission('viewAuditLog'),
    (req, res, next) => {
      try {
        const { actorId, action, from, to } = req.query;

        const page = req.query.page !== undefined ? Number(req.query.page) : 1;
        const pageSize = req.query.pageSize !== undefined ? Number(req.query.pageSize) : 20;

        if (!Number.isInteger(page) || page < 1) {
          throw E.badRequest('page must be a positive integer');
        }
        if (!Number.isInteger(pageSize) || pageSize < 1 || pageSize > 100) {
          throw E.badRequest('pageSize must be an integer between 1 and 100');
        }
        if (from && to && String(from) > String(to)) {
          throw E.badRequest('from date cannot be later than to date');
        }

        const conditions = [];
        const params = [];

        if (actorId !== undefined && actorId !== '') {
          const parsedActorId = Number(actorId);
          if (!Number.isInteger(parsedActorId) || parsedActorId <= 0) {
            throw E.badRequest('actorId must be a positive integer');
          }
          conditions.push('actor_id = ?');
          params.push(parsedActorId);
        }

        if (action !== undefined && action !== '') {
          conditions.push('action = ?');
          params.push(String(action));
        }

        if (from !== undefined && from !== '') {
          conditions.push('date(created_at) >= date(?)');
          params.push(String(from));
        }

        if (to !== undefined && to !== '') {
          conditions.push('date(created_at) <= date(?)');
          params.push(String(to));
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const total = db
          .prepare(`SELECT COUNT(*) AS c FROM audit_logs ${whereClause}`)
          .get(...params).c;

        const offset = (page - 1) * pageSize;
        const rows = db
          .prepare(
            `SELECT id, actor_id, action, target_type, target_id, before_value, after_value, created_at
             FROM audit_logs
             ${whereClause}
             ORDER BY id DESC
             LIMIT ? OFFSET ?`
          )
          .all(...params, pageSize, offset);

        const items = rows.map((r) => ({
          id: r.id,
          actorId: r.actor_id,
          action: r.action,
          targetType: r.target_type,
          targetId: r.target_id,
          beforeValue: parseJsonSafe(r.before_value),
          afterValue: parseJsonSafe(r.after_value),
          createdAt: toIsoUtc(r.created_at),
        }));

        return res.status(200).json({
          items,
          page,
          pageSize,
          total,
        });
      } catch (err) {
        return next(err);
      }
    }
  );

  return router;
};
