const bcrypt = require('bcryptjs');
const { signToken } = require('../src/auth/middleware');

// Testlerde kullanici ekler ve gecerli token dondurur: const { user, token } = makeUser(db, 'STAFF')
function makeUser(db, role = 'STUDENT', email = `${role.toLowerCase()}-${Date.now()}-${Math.random()}@test.edu`) {
  const info = db
    .prepare('INSERT INTO users (email, password_hash, full_name, role, kvkk_consent) VALUES (?,?,?,?,1)')
    .run(email, bcrypt.hashSync('Password!', 4), `${role} User`, role);
  const user = { id: Number(info.lastInsertRowid), role };
  return { user, token: signToken(user) };
}

module.exports = { makeUser };
