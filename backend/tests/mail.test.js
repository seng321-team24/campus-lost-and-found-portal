const { createDb } = require('../src/db');
const { queueMail, processOutbox } = require('../src/mail');

describe('M3 Mail Outbox Service', () => {
  let db;

  beforeEach(() => {
    db = createDb(':memory:');
  });

  test('queueMail inserts a PENDING row into email_outbox', () => {
    queueMail(db, { to: 'user@campus.edu', subject: 'Test', body: 'Hello' });
    const row = db.prepare('SELECT * FROM email_outbox').get();
    expect(row).toBeTruthy();
    expect(row.status).toBe('PENDING');
    expect(row.attempts).toBe(0);
  });

  test('processOutbox marks mail as SENT on success', async () => {
    queueMail(db, { to: 'user@campus.edu', subject: 'Test', body: 'Hello' });
    const mockTransport = { sendMail: jest.fn().mockResolvedValue({ messageId: '1' }) };
    await processOutbox(db, mockTransport);
    const row = db.prepare('SELECT * FROM email_outbox').get();
    expect(row.status).toBe('SENT');
    expect(mockTransport.sendMail).toHaveBeenCalledTimes(1);
  });

  test('processOutbox retries and marks FAILED after 3 errors', async () => {
    queueMail(db, { to: 'user@campus.edu', subject: 'Fail', body: 'Hello' });
    const failingTransport = { sendMail: jest.fn().mockRejectedValue(new Error('SMTP down')) };

    await processOutbox(db, failingTransport);
    expect(db.prepare('SELECT * FROM email_outbox').get().status).toBe('PENDING');

    await processOutbox(db, failingTransport);
    expect(db.prepare('SELECT * FROM email_outbox').get().status).toBe('PENDING');

    await processOutbox(db, failingTransport);
    const row = db.prepare('SELECT * FROM email_outbox').get();
    expect(row.status).toBe('FAILED');
    expect(row.attempts).toBe(3);
  });

  test('processOutbox catches transport errors without throwing', async () => {
    queueMail(db, { to: 'user@campus.edu', subject: 'Err', body: 'Hello' });
    const failingTransport = { sendMail: jest.fn().mockRejectedValue(new Error('Boom')) };
    await expect(processOutbox(db, failingTransport)).resolves.toBeDefined();
  });
});
