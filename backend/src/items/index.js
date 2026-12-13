const express = require('express');
const { authenticate } = require('../auth/middleware');
const { E } = require('../errors');
const { toItem } = require('../mappers');
const { writeAudit } = require('../audit');
const { can } = require('../permissions');

// Limits from api/openapi.yaml (ItemCreate / ItemUpdate / deleteItem.reason).
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 1000;
const REASON_MAX = 500;
const INVALID = 'The request is invalid.';

const charCount = (s) => Array.from(s).length;
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

// Collects field errors so one 400 response lists all of them in
// Error.details (OpenAPI: array of strings).
function validator() {
  const errors = [];
  return {
    fail(message) {
      errors.push(message);
    },
    // Required text: trimmed first, then the length limit is checked on the
    // trimmed value (the value that is stored).
    text(value, field, max) {
      if (value === undefined) {
        errors.push(`${field} is required`);
        return undefined;
      }
      if (typeof value !== 'string' || !value.trim()) {
        errors.push(`${field} must be a non-empty string`);
        return undefined;
      }
      const trimmed = value.trim();
      if (max !== undefined && charCount(trimmed) > max) {
        errors.push(`${field} must be at most ${max} characters`);
        return undefined;
      }
      return trimmed;
    },
    check() {
      if (errors.length) throw E.badRequest(INVALID, errors);
    },
  };
}

// OpenAPI "format: date" (RFC 3339 full-date): YYYY-MM-DD and a real calendar day.
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
const DATE_ERROR = 'eventDate must be a valid date in YYYY-MM-DD format';
const FUTURE_DATE_ERROR = 'eventDate must not be in the future';

// Team decision (M2): an item cannot be lost or found in the future. "Today"
// is the campus date (Europe/Istanbul), so a listing created just after
// midnight in Ankara is not rejected while UTC is still on the previous day.
function todayOnCampus() {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

// Adds the matching message for an invalid or future eventDate; returns true if usable.
function checkEventDate(v, value) {
  if (!validDate(value)) { v.fail(DATE_ERROR); return false; }
  if (value > todayOnCampus()) { v.fail(FUTURE_DATE_ERROR); return false; }
  return true;
}

function parseItemId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(id) || id < 1) {
    throw E.badRequest(INVALID, ['itemId must be a positive integer']);
  }
  return id;
}

