const mongoose = require('mongoose');
const { env, validateEnv } = require('./config/env');
validateEnv();
const { connectDB } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  try {
    await connectDB();
  } catch (err) {
    console.error('Could not connect to MongoDB. Check MONGODB_URI and that the database is running.');
    process.exit(1);
  }
  const app = createApp();
  const server = app.listen(env.PORT, () => console.log(`HealthyRoutine API listening on port ${env.PORT} (${env.NODE_ENV})`));

  const shutdown = async (sig) => {
    console.log(`${sig} received, shutting down`);
    server.close(async () => { await mongoose.connection.close(); process.exit(0); });
    setTimeout(() => process.exit(1), 10000).unref();
  };
  ['SIGINT', 'SIGTERM'].forEach((s) => process.on(s, () => shutdown(s)));
  process.on('unhandledRejection', (e) => console.error('Unhandled rejection:', e));
}
start();
