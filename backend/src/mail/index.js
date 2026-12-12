const nodemailer = require('nodemailer');

function defaultTransport() {
  if (process.env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === 'true',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        : undefined,
    });
  }
  return {
    async sendMail({ to, subject, text }) {
      console.log(`[MAIL DEMO] To: ${to} | Subject: ${subject} | Body: ${text}`);
      return { messageId: 'demo-' + Date.now() };
    },
  };
}

function queueMail(db, { to, subject, body }) {
  return db
    .prepare(`INSERT INTO email_outbox (to_email, subject, body, status, attempts) VALUES (?, ?, ?, 'PENDING', 0)`)
    .run(to, subject, body);
}

async function processOutbox(db, transport = defaultTransport()) {
  const pending = db
    .prepare(`SELECT * FROM email_outbox WHERE status = 'PENDING' ORDER BY id ASC LIMIT 20`)
    .all();

  const results = [];
  for (const row of pending) {
    try {
      await transport.sendMail({
        from: process.env.MAIL_FROM || 'noreply@campus.edu',
        to: row.to_email,
        subject: row.subject,
        text: row.body,
      });
      db.prepare(`UPDATE email_outbox SET status = 'SENT', last_error = NULL WHERE id = ?`).run(row.id);
      results.push({ id: row.id, status: 'SENT' });
    } catch (err) {
      const attempts = row.attempts + 1;
      const status = attempts >= 3 ? 'FAILED' : 'PENDING';
      db.prepare(`UPDATE email_outbox SET attempts = ?, status = ?, last_error = ? WHERE id = ?`).run(
        attempts,
        status,
        String(err && err.message ? err.message : err),
        row.id
      );
      results.push({ id: row.id, status, attempts });
    }
  }
  return results;
}

module.exports = { queueMail, processOutbox, defaultTransport };