module.exports = function items(db) {
  const router = express.Router();
  const getItem = db.prepare('SELECT * FROM items WHERE id = ?');
  const activeCategory = db.prepare('SELECT id FROM categories WHERE id = ? AND active = 1');

  // ---------- POST /items (FR-M2-01, FR-M2-02) ----------
  const insertItem = db.prepare(
    'INSERT INTO items (type, title, description, category_id, location, event_date, handover_point, owner_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  router.post('/items', authenticate, (req, res) => {
    const body = req.body;
    if (!isObject(body)) throw E.badRequest(INVALID, ['request body must be a JSON object']);
    const { type, title, description, categoryId, location, eventDate, handoverPoint } = body;
    const v = validator();

    if (type !== 'LOST' && type !== 'FOUND') v.fail('type must be LOST or FOUND');
    const name = v.text(title, 'title', TITLE_MAX);
    const details = v.text(description, 'description', DESCRIPTION_MAX);
    const place = v.text(location, 'location');
    // handoverPoint is required for FOUND. For LOST, OpenAPI says it is "not
    // used", so it is ignored and not stored (open team decision: ignore or 400).
    const handover = type === 'FOUND' ? v.text(handoverPoint, 'handoverPoint') : null;
    if (eventDate !== undefined) checkEventDate(v, eventDate);
    if (categoryId === undefined) v.fail('categoryId is required');
    else if (!Number.isSafeInteger(categoryId)) v.fail('categoryId must be an integer');
    else if (!activeCategory.get(categoryId)) v.fail('categoryId must refer to an active category');
    v.check();

    const result = insertItem.run(type, name, details, categoryId, place, eventDate ?? null, handover, req.user.id);
    res.status(201).json(toItem(getItem.get(result.lastInsertRowid)));
  });

  // ---------- PUT /items/{itemId} (FR-M2-03, FR-M2-04) ----------
  function getOwnedItem(id, actorId) {
    const item = getItem.get(id);
    if (!item) throw E.notFound('Listing not found');
    if (item.owner_id !== actorId) throw E.forbidden();
    return item;
  }

  const saveItem = db.prepare(`
    UPDATE items
      SET title = @title, description = @description, location = @location,
          category_id = @category_id, handover_point = @handover_point,
          event_date = @event_date, status = @status
      WHERE id = @id
  `);

  const updateItem = db.transaction((id, actorId, body) => {
    const item = getOwnedItem(id, actorId);
    if (!isObject(body)) throw E.badRequest(INVALID, ['request body must be a JSON object']);

    const { title, description, location, categoryId, handoverPoint, eventDate, status } = body;
    const v = validator();
    const next = {
      title: title === undefined ? item.title : v.text(title, 'title', TITLE_MAX),
      description: description === undefined ? item.description : v.text(description, 'description', DESCRIPTION_MAX),
      location: location === undefined ? item.location : v.text(location, 'location'),
      category_id: item.category_id,
      handover_point: item.handover_point,
      event_date: item.event_date,
      status: item.status,
    };

    if (categoryId !== undefined) {
      if (!Number.isSafeInteger(categoryId)) v.fail('categoryId must be an integer');
      // Re-sending the listing's current category is not a change, so it is
      // accepted even if that category has been deactivated since.
      else if (categoryId !== item.category_id && !activeCategory.get(categoryId)) {
        v.fail('categoryId must refer to an active category');
      } else next.category_id = categoryId;
    }
    if (handoverPoint !== undefined) {
      if (item.type !== 'FOUND') v.fail('handoverPoint is only allowed for FOUND listings');
      else next.handover_point = v.text(handoverPoint, 'handoverPoint');
    }
    if (eventDate !== undefined && checkEventDate(v, eventDate)) next.event_date = eventDate;
    if (status !== undefined && status !== 'CLOSED') v.fail('status must be CLOSED');
    v.check();

    // Team decision (M2): once a claim is made the listing is locked, so the
    // details a staff member approved cannot change afterwards. Field errors
    // (400) are still reported first.
    if (item.status !== 'OPEN') {
      throw E.conflict(status === 'CLOSED' ? 'Only open listings can be closed' : 'Only open listings can be edited');
    }
    if (status === 'CLOSED') next.status = 'CLOSED';

    saveItem.run({ id, ...next });
    if (status === 'CLOSED') {
      writeAudit(db, {
        actorId,
        action: 'ITEM_STATUS',
        targetType: 'ITEM',
        targetId: id,
        before: { status: item.status },
        after: { status: 'CLOSED' },
      });
    }
    return getItem.get(id);
  });

  router.put('/items/:id', authenticate, (req, res) => {
    const id = parseItemId(req.params.id);
    res.json(toItem(updateItem.immediate(id, req.user.id, req.body)));
  });

  // ---------- DELETE /items/{itemId} (FR-M2-05) ----------
  const findClaim = db.prepare('SELECT 1 FROM claims WHERE item_id = ? LIMIT 1');
  const removeItem = db.prepare('DELETE FROM items WHERE id = ?');

  function removalReason(value) {
    if (value === undefined) return null;
    if (typeof value !== 'string' || charCount(value.trim()) > REASON_MAX) {
      throw E.badRequest(INVALID, [`reason must be a single string of at most ${REASON_MAX} characters`]);
    }
    return value.trim() || null;
  }

  // OpenAPI deleteItem: the owner may delete without a reason; a moderator
  // (permissions.js: removeAnyItem) who deletes another user's listing must
  // give a reason (400 otherwise); everyone else gets 403.
  const deleteItem = db.transaction((id, user, rawReason) => {
    const item = getItem.get(id);
    if (!item) throw E.notFound('Listing not found');
    const isOwner = item.owner_id === user.id;
    if (!isOwner && !can(user.role, 'removeAnyItem')) throw E.forbidden();

    const reason = removalReason(rawReason);
    if (!isOwner && !reason) {
      throw E.badRequest(INVALID, ["reason is required to remove another user's listing"]);
    }
    // OpenAPI deleteItem 409 (team decision); also prevents a foreign-key
    // error because claims reference the listing.
    if (findClaim.get(id)) throw E.conflict('Listings with ownership claims cannot be deleted');

    if (!isOwner) {
      // SRS M5: the removal reason is stored in the audit log (NFR-M5-02: exactly one record).
      writeAudit(db, {
        actorId: user.id,
        action: 'ITEM_REMOVED',
        targetType: 'ITEM',
        targetId: id,
        before: { status: item.status, ownerId: item.owner_id },
        after: { reason },
      });
    }
    removeItem.run(id);
  });

  router.delete('/items/:id', authenticate, (req, res) => {
    deleteItem.immediate(parseItemId(req.params.id), req.user, req.query.reason);
    res.status(204).end();
  });

  return router;
};
