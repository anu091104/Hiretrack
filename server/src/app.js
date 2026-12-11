const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const env = require('./config/env');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The Express app is built here and exported WITHOUT calling listen(),
// so tests can import it and send requests with Supertest.
const app = express();

// Hosts like Render put a proxy in front of the app. Trusting one hop lets the rate limiter
// see each visitor's real IP instead of the proxy's.
app.set('trust proxy', 1);
app.use(helmet()); // sensible security headers
app.use(cors({ origin: env.clientUrl.split(',') })); // only our React app may call the API from a browser
app.use(express.json({ limit: '100kb' })); // parse JSON bodies, reject huge payloads
if (env.nodeEnv === 'development') app.use(morgan('dev')); // request logging

app.get('/api/health', (req, res) => {
  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({ success: true, status: 'ok', db: dbStates[mongoose.connection.readyState] || 'unknown' });
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// These two must come last.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
