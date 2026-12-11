const app = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let listening = false;

// Safety net: if Node runs out of work while still waiting for MongoDB (a stalled DNS lookup
// can cause this on some networks), say so clearly instead of exiting silently.
process.on('beforeExit', () => {
  if (!listening) {
    console.error(
      'Server stopped before it could connect to MongoDB. Check MONGO_URI in server/.env, ' +
        'Atlas Network Access, and your internet connection.',
    );
    process.exitCode = 1;
  }
});

// Entry point: connect to MongoDB first, then start accepting HTTP requests.
async function start() {
  try {
    if (!process.env.MONGO_URI) {
      console.warn('MONGO_URI is not set in server/.env, using a local MongoDB at 127.0.0.1:27017');
    }
    await connectDB(env.mongoUri);
    const server = app.listen(env.port, () => {
      listening = true;
      console.log(`API running on http://localhost:${env.port} (${env.nodeEnv})`);
    });

    // Close cleanly on Ctrl+C or when a host stops the process.
    const shutdown = async (signal) => {
      console.log(`${signal} received, shutting down...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();