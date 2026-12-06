const { createApp } = require('./app');
const { createDb } = require('./db');
const { seedDemo } = require('./seed');

const port = process.env.PORT || 8080;
const db = createDb(process.env.DB_FILE || 'data.sqlite');
if (process.env.DEMO_SEED !== '0') seedDemo(db);

// K1 e-posta servisi gelince (7 Aralik) bu iki satirin yorumunu kaldirir:
// const { processOutbox } = require('./mail');
// setInterval(() => processOutbox(db), 15000).unref();

createApp(db).listen(port, () => console.log(`API http://localhost:${port}/api/v1`));
