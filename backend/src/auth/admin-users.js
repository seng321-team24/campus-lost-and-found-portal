const express = require('express');
const { E } = require('../errors');
const { toUser } = require('../mappers');
const { writeAudit } = require('../audit');
const { authenticate } = require('./middleware');
const { requirePermission } = require('../permissions');

const VALID_ROLES = ['STUDENT', 'STAFF', 'MODERATOR'];

module.exports = (db) => {
  const router = express.Router();

  // GET /admin/users (MODERATOR)
  router.get('/admin/users', authenticate, requirePermission('manageUsers'), (req, res, next) => {
    try {
      const rows = db.prepare('SELECT * FROM users ORDER BY id DESC').all();
      return res.status(200).json(rows.map(toUser));
    } catch (err) {
      return next(err);
    }
  });

  // PATCH /admin/users/:userId (MODERATOR)
  router.patch('/admin/users/:userId', authenticate, requirePermission('manageUsers'), (req, res, next) => {
    try {
      const targetId = Number(req.params.userId);
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
      if (!user) {
        throw E.notFound('User not found');
      }

      const { role, suspended } = req.body || {};
      if (role === undefined && suspended === undefined) {
        throw E.badRequest('role or suspended must be provided');
      }

      if (role !== undefined) {
        if (!VALID_ROLES.includes(role)) {
          throw E.badRequest('Invalid role');
        }
        if (targetId === req.user.id && role !== 'MODERATOR') {
          throw E.badRequest('Cannot demote your own role');
        }
      }

      if (suspended !== undefined && typeof suspended !== 'boolean') {
        throw E.badRequest('suspended must be a boolean');
      }

      if (suspended === true && targetId === req.user.id) {
        throw E.badRequest('Cannot suspend your own account');
      }

      const newRole = role !== undefined ? role : user.role;
      const newSuspended = suspended !== undefined ? (suspended ? 1 : 0) : user.suspended;

      db.transaction(() => {
        db.prepare('UPDATE users SET role = ?, suspended = ? WHERE id = ?').run(
          newRole,
          newSuspended,
          targetId
        );

        if (role !== undefined && role !== user.role) {
          writeAudit(db, {
            actorId: req.user.id,
            action: 'ROLE_CHANGE',
            targetType: 'USER',
            targetId,
            before: { role: user.role },
            after: { role: newRole },
          });
        }

        if (suspended !== undefined && newSuspended !== user.suspended) {
          writeAudit(db, {
            actorId: req.user.id,
            action: 'USER_SUSPEND',
            targetType: 'USER',
            targetId,
            before: { suspended: Boolean(user.suspended) },
            after: { suspended: Boolean(newSuspended) },
          });
        }
      })();

      const updatedUser = db.prepare('SELECT * FROM users WHERE id = ?').get(targetId);
      return res.status(200).json(toUser(updatedUser));
    } catch (err) {
      return next(err);
    }
  });

  return router;
};
