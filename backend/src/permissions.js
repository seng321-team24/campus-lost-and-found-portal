const { E } = require('./errors');

// TEK YER: kimse kodda role === 'MODERATOR' yazmaz, hepsi bu dosyaya sorar.
const RULES = {
  decideClaim: ['STAFF', 'MODERATOR'],
  recordHandover: ['STAFF', 'MODERATOR'],
  viewAuditLog: ['MODERATOR'],
  manageCategories: ['MODERATOR'], // K3
  manageUsers: ['MODERATOR'],      // K1
  removeAnyItem: ['MODERATOR'],    // K2
  viewItemClaims: ['STAFF', 'MODERATOR'], // K4 (ilan sahibi ayrica kontrol edilir)
};

function can(role, action) {
  return (RULES[action] || []).includes(role);
}

// Auth middleware (K1) req.user = { id, role } koymus olmali
function requirePermission(action) {
  return (req, res, next) => {
    if (!req.user) return next(E.unauthorized());
    if (!can(req.user.role, action)) return next(E.forbidden());
    return next();
  };
}

module.exports = { can, requirePermission, RULES };

