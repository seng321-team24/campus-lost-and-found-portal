const request = require('supertest');
const { createApp } = require('../src/app');
const { createDb } = require('../src/db');
const { makeUser } = require('./helpers');

describe('M1 Auth & Profile', () => {
  let db;
  let app;

  beforeEach(() => {
    db = createDb(':memory:');
    app = createApp(db);
  });

  test('POST /auth/register registers a STUDENT successfully (201)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: true,
    });
    expect(res.status).toBe(201);
    expect(res.body.email).toBe('irem@campus.edu');
    expect(res.body.role).toBe('STUDENT');
    expect(res.body.password_hash).toBeUndefined();
  });

  test('POST /auth/register returns 409 for duplicate email', async () => {
    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: true,
    });
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose 2',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: true,
    });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CONFLICT');
  });

  test('POST /auth/register returns 400 when kvkkConsent is missing or false', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: false,
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  test('POST /auth/register returns 400 for invalid email', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'not-an-email',
      password: 'Password123',
      kvkkConsent: true,
    });
    expect(res.status).toBe(400);
  });

  test('POST /auth/login returns 200 and Bearer token for valid credentials', async () => {
    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: true,
    });
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'irem@campus.edu',
      password: 'Password123',
    });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.tokenType).toBe('Bearer');
    expect(res.body.expiresIn).toBe(3600);
  });

  test('POST /auth/login returns 401 for wrong password', async () => {
    await request(app).post('/api/v1/auth/register').send({
      fullName: 'Irem Kose',
      email: 'irem@campus.edu',
      password: 'Password123',
      kvkkConsent: true,
    });
    const res = await request(app).post('/api/v1/auth/login').send({
      email: 'irem@campus.edu',
      password: 'WrongPassword',
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  test('GET /users/me returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/users/me');
    expect(res.status).toBe(401);
  });

  test('GET /users/me returns 200 with user profile and no password hash', async () => {
    const { token } = makeUser(db, 'STUDENT', 'student1@campus.edu');
    const res = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe('student1@campus.edu');
    expect(res.body.password_hash).toBeUndefined();
    expect(res.body.passwordHash).toBeUndefined();
  });
});
