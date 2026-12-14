const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Passw0rd!'; // yalnizca demo icin
const DEMO_USERS = [
  ['moderator@campus.edu', 'Demo Moderator', 'MODERATOR'],
  ['staff@campus.edu', 'Demo Staff', 'STAFF'],
  ['ayse@campus.edu', 'Ayse Demo', 'STUDENT'],
  ['mehmet@campus.edu', 'Mehmet Demo', 'STUDENT'],
];

// Veritabani bossa demo kullanicilari ve ornek ilanlari ekler. Testlerde cagrilmaz.
function seedDemo(db) {
  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count > 0) return false;

    const hash = bcrypt.hashSync(DEMO_PASSWORD, 10);
    const insUser = db.prepare(
       'INSERT INTO users (email, password_hash, full_name, role, kvkk_consent) VALUES (?,?,?,?,1)'
    );
    DEMO_USERS.forEach(([email, name, role]) => insUser.run(email, hash, name, role));

    const cat = (name) => db.prepare('SELECT id FROM categories WHERE name = ?').get(name).id;
    const uid = (email) => db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
    const insItem = db.prepare(
       `INSERT INTO items (type, title, description, category_id, location, handover_point, event_date, owner_id)
        VALUES (?,?,?,?,?,?,?,?)`
    );
    insItem.run('FOUND', 'Black wallet', 'Found near the library entrance.', cat('Documents'),
       'Library entrance', 'Security office', '2026-12-01', uid('ayse@campus.edu'));
    insItem.run('FOUND', 'Blue backpack', 'Left in the cafeteria.', cat('Other'),
       'Cafeteria', 'Student affairs office', '2026-12-02', uid('ayse@campus.edu'));
    insItem.run('LOST', 'Student card', 'Lost between the B block and the library.', cat('Documents'),
       'B block', null, '2026-12-03', uid('mehmet@campus.edu'));
    return true;
}

module.exports = { seedDemo, DEMO_PASSWORD };
