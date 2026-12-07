const jwt = require('jsonwebtoken');
const { E } = require('../errors');

const SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, SECRET, { expiresIn: '1h' });
}

function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(E.unauthorized());
  try {
    const payload = jwt.verify(token, SECRET);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (e) {
    return next(E.unauthorized('Invalid or expired token'));
  }
}

module.exports = { signToken, authenticate, SECRET };
