const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../middleware/auth');

// Express 5 forwards errors from async handlers to the error handler automatically,
// so these functions don't need try/catch blocks.

// POST /api/auth/register
async function register(req, res) {
  const { name, email, password } = req.validated.body;

  const exists = await User.exists({ email });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  const user = await User.create({ name, email, password });
  res.status(201).json({ success: true, token: signToken(user._id), user: user.toPublicJSON() });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.validated.body;

  // password has select:false on the schema, so ask for it explicitly here
  const user = await User.findOne({ email }).select('+password');

  // Same message for "no such user" and "wrong password" so attackers can't probe which emails exist.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  res.json({ success: true, token: signToken(user._id), user: user.toPublicJSON() });
}

// GET /api/auth/me
async function me(req, res) {
  res.json({ success: true, user: req.user.toPublicJSON() });
}

module.exports = { register, login, me };
