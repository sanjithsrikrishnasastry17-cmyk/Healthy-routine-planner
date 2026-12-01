const bcrypt = require('bcrypt');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/auth');

const SALT_ROUNDS = 12;
// Pre-computed hash so login takes similar time whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

function respondWithSession(res, user, status = 200) {
  const token = signToken(user._id);
  setAuthCookie(res, token);
  res.status(status).json({ data: { user: user.toJSON(), token } });
}

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.valid.body;
  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists.');
  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({ name, email, password: hash });
  respondWithSession(res, user, 201);
});

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.valid.body;
  const user = await User.findOne({ email }).select('+password');
  const ok = await bcrypt.compare(password, user ? user.password : DUMMY_HASH);
  if (!user || !ok) throw ApiError.unauthorized('Incorrect email or password.');
  respondWithSession(res, user);
});

exports.logout = (_req, res) => {
  clearAuthCookie(res);
  res.json({ message: 'Signed out' });
};

exports.me = (req, res) => res.json({ data: { user: req.user.toJSON() } });

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, email, preferences, defaults } = req.valid.body;
  const user = req.user;
  if (email && email !== user.email) {
    if (await User.exists({ email, _id: { $ne: user._id } })) throw ApiError.conflict('An account with this email already exists.');
    user.email = email;
  }
  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (preferences) Object.entries(preferences).forEach(([k, v]) => { user.preferences[k] = v; });
  if (defaults) Object.entries(defaults).forEach(([k, v]) => { user.defaults[k] = v; });
  await user.save();
  res.json({ data: { user: user.toJSON() } });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.valid.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    throw ApiError.badRequest('Current password is incorrect.', [{ field: 'currentPassword', message: 'Current password is incorrect' }]);
  }
  user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();
  res.json({ message: 'Password updated' });
});
