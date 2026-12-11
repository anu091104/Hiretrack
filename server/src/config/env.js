// Loads environment variables from .env and exposes them in one place.
// Every other file imports config from here instead of reading process.env directly.
require('dotenv').config({ quiet: true });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/hiretrack',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

// Fail fast: the API must never run in production with a missing or weak secret.
if (!env.jwtSecret) {
  if (env.nodeEnv === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }
  env.jwtSecret = 'dev-only-secret-change-me';
}

module.exports = env;
