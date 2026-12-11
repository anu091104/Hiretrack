const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');

/**
 * Protects a route: expects "Authorization: Bearer <token>".
 * If the token is valid, the logged-in user is attached as req.user.
 */
async function protect(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(ApiError.unauthorized('Please log in to continue'));
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    const message = err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token';
    return next(ApiError.unauthorized(message));
  }

  // The user may have been deleted after the token was issued.
  const user = await User.findById(payload.sub);
  if (!user) return next(ApiError.unauthorized('User no longer exists'));

  req.user = user;
  return next();
}

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

module.exports = { protect, signToken };
