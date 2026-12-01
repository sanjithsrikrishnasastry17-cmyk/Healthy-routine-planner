const mongoose = require('mongoose');
const Reminder = require('../models/Reminder');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const MAX_REMINDERS = 20;
async function findOwned(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid reminder id');
  const r = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!r) throw ApiError.notFound('Reminder not found');
  return r;
}
const normalise = (i) => ({
  ...i,
  intervalMinutes: i.mode === 'interval' ? i.intervalMinutes : null,
  time: i.mode === 'daily' ? i.time : null,
});

exports.list = asyncHandler(async (req, res) => {
  res.json({ data: await Reminder.find({ user: req.user._id }).sort({ createdAt: 1 }) });
});
exports.create = asyncHandler(async (req, res) => {
  if ((await Reminder.countDocuments({ user: req.user._id })) >= MAX_REMINDERS) throw ApiError.badRequest(`You can have up to ${MAX_REMINDERS} reminders.`);
  const r = await Reminder.create({ ...normalise(req.valid.body), user: req.user._id });
  res.status(201).json({ data: r });
});
exports.update = asyncHandler(async (req, res) => {
  const r = await findOwned(req);
  r.set(normalise(req.valid.body));
  await r.save();
  res.json({ data: r });
});
exports.remove = asyncHandler(async (req, res) => {
  const r = await findOwned(req);
  await r.deleteOne();
  res.json({ message: 'Reminder deleted' });
});
