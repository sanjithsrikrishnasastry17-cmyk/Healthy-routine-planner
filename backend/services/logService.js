const DailyLog = require('../models/DailyLog');
const ApiError = require('../utils/ApiError');
const { addDays, requestToday } = require('../utils/dates');
const { dayGoalStatus } = require('./analyticsService');

const toMin = (t) => parseInt(t.slice(0, 2), 10) * 60 + parseInt(t.slice(3), 10);

/** Convert validated input into the stored document fields (and compute derived values). */
function toDocFields(input) {
  const base = { category: input.category, date: input.date, note: input.note || '' };
  switch (input.category) {
    case 'sleep': {
      const mins = (toMin(input.wakeTime) - toMin(input.bedtime) + 1440) % 1440;
      if (mins === 0) throw ApiError.badRequest('Bedtime and wake time cannot be the same.', [{ field: 'wakeTime', message: 'Wake time must differ from bedtime' }]);
      return { ...base, bedtime: input.bedtime, wakeTime: input.wakeTime, value: Math.round((mins / 60) * 100) / 100 };
    }
    case 'hydration':
      return { ...base, value: input.amount };
    case 'movement':
      return { ...base, activity: input.activity, value: input.duration, steps: input.steps ?? undefined };
    case 'break':
      return { ...base, sessionType: input.sessionType, sessionMinutes: input.sessionMinutes, value: input.breakMinutes };
    default:
      throw ApiError.badRequest('Unknown category');
  }
}

function assertDateAllowed(date, req) {
  if (date > addDays(requestToday(req), 1)) {
    throw ApiError.badRequest('Entries cannot be logged for future dates.', [{ field: 'date', message: 'Date cannot be in the future' }]);
  }
}

/** Run a mutation and report which goals became newly complete for the affected day. */
async function withProgress(user, date, mutate) {
  const before = await dayGoalStatus(user, date);
  const result = await mutate();
  const after = await dayGoalStatus(user, date);
  const was = new Map(before.goals.map((g) => [g.goalId, g.met]));
  const newlyCompleted = after.goals.filter((g) => g.met && !was.get(g.goalId)).map((g) => ({ goalId: g.goalId, title: g.title, category: g.category }));
  return { result, progress: { date, completion: after.completion, newlyCompleted } };
}

module.exports = { toDocFields, assertDateAllowed, withProgress, DailyLog };
