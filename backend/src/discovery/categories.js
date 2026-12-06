const express = require('express');
const { E } = require('../errors');
const { toCategory } = require('../mappers');
const { writeAudit } = require('../audit');
const { authenticate } = require('../auth/middleware');
const { requirePermission } = require('../permissions');

// M3 Category management (K3, US-25). Only roles allowed by RULES.manageCategories
// (MODERATOR) can create, rename or deactivate categories. Every change writes
// exactly one audit record (CATEGORY_CHANGE).

const MAX_NAME_LENGTH = 50;

function cleanName(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw E.badRequest('Invalid category', [{ field: 'name', message: 'name is required' }]);
  }
  const name = value.trim();
  if (name.length > MAX_NAME_LENGTH) {
    throw E.badRequest('Invalid category', [
      { field: 'name', message: `name must be at most ${MAX_NAME_LENGTH} characters` },
    ]);
  }
  return name;
}

const snapshot = (row) => ({ id: row.id, name: row.name, active: !!row.active });

module.exports = (db) => {
  const router = express.Router();
  const guard = requirePermission('manageCategories');

  const findById = (id) => db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  const findByName = (name) =>
    db.prepare('SELECT * FROM categories WHERE lower(name) = lower(?)').get(name);

  router.post('/categories', authenticate, guard, (req, res, next) => {
    try {
      const name = cleanName((req.body || {}).name);
      if (findByName(name)) throw E.conflict('Category already exists');
      const info = db.prepare('INSERT INTO categories (name, active) VALUES (?, 1)').run(name);
      const row = findById(Number(info.lastInsertRowid));
      writeAudit(db, {
        actorId: req.user.id,
        action: 'CATEGORY_CHANGE',
        targetType: 'CATEGORY',
        targetId: row.id,
        before: null,
        after: snapshot(row),
      });
      res.status(201).json(toCategory(row));
    } catch (err) {
      next(err);
    }
  });

  router.patch('/categories/:categoryId', authenticate, guard, (req, res, next) => {
    try {
      const id = /^\d+$/.test(req.params.categoryId) ? Number(req.params.categoryId) : null;
      const before = id === null ? null : findById(id);
      if (!before) throw E.notFound('Category not found');

      const body = req.body || {};
      const hasName = body.name !== undefined;
      const hasActive = body.active !== undefined;
      if (!hasName && !hasActive) {
        throw E.badRequest('Invalid category', [{ field: 'name', message: 'name or active is required' }]);
      }
      if (hasActive && typeof body.active !== 'boolean') {
        throw E.badRequest('Invalid category', [{ field: 'active', message: 'active must be true or false' }]);
      }

      const name = hasName ? cleanName(body.name) : before.name;
      const active = hasActive ? (body.active ? 1 : 0) : before.active;
      const other = findByName(name);
      if (other && other.id !== before.id) throw E.conflict('Category already exists');

      if (name !== before.name || active !== before.active) {
        db.prepare('UPDATE categories SET name = ?, active = ? WHERE id = ?').run(name, active, id);
        writeAudit(db, {
          actorId: req.user.id,
          action: 'CATEGORY_CHANGE',
          targetType: 'CATEGORY',
          targetId: id,
          before: snapshot(before),
          after: snapshot(findById(id)),
        });
      }
      res.json(toCategory(findById(id)));
    } catch (err) {
      next(err);
    }
  });

  return router;
};
