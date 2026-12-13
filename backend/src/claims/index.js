const express = require('express');
const { authenticate } = require('../auth/middleware');
const { toClaim } = require('../mappers');
const service = require('./service');

// NOTE: authenticate is added per route (not router.use) because this router is mounted at the
// API root; a router-level authenticate would block public routes such as GET /items.
module.exports = (db) => {
  const router = express.Router();

  // POST /items/{id}/claims  (US-11, 12, 13, 14)
  router.post('/items/:id/claims', authenticate, (req, res) => {
    const { claim, item } = service.createClaim(db, {
      itemId: req.params.id,
      user: req.user,
      body: req.body,
    });
    service.notifyOwner(db, item);
    res.status(201).json(toClaim(claim));
  });

  return router;
};
