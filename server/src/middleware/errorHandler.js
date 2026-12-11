const mongoose = require('mongoose');
const env = require('../config/env');

// 404 for any route that no router matched.
function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

/**
 * Central error handler. Every error in the app ends up here, so responses
 * always have the same shape: { success: false, message, details? }.
 * Express knows this is an error handler because it takes 4 arguments.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let { details } = err;

  // Malformed JSON in the request body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }

  // Mongoose: invalid ObjectId, e.g. /api/applications/abc
  if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose: schema validation failed (a safety net behind Zod)
  if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  }

  // MongoDB: duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An account with this ${field} already exists`;
  }

  if (statusCode >= 500) {
    console.error(err);
    if (env.nodeEnv === 'production') message = 'Internal server error'; // don't leak internals
  }

  const body = { success: false, message };
  if (details) body.details = details;
  res.status(statusCode).json(body);
}

module.exports = { notFound, errorHandler };
