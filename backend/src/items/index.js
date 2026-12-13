const express = require('express');
const { authenticate } = require('../auth/middleware');
const { E } = require('../errors');
const { toItem } = require('../mappers');

function requiredText(value, field, limit = Infinity) {
  if (typeof value !== 'string' || !value.trim() || Array.from(value).length > limit) {
    throw E.badRequest('Invalid ' + field);
  }
  return value.trim();
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

module.exports = function items(db) {
  const router = express.Router();
  router.post('/items', authenticate, (req, res) => {
    const { type, title, description, categoryId, location, eventDate, handoverPoint } = req.body || {};
    if (type !== 'LOST' && type !== 'FOUND') throw E.badRequest('Invalid type');
    const name = requiredText(title, 'title', 120);
    const details = requiredText(description, 'description', 1000);
    const place = requiredText(location, 'location');
    const handover = type === 'FOUND' ? requiredText(handoverPoint, 'handoverPoint') : null;
    if (eventDate !== undefined && !validDate(eventDate)) throw E.badRequest('Invalid eventDate');
    if (!Number.isSafeInteger(categoryId) ||
        !db.prepare('SELECT id FROM categories WHERE id = ? AND active = 1').get(categoryId)) {
      throw E.badRequest('Invalid categoryId');
    }

    const result = db.prepare(
      'INSERT INTO items (type, title, description, category_id, location, event_date, handover_point, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(type, name, details, categoryId, place, eventDate ?? null, handover, req.user.id);
    const row = db.prepare('SELECT * FROM items WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(toItem(row));
  });
  return router;
};
