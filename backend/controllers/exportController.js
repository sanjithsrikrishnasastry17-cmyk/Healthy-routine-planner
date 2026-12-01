const DailyLog = require('../models/DailyLog');
const asyncHandler = require('../utils/asyncHandler');
const { toCSV } = require('../utils/csv');
const { requestToday } = require('../utils/dates');

const HEADERS = ['date', 'category', 'value', 'unit', 'activity', 'steps', 'bedtime', 'wake_time', 'session_type', 'session_minutes', 'note', 'logged_at'];

exports.csv = asyncHandler(async (req, res) => {
  const { from, to, category } = req.valid.query;
  const filter = { user: req.user._id };
  if (category) filter.category = category;
  if (from || to) filter.date = { ...(from && { $gte: from }), ...(to && { $lte: to }) };
  const logs = await DailyLog.find(filter).sort({ date: 1, createdAt: 1 }).lean();
  const rows = logs.map((l) => [l.date, l.category, l.value, l.unit, l.activity, l.steps, l.bedtime, l.wakeTime, l.sessionType, l.sessionMinutes, l.note, l.createdAt && new Date(l.createdAt).toISOString()]);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="healthyroutine-records-${requestToday(req)}.csv"`);
  res.send(toCSV(HEADERS, rows));
});
