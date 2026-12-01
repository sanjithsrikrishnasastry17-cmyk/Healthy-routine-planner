require('dotenv').config();

const isProd = process.env.NODE_ENV === 'production';

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProd,
  PORT: parseInt(process.env.PORT, 10) || 5000,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/healthyroutine',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  COOKIE_SAMESITE: (process.env.COOKIE_SAMESITE || (isProd ? 'lax' : 'lax')).toLowerCase(),
  CLIENT_URL: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  SERVE_CLIENT: process.env.SERVE_CLIENT === 'true',
  AUTH_RATE_LIMIT: parseInt(process.env.AUTH_RATE_LIMIT, 10) || 100,
};

function validateEnv() {
  const problems = [];
  if (!env.JWT_SECRET) problems.push('JWT_SECRET is required (see backend/.env.example).');
  else if (env.JWT_SECRET.length < 16) problems.push('JWT_SECRET must be at least 16 characters.');
  if (!['lax', 'strict', 'none'].includes(env.COOKIE_SAMESITE)) {
    problems.push('COOKIE_SAMESITE must be one of: lax, strict, none.');
  }
  if (problems.length) {
    console.error('\nInvalid environment configuration:\n - ' + problems.join('\n - ') + '\n');
    process.exit(1);
  }
}

module.exports = { env, validateEnv };
