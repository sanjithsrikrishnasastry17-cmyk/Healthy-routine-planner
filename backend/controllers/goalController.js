const mongoose = require('mongoose');
const Goal = require('../models/Goal');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { requestToday } = require('../utils/dates');

const MAX_GOALS = 50;

async function findOwned(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid goal id');
  const goal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
  if (!goal) throw ApiError.notFound('Goal not found');
  return goal;
}

exports.list = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.category) filter.category = String(req.query.category);
  if (req.query.active === 'true') filter.active = true;
  if (req.query.active === 'false') filter.active = false;
  const goals = await Goal.find(filter).sort({ category: 1, createdAt: 1 });
  res.json({ data: goals });
});

exports.create = asyncHandler(async (req, res) => {
  if ((await Goal.countDocuments({ user: req.user._id })) >= MAX_GOALS) throw ApiError.badRequest(`You can have up to ${MAX_GOALS} goals.`);
  const input = req.valid.body;
  const goal = await Goal.create({ ...input, startDate: input.startDate || requestToday(req), user: req.user._id });
  res.status(201).json({ data: goal });
});

exports.update = asyncHandler(async (req, res) => {
  const goal = await findOwned(req);
  const input = req.valid.body;
  goal.set({ ...input, weeklyTarget: input.weeklyTarget ?? null });
  await goal.save();
  res.json({ data: goal });
});

exports.remove = asyncHandler(async (req, res) => {
  const goal = await findOwned(req);
  await goal.deleteOne();
  res.json({ message: 'Goal deleted' });
});
