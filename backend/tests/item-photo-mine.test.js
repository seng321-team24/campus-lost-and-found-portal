const fs = require('fs');
const os = require('os');
const path = require('path');

// Photos go to a temporary folder in tests (read by items/index.js and app.js).
const UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'm2-uploads-'));
process.env.UPLOAD_DIR = UPLOAD_DIR;

const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100, 1)]);
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(100, 2)]);
const GIF = Buffer.from('GIF89a' + 'x'.repeat(50));
const MB = 1024 * 1024;
const sizedJpeg = (bytes) => Buffer.concat([JPEG.subarray(0, 4), Buffer.alloc(bytes - 4, 7)]);

describe('M2 photo upload and my listings (US-09, US-10)', () => {
  let db, app, owner, ownerToken, categoryId;

  const auth = (token) => ({ Authorization: 'Bearer ' + token });
  const insertItem = (fields = {}) =>
    Number(db.prepare(`
      INSERT INTO items (type, title, description, category_id, location, status, owner_id, photo_url, created_at)
      VALUES (@type, @title, @description, @category_id, @location, @status, @owner_id, @photo_url, @created_at)
    `).run({
      type: 'LOST', title: 'Blue bag', description: 'Canvas backpack', category_id: categoryId,
      location: 'Library', status: 'OPEN', owner_id: owner.id, photo_url: null,
      created_at: '2026-12-01 10:00:00', ...fields,
    }).lastInsertRowid);
  const row = (id) => db.prepare('SELECT * FROM items WHERE id = ?').get(id);
  const filesInUploads = () => fs.readdirSync(UPLOAD_DIR);
  const upload = (id, buffer, { token = ownerToken, filename = 'photo.jpg', contentType = 'image/jpeg', field = 'file' } = {}) =>
    request(app).post(`/api/v1/items/${id}/photo`).set(auth(token)).attach(field, buffer, { filename, contentType });

  beforeEach(() => {
    for (const f of filesInUploads()) fs.rmSync(path.join(UPLOAD_DIR, f));
    db = createDb(':memory:');
    app = createApp(db);
    ({ user: owner, token: ownerToken } = makeUser(db, 'STUDENT'));
    categoryId = db.prepare('SELECT id FROM categories LIMIT 1').get().id;
  });
  afterEach(() => db.close());
  afterAll(() => fs.rmSync(UPLOAD_DIR, { recursive: true, force: true }));

  // ------------------------------------------------------------ US-09
  describe('POST /api/v1/items/:id/photo', () => {
    test.each(['CLAIM_PENDING', 'CLAIMED', 'RETURNED', 'CLOSED'])(
      'returns 409 for a %s listing and stores no file', async status => {
        const id = insertItem({ status });
        const res = await upload(id, JPEG).expect(409);
        expect(res.body.message).toBe('Only open listings can be edited');
        expect(row(id).photo_url).toBeNull();
        expect(filesInUploads()).toHaveLength(0);
      });

    test('stores a JPEG under a random name and returns the updated listing', async () => {
      const id = insertItem();
      const res = await upload(id, JPEG, { filename: 'my wallet.jpg' }).expect(200);
      expect(res.body.id).toBe(id);
      expect(res.body.photoUrl).toMatch(/^\/uploads\/[0-9a-f]{32}\.jpg$/);
      expect(res.body.photoUrl).not.toContain('wallet');
      expect(row(id).photo_url).toBe(res.body.photoUrl);
      const saved = path.join(UPLOAD_DIR, path.basename(res.body.photoUrl));
      expect(fs.readFileSync(saved).equals(JPEG)).toBe(true);
    });

    test('stores a PNG with the .png extension', async () => {
      const res = await upload(insertItem(), PNG, { filename: 'x.png', contentType: 'image/png' }).expect(200);
      expect(res.body.photoUrl).toMatch(/\.png$/);
    });

    test('the stored photo is served at its photoUrl', async () => {
      const res = await upload(insertItem(), JPEG).expect(200);
      const file = await request(app).get(res.body.photoUrl).expect(200);
      expect(Buffer.compare(file.body, JPEG)).toBe(0);
    });

    test.each([
      ['a text file named .jpg', Buffer.from('hello world'), 'fake.jpg', 'image/jpeg'],
      ['a GIF', GIF, 'anim.gif', 'image/gif'],
      ['a GIF declared as PNG', GIF, 'anim.png', 'image/png'],
    ])('returns 415 for %s and stores nothing', async (_, buffer, filename, contentType) => {
      const id = insertItem();
      const res = await upload(id, buffer, { filename, contentType }).expect(415);
      expect(res.body.code).toBe('UNSUPPORTED_MEDIA_TYPE');
      expect(row(id).photo_url).toBeNull();
      expect(filesInUploads()).toHaveLength(0);
    });

    test('accepts exactly 5 MB', async () => {
      await upload(insertItem(), sizedJpeg(5 * MB)).expect(200);
    });

    test('returns 413 for a file over 5 MB and stores nothing', async () => {
      const id = insertItem();
      const res = await upload(id, sizedJpeg(5 * MB + 1)).expect(413);
      expect(res.body.code).toBe('PAYLOAD_TOO_LARGE');
      expect(row(id).photo_url).toBeNull();
      expect(filesInUploads()).toHaveLength(0);
    });

    test('returns 400 when no file is sent', async () => {
      const res = await request(app).post(`/api/v1/items/${insertItem()}/photo`).set(auth(ownerToken)).field('x', '1').expect(400);
      expect(res.body.details).toEqual(['file is required']);
    });

    test('returns 400 when the file is sent under another field name', async () => {
      const res = await upload(insertItem(), JPEG, { field: 'photo' }).expect(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    test('returns 403 for another user and stores nothing', async () => {
      const id = insertItem();
      const { token } = makeUser(db, 'MODERATOR');
      await upload(id, JPEG, { token }).expect(403);
      expect(filesInUploads()).toHaveLength(0);
    });

    test('returns 404 for a missing listing and 400 for an invalid id', async () => {
      await upload(9999, JPEG).expect(404);
      await upload('abc', JPEG).expect(400);
    });

    test('returns 401 without a token', async () => {
      const res = await request(app).post(`/api/v1/items/${insertItem()}/photo`).attach('file', JPEG, 'a.jpg').expect(401);
      expect(res.body.code).toBe('UNAUTHORIZED');
    });

    test('replacing a photo deletes the previous file', async () => {
      const id = insertItem();
      const first = (await upload(id, JPEG).expect(200)).body.photoUrl;
      const second = (await upload(id, PNG, { filename: 'b.png', contentType: 'image/png' }).expect(200)).body.photoUrl;
      expect(second).not.toBe(first);
      await new Promise((r) => setTimeout(r, 50));
      expect(filesInUploads()).toEqual([path.basename(second)]);
    });

    test('deleting the listing deletes its photo file', async () => {
      const id = insertItem();
      await upload(id, JPEG).expect(200);
      await request(app).delete(`/api/v1/items/${id}`).set(auth(ownerToken)).expect(204);
      await new Promise((r) => setTimeout(r, 50));
      expect(filesInUploads()).toHaveLength(0);
    });
  });

  // ------------------------------------------------------------ US-10
  describe('GET /api/v1/users/me/items', () => {
    test('returns only the caller\'s listings, newest first, in every status', async () => {
      const { user: other } = makeUser(db, 'STUDENT');
      const older = insertItem({ title: 'Old', created_at: '2026-11-01 09:00:00', status: 'CLOSED' });
      const newer = insertItem({ title: 'New', created_at: '2026-12-05 09:00:00', type: 'FOUND' });
      insertItem({ title: 'Not mine', owner_id: other.id, created_at: '2026-12-09 09:00:00' });

      const res = await request(app).get('/api/v1/users/me/items').set(auth(ownerToken)).expect(200);
      expect(res.body.map((i) => i.id)).toEqual([newer, older]);
      expect(res.body.map((i) => i.status)).toEqual(['OPEN', 'CLOSED']);
      res.body.forEach((i) => expect(i.ownerId).toBe(owner.id));
    });

    test('uses the OpenAPI Item field names', async () => {
      insertItem({ photo_url: '/uploads/abc.jpg' });
      const [item] = (await request(app).get('/api/v1/users/me/items').set(auth(ownerToken)).expect(200)).body;
      expect(item).toMatchObject({ categoryId, ownerId: owner.id, photoUrl: '/uploads/abc.jpg' });
      expect(item).not.toHaveProperty('owner_id');
      expect(item).not.toHaveProperty('category_id');
    });

    test('returns an empty array when the user has no listings', async () => {
      const res = await request(app).get('/api/v1/users/me/items').set(auth(ownerToken)).expect(200);
      expect(res.body).toEqual([]);
    });

    test('returns 401 without a token', async () => {
      await request(app).get('/api/v1/users/me/items').expect(401);
    });
  });
});
