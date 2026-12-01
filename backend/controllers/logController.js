const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { DailyLog, toDocFields, assertDateAllowed, withProgress } = require('../services/logService');

async function findOwned(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid log id');
  const log = await DailyLog.findOne({ _id: req.params.id, user: req.user._id });
  if (!log) throw ApiError.notFound('Log entry not found');
  return log;
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.list = asyncHandler(async (req, res) => {
  const { category, from, to, q, page, limit, sort } = req.valid.query;
  const filter = { user: req.user._id };
  if (category) filter.category = category;
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ note: rx }, { activity: rx }, { sessionType: rx }, { category: rx }, { date: rx }];
  }
  const dir = sort === 'asc' ? 1 : -1;
  const [data, total] = await Promise.all([
    DailyLog.find(filter).sort({ date: dir, createdAt: dir }).skip((page - 1) * limit).limit(limit),
    DailyLog.countDocuments(filter),
  ]);
  res.json({ data, pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) } });
});

exports.getOne = asyncHandler(async (req, res) => {
  res.json({ data: await findOwned(req) });
});

exports.create = asyncHandler(async (req, res) => {
  const input = req.valid.body;
  assertDateAllowed(input.date, req);
  const fields = toDocFields(input);
  const { result, progress } = await withProgress(req.user, input.date, () => DailyLog.create({ ...fields, user: req.user._id }));
  res.status(201).json({ data: result, progress });
});

exports.update = asyncHandler(async (req, res) => {
  const log = await findOwned(req);
  const input = req.valid.body;
  if (input.category !== log.category) throw ApiError.badRequest('A log entry\'s category cannot be changed. Delete it and add a new one.');
  assertDateAllowed(input.date, req);
  const fields = toDocFields(input);
  const oldDate = log.date;
  const { result, progress } = await withProgress(req.user, input.date, async () => {
    // clear optional fields that may no longer apply
    log.set({ steps: undefined, bedtime: undefined, wakeTime: undefined, activity: undefined, sessionType: undefined, sessionMinutes: undefined });
    log.set(fields);
    return log.save();
  });
  res.json({ data: result, progress: { ...progress, previousDate: oldDate } });
});

exports.remove = asyncHandler(async (req, res) => {
  const log = await findOwned(req);
  await log.deleteOne();
  res.json({ message: 'Log entry deleted' });
});
