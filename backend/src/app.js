const path = require('path');
const express = require('express');
const { E, errorHandler } = require('./errors');

function createApp(db) {
  const app = express();
  app.use(express.json());
  app.locals.db = db;

  const api = express.Router();
  api.get('/health', (req, res) => res.json({ status: 'ok' }));

    // Herkes kendi modulunu kendi PR'inda buraya baglar (satirin yorumunu kaldirir):
    api.use(require('./auth')(db));
    api.use(require('./auth/admin-users')(db));        // K1
    // api.use(require('./items')(db));       // K2
    // api.use(require('./discovery')(db));   // K3
     api.use(require('./claims')(db));      // K4
     api.use(require('./moderation')(db)); 
  // Herkes kendi modulunu kendi PR'inda buraya baglar (satirin yorumunu kaldirir):
  api.use(require('./auth')(db));
  api.use(require('./auth/admin-users')(db));         // K1
  api.use(require('./items')(db));        // K2
  api.use(require('./discovery')(db));   // K3
  // api.use(require('./claims')(db));      // K4
  api.use(require('./moderation')(db));

  // Bilinmeyen API yolu: HER ZAMAN modul satirlarinin ALTINDA kalsin
  api.use((req, res, next) => next(E.notFound('Route not found')));

  app.use('/api/v1', api);
  app.use('/uploads', express.static(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads')));
  app.use(express.static(path.join(__dirname, '..', '..', 'frontend')));
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };