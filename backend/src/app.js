const path = require('path');
const express = require('express');
const { E, errorHandler } = require('./errors');

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.locals.db = db;

  const api = express.Router();
  api.get('/health', (req, res) => res.json({ status: 'ok' }));

  // Each module is mounted exactly once (module owner in brackets).
  api.use(require('./auth')(db));                 // K1 register, login, profile
  api.use(require('./auth/admin-users')(db));     // K1 user management (US-26)
  api.use(require('./items')(db));                // K2 listings
  api.use(require('./discovery')(db));            // K3 discovery + categories
  api.use(require('./claims')(db));               // K4 claims
  api.use(require('./moderation')(db));           // K5 decision, handover, audit log

  // Unknown API path: ALWAYS keep this below the module lines.
  api.use((req, res, next) => next(E.notFound('Route not found')));

  app.use('/api/v1', api);
  app.use('/uploads', express.static(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')));
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
