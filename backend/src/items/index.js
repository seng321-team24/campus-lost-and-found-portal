const express = require('express');
const { authenticate } = require('../auth/middleware');
const { E } = require('../errors');
const { toItem } = require('../mappers');
const { writeAudit } = require('../audit');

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

function parseItemId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw E.badRequest('Invalid item id');
  }
  return id;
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

  const getItem = db.prepare('SELECT * FROM items WHERE id = ?');
  function getOwnedItem(id, actorId) {
    const item = getItem.get(id);
    if (!item) throw E.notFound('Listing not found');
    if (item.owner_id !== actorId) throw E.forbidden();
    return item;
  }

  const activeCategory = db.prepare('SELECT id FROM categories WHERE id = ? AND active = 1');
  const saveItem = db.prepare(`
    UPDATE items
      SET title = @title, description = @description, location = @location,
          category_id = @category_id, handover_point = @handover_point,
          event_date = @event_date, status = @status
      WHERE id = @id
  `);
  const updateItem = db.transaction((id, actorId, body) => {
    const item = getOwnedItem(id, actorId);
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      throw E.badRequest('Expected a listing update object');
    }

    const { title, description, location, categoryId, handoverPoint, eventDate, status } = body;
    if (status !== undefined && status !== 'CLOSED') throw E.badRequest('Invalid status');
    if (status === 'CLOSED' && item.status !== 'OPEN') {
      throw E.conflict('Only open listings can be closed');
    }

    if (categoryId !== undefined && (!Number.isSafeInteger(categoryId) || !activeCategory.get(categoryId))) {
      throw E.badRequest('Invalid categoryId');
    }
    if (eventDate !== undefined && !validDate(eventDate)) throw E.badRequest('Invalid eventDate');
    if (handoverPoint !== undefined && item.type !== 'FOUND') {
      throw E.badRequest('handoverPoint is only allowed for found listings');
    }

    saveItem.run({
      id,
      title: title === undefined ? item.title : requiredText(title, 'title', 120),
      description: description === undefined ? item.description : requiredText(description, 'description', 1000),
      location: location === undefined ? item.location : requiredText(location, 'location'),
      category_id: categoryId ?? item.category_id,
      handover_point: handoverPoint === undefined
        ? item.handover_point
        : requiredText(handoverPoint, 'handoverPoint'),
      event_date: eventDate ?? item.event_date,
      status: status ?? item.status,
    });
    if (status === 'CLOSED') {
      writeAudit(db, {
        actorId,
        action: 'ITEM_STATUS',
        targetType: 'ITEM',
        targetId: id,
        before: { status: item.status },
        after: { status },
      });
    }
    return getItem.get(id);
  });

  router.put('/items/:id', authenticate, (req, res) => {
    const id = parseItemId(req.params.id);
    res.json(toItem(updateItem.immediate(id, req.user.id, req.body)));
  });

  const findClaim = db.prepare('SELECT 1 FROM claims WHERE item_id = ? LIMIT 1');
  const removeItem = db.prepare('DELETE FROM items WHERE id = ?');
  const deleteOwnItem = db.transaction((id, actorId) => {
    getOwnedItem(id, actorId);
    if (findClaim.get(id)) throw E.conflict('Listings with ownership claims cannot be deleted');
    removeItem.run(id);
  });

  router.delete('/items/:id', authenticate, (req, res) => {
    deleteOwnItem.immediate(parseItemId(req.params.id), req.user.id);
    res.status(204).end();
  });

  return router;
};
