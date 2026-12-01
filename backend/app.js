const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { env } = require('./config/env');
const requireDb = require('./middleware/requireDb');
const { notFound, errorHandler } = require('./middleware/error');
const routes = require('./routes');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { 'img-src': ["'self'", 'data:'], 'connect-src': ["'self'"] },
    },
  }));
  app.use(cors({
    origin: (origin, cb) => (!origin || env.CLIENT_URL.includes(origin) ? cb(null, true) : cb(null, false)),
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Client-Date'],
    exposedHeaders: ['Content-Disposition'],
  }));
  app.use(compression());
  if (env.NODE_ENV !== 'test') app.use(morgan(env.isProd ? 'combined' : 'dev'));
  app.use(express.json({ limit: '50kb' }));
  app.use(cookieParser());

  app.get('/api/health', (_req, res) => {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const db = states[mongoose.connection.readyState] || 'unknown';
    res.status(db === 'connected' ? 200 : 503).json({ status: db === 'connected' ? 'ok' : 'degraded', database: db, uptime: Math.round(process.uptime()) });
  });

  app.use('/api', requireDb, routes);
  app.use('/api', notFound);

  // Optionally serve the built React app (single-service deployment)
  const dist = path.join(__dirname, '..', 'frontend', 'dist');
  if (env.SERVE_CLIENT && fs.existsSync(dist)) {
    app.use(express.static(dist, { maxAge: '1h', index: false }));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
