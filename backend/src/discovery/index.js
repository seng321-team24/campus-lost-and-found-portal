const express = require('express');
const { E } = require('../errors');
const { toItem, toCategory } = require('../mappers');

// M3 Discovery (K3): public listing, search, filters, detail and category list.
// Everything here is readable without a token (US-05, US-06, US-07, US-08, US-40).

const TYPES = ['LOST', 'FOUND'];
const STATUSES = ['OPEN', 'CLAIM_PENDING', 'CLAIMED', 'RETURNED', 'CLOSED'];
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

// "%" and "_" typed by the user must not act as LIKE wildcards.
function likePattern(text) {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

function parseInteger(value) {
  return /^\d+$/.test(value) ? Number(value) : null;
}

// Reads and validates the query string of GET /items. Returns the clean filters.
function parseListQuery(query) {
  const details = [];
  const text = (name) => {
    const v = query[name];
    if (v === undefined || v === '') return undefined;
    if (typeof v !== 'string') {
      details.push(`${name} must be a single value`);
      return undefined;
    }
    return v.trim();
  };

  const filters = { page: 1, pageSize: DEFAULT_PAGE_SIZE };

  const page = text('page');
  if (page !== undefined) {
    const n = parseInteger(page);
    if (n === null || n < 1) details.push('page must be an integer of at least 1');
    else filters.page = n;
  }

  const pageSize = text('pageSize');
  if (pageSize !== undefined) {
    const n = parseInteger(pageSize);
    if (n === null || n < 1 || n > MAX_PAGE_SIZE) {
      details.push(`pageSize must be an integer between 1 and ${MAX_PAGE_SIZE}`);
    } else filters.pageSize = n;
  }

  const q = text('q');
  if (q) filters.q = q;

  const categoryId = text('categoryId');
  if (categoryId !== undefined) {
    const n = parseInteger(categoryId);
    if (n === null) details.push('categoryId must be an integer');
    else filters.categoryId = n;
  }

  const type = text('type');
  if (type !== undefined) {
    if (!TYPES.includes(type)) details.push(`type must be one of ${TYPES.join(', ')}`);
    else filters.type = type;
  }

  const status = text('status');
  if (status !== undefined) {
    if (!STATUSES.includes(status)) details.push(`status must be one of ${STATUSES.join(', ')}`);
    else filters.status = status;
  }

  const location = text('location');
  if (location) filters.location = location;

  for (const name of ['dateFrom', 'dateTo']) {
    const v = text(name);
    if (v === undefined) continue;
    if (!isValidDate(v)) details.push(`${name} must be a date in the form YYYY-MM-DD`);
    else filters[name] = v;
  }

  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    details.push('dateFrom must not be later than dateTo');
  }

  if (details.length) throw E.badRequest('Invalid query parameters', details);
  return filters;
}

// Builds the WHERE clause of the list query. Every value goes through "?" placeholders.
function buildWhere(filters) {
  const clauses = [];
  const params = [];
  if (filters.q) {
    clauses.push("(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')");
    const p = likePattern(filters.q);
    params.push(p, p);
  }
  if (filters.categoryId !== undefined) {
    clauses.push('category_id = ?');
    params.push(filters.categoryId);
  }
  if (filters.type) {
    clauses.push('type = ?');
    params.push(filters.type);
  }
  if (filters.status) {
    clauses.push('status = ?');
    params.push(filters.status);
  }
  if (filters.location) {
    clauses.push("location LIKE ? ESCAPE '\\'");
    params.push(likePattern(filters.location));
  }
  if (filters.dateFrom) {
    clauses.push('event_date >= ?');
    params.push(filters.dateFrom);
  }
  if (filters.dateTo) {
    clauses.push('event_date <= ?');
    params.push(filters.dateTo);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

function listItems(db, filters) {
  const { where, params } = buildWhere(filters);
  const total = db.prepare(`SELECT COUNT(*) AS c FROM items ${where}`).get(...params).c;
  const rows = db
    .prepare(`SELECT * FROM items ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
    .all(...params, filters.pageSize, (filters.page - 1) * filters.pageSize);
  return { items: rows.map(toItem), page: filters.page, pageSize: filters.pageSize, total };
}

module.exports = (db) => {
  const router = express.Router();

  // US-05, US-06, US-07, US-40: list, search and filter (public)
  router.get('/items', (req, res, next) => {
    try {
      res.json(listItems(db, parseListQuery(req.query)));
    } catch (err) {
      next(err);
    }
  });

  // US-08: listing detail (public). The mapper never returns name, e-mail or phone.
  router.get('/items/:id', (req, res, next) => {
    try {
      const id = parseInteger(req.params.id);
      const row = id === null ? undefined : db.prepare('SELECT * FROM items WHERE id = ?').get(id);
      if (!row) throw E.notFound('Listing not found');
      res.json(toItem(row));
    } catch (err) {
      next(err);
    }
  });

  // FR-M3-06: only active categories (public)
  router.get('/categories', (req, res, next) => {
    try {
      const rows = db.prepare('SELECT id, name FROM categories WHERE active = 1 ORDER BY id').all();
      res.json(rows.map(toCategory));
    } catch (err) {
      next(err);
    }
  });

  // US-25: create, rename and deactivate categories (moderator only)
  router.use(require('./categories')(db));

  return router;
};

module.exports.parseListQuery = parseListQuery;
module.exports.buildWhere = buildWhere;
