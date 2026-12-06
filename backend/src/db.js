const Database = require('better-sqlite3');

function createDb(file = process.env.DB_FILE || ':memory:') {
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'STUDENT',
      suspended INTEGER NOT NULL DEFAULT 0,
      kvkk_consent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      active INTEGER NOT NULL DEFAULT 1
    );
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,                -- LOST veya FOUND
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category_id INTEGER NOT NULL,
      location TEXT NOT NULL,
      handover_point TEXT,               -- FOUND ilanda zorunlu
      event_date TEXT,                   -- istege bagli (YYYY-MM-DD)
      photo_url TEXT,
      status TEXT NOT NULL DEFAULT 'OPEN',
      owner_id INTEGER NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES categories(id),
      FOREIGN KEY (owner_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL,
      claimant_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      proof TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      decision_note TEXT,
      decided_at TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (item_id, claimant_id),     -- ayni kisi ayni ilana ikinci talep acamaz
      FOREIGN KEY (item_id) REFERENCES items(id),
      FOREIGN KEY (claimant_id) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS handovers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      claim_id INTEGER UNIQUE NOT NULL,
      recorded_by INTEGER NOT NULL,
      receiver_name TEXT NOT NULL,
      handed_over_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (claim_id) REFERENCES claims(id),
      FOREIGN KEY (recorded_by) REFERENCES users(id)
    );
    CREATE TABLE IF NOT EXISTS email_outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,

        to_email TEXT NOT NULL,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'PENDING',   -- PENDING, SENT, FAILED
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_id INTEGER NOT NULL,
        action TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id INTEGER NOT NULL,
        before_value TEXT,
        after_value TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP
      );
    `);
    const count = db.prepare('SELECT COUNT(*) AS c FROM categories').get().c;
    if (count === 0) {
      const ins = db.prepare('INSERT INTO categories (name) VALUES (?)');
      ['Electronics', 'Documents', 'Clothing', 'Keys', 'Other'].forEach((n) => ins.run(n));
    }
    return db;
}

module.exports = { createDb };
