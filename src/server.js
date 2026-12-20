const app = require('./app');
const db = require('./database/db');

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`E-commerce API running at http://localhost:${PORT}`);
});

function shutdown() {
  console.log('Shutting down application...');

  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
