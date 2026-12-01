const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { env } = require('../config/env');

const COOKIE_NAME = 'hr_token';

function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd || env.COOKIE_SAMESITE === 'none',
    sameSite: env.COOKIE_SAMESITE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

function setAuthCookie(res, token) {
  res.cookie(COOKIE_NAME, token, cookieOptions());
}
function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
}

const protect = asyncHandler(async (req, _res, next) => {
  let token = null;
  let fromCookie = false;
  const header = req.get('authorization');
  if (header && header.startsWith('Bearer ')) token = header.slice(7).trim();
  else if (req.cookies && req.cookies[COOKIE_NAME]) {
    token = req.cookies[COOKIE_NAME];
    fromCookie = true;
  }
  if (!token) throw ApiError.unauthorized('Please sign in to continue.');

  // CSRF defence for cookie-authenticated writes: browsers cannot add this header cross-site without CORS approval.
  if (fromCookie && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    if (req.get('x-requested-with') !== 'XMLHttpRequest') {
      throw ApiError.forbidden('Missing required request header.');
    }
  }

  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET);
  } catch (e) {
    throw ApiError.unauthorized(e.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid session. Please sign in again.');
  }
  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Account no longer exists.');
  req.user = user;
  next();
});

module.exports = { protect, signToken, setAuthCookie, clearAuthCookie, COOKIE_NAME };
