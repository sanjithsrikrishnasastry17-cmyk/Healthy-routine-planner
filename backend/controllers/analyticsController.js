const asyncHandler = require('../utils/asyncHandler');
const { requestToday } = require('../utils/dates');
const svc = require('../services/analyticsService');

exports.summary = asyncHandler(async (req, res) => {
  const { range, date, month } = req.valid.query;
  res.json({ data: await svc.getSummary(req.user, { range, date, month }, requestToday(req)) });
});
exports.weekly = asyncHandler(async (req, res) => {
  const { date, weeks } = req.valid.query;
  res.json({ data: await svc.getWeekly(req.user, { date, weeks }, requestToday(req)) });
});
exports.monthly = asyncHandler(async (req, res) => {
  const { month, months } = req.valid.query;
  res.json({ data: await svc.getMonthly(req.user, { month, months }, requestToday(req)) });
});
