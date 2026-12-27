const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');

// Shared helpers for the claim tests (M4). Not a test file itself.

function setup() {
  const db = createDb(); // fresh in-memory database for every test
  return { db, app: createApp(db) };
}

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// Inserts a listing directly into the database (does not depend on the item endpoints).
function addItem(db, ownerId, overrides = {}) {
  const item = { type: 'FOUND', status: 'OPEN', title: 'Black wallet', ...overrides };
  const info = db
    .prepare(
      `INSERT INTO items (type, title, description, category_id, location, handover_point, owner_id, status)
       VALUES (?,?,?,?,?,?,?,?)`
    )
    .run(
      item.type,
      item.title,
      'Found near the library.',
      1,
      'Library',
      item.type === 'FOUND' ? 'Security office' : null,
      ownerId,
      item.status
    );
  return Number(info.lastInsertRowid);
}

const itemStatus = (db, id) => db.prepare('SELECT status FROM items WHERE id = ?').get(id).status;

// Creates a claim through the API and checks that it worked.
async function claim(app, itemId, token, message = 'This is mine.') {
  const res = await request(app).post(`/api/v1/items/${itemId}/claims`).set(bearer(token)).send({ message });
  expect(res.status).toBe(201);
  return res.body;
}

module.exports = { setup, bearer, addItem, itemStatus, claim };
