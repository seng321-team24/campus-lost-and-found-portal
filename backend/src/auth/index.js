const express = require('express');
const bcrypt = require('bcryptjs');
const { E } = require('../errors');
const { toUser } = require('../mappers');
const { signToken, authenticate } = require('./middleware');

// The domain labels exclude the dot, so the dot is the only separator and the pattern cannot backtrack.
const EMAIL_RE = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

module.exports = (db) => {
  const router = express.Router();

  // POST /auth/register
  router.post('/auth/register', (req, res, next) => {
    try {
      const { fullName, email, password, kvkkConsent } = req.body || {};

      if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
        throw E.badRequest('fullName is required');
      }
      if (!email || typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
        throw E.badRequest('Valid email is required');
      }
      if (!password || typeof password !== 'string' || password.length < 8) {
        throw E.badRequest('Password must be at least 8 characters');
      }
      if (kvkkConsent !== true) {
        throw E.badRequest('kvkkConsent must be true');
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
      if (existing) {
        throw E.conflict('Email already registered');
      }

      const passwordHash = bcrypt.hashSync(password, 10);
      const info = db
        .prepare(
          `INSERT INTO users (email, password_hash, full_name, role, kvkk_consent)
           VALUES (?, ?, ?, 'STUDENT', 1)`
        )
        .run(normalizedEmail, passwordHash, fullName.trim());

      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
      return res.status(201).json(toUser(user));
    } catch (err) {
      return next(err);
    }
  });

  // POST /auth/login
  router.post('/auth/login', (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) {
        throw E.unauthorized('Invalid email or password');
      }

      const normalizedEmail = String(email).trim().toLowerCase();
      const user = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail);
      if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
        throw E.unauthorized('Invalid email or password');
      }
      if (user.suspended) {
        throw E.forbidden('Account is suspended');
      }

      const accessToken = signToken(user);
      return res.status(200).json({
        accessToken,
        tokenType: 'Bearer',
        expiresIn: 3600,
      });
    } catch (err) {
      return next(err);
    }
  });

  // GET /users/me
  router.get('/users/me', authenticate, (req, res, next) => {
    try {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
      if (!user) {
        throw E.notFound('User not found');
      }
      return res.status(200).json(toUser(user));
    } catch (err) {
      return next(err);
    }
  });

  return router;
};
