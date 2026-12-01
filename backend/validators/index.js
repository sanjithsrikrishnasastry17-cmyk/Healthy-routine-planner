const { z } = require('zod');
const { isValidDateKey, MONTH_RE } = require('../utils/dates');
const { CATEGORIES, MAX_DAILY, ACTIVITIES, SESSION_TYPES } = require('../models/constants');

const dateKey = z.string({ error: 'Date is required' }).refine(isValidDateKey, 'Date must be a valid date in YYYY-MM-DD format');
const timeStr = (label) => z.string({ error: `${label} is required` }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, `${label} must be a valid time (HH:mm)`);
const note = z.string().trim().max(200, 'Note must be 200 characters or fewer').optional().default('');
const num = (label) => z.number({ error: `${label} must be a number` }).finite(`${label} must be a number`);

// ---------- auth ----------
const email = z.string({ error: 'Email is required' }).trim().toLowerCase().pipe(z.email('Please enter a valid email address'));
const password = z.string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be 72 characters or fewer')
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/\d/, 'Password must contain at least one number');

const registerSchema = z.object({
  name: z.string({ error: 'Name is required' }).trim().min(2, 'Name must be at least 2 characters').max(60, 'Name must be 60 characters or fewer'),
  email,
  password,
});
const loginSchema = z.object({ email, password: z.string({ error: 'Password is required' }).min(1, 'Password is required') });

const optNum = (min, max, label) => z.number({ error: `${label} must be a number` }).min(min, `${label} must be at least ${min}`).max(max, `${label} must be at most ${max}`).nullable();

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name must be 60 characters or fewer').optional(),
  bio: z.string().trim().max(200, 'Bio must be 200 characters or fewer').optional(),
  email: email.optional(),
  preferences: z.object({
    theme: z.enum(['light', 'dark']).optional(),
    quickAddAmounts: z.array(z.number().int().min(1).max(5000)).min(1).max(5).optional(),
    streakThreshold: z.union([z.literal(50), z.literal(75), z.literal(100)]).optional(),
  }).optional(),
  defaults: z.object({
    sleepHours: optNum(0.5, 24, 'Sleep hours').optional(),
    hydrationMl: optNum(1, 20000, 'Hydration').optional(),
    movementMinutes: optNum(1, 1440, 'Movement minutes').optional(),
    breakMinutes: optNum(1, 1440, 'Break minutes').optional(),
  }).optional(),
});
const passwordSchema = z.object({
  currentPassword: z.string({ error: 'Current password is required' }).min(1, 'Current password is required'),
  newPassword: password,
});

// ---------- goals ----------
const goalBase = z.object({
  title: z.string({ error: 'Goal title is required' }).trim().min(2, 'Title must be at least 2 characters').max(80, 'Title must be 80 characters or fewer'),
  category: z.enum(CATEGORIES, { error: 'Category must be sleep, hydration, movement or break' }),
  dailyTarget: num('Daily target').positive('Daily target must be greater than 0'),
  weeklyTarget: num('Weekly target').positive('Weekly target must be greater than 0').nullable().optional(),
  startDate: dateKey.optional(),
  active: z.boolean().optional(),
  note: z.string().trim().max(200).optional(),
});
const goalSchema = goalBase.superRefine((g, ctx) => {
  if (g.category && g.dailyTarget > MAX_DAILY[g.category]) {
    ctx.addIssue({ code: 'custom', path: ['dailyTarget'], message: `Daily target cannot exceed ${MAX_DAILY[g.category]} for ${g.category}` });
  }
  if (g.category && g.weeklyTarget && g.weeklyTarget > MAX_DAILY[g.category] * 7) {
    ctx.addIssue({ code: 'custom', path: ['weeklyTarget'], message: 'Weekly target is unrealistically high' });
  }
});

// ---------- logs ----------
const logBase = { date: dateKey, note };
const logSchema = z.discriminatedUnion('category', [
  z.object({ ...logBase, category: z.literal('sleep'), bedtime: timeStr('Bedtime'), wakeTime: timeStr('Wake time') }),
  z.object({ ...logBase, category: z.literal('hydration'), amount: num('Amount').int('Amount must be a whole number of ml').min(1, 'Amount must be at least 1 ml').max(5000, 'Amount cannot exceed 5000 ml per entry') }),
  z.object({
    ...logBase, category: z.literal('movement'),
    activity: z.enum(ACTIVITIES, { error: `Activity must be one of: ${ACTIVITIES.join(', ')}` }),
    duration: num('Duration').min(1, 'Duration must be at least 1 minute').max(1440, 'Duration cannot exceed 1440 minutes'),
    steps: num('Steps').int('Steps must be a whole number').min(0, 'Steps cannot be negative').max(200000, 'Steps value is too large').nullable().optional(),
  }),
  z.object({
    ...logBase, category: z.literal('break'),
    sessionType: z.enum(SESSION_TYPES, { error: 'Session type must be work or study' }),
    sessionMinutes: num('Session length').min(1, 'Session length must be at least 1 minute').max(1440, 'Session length cannot exceed 1440 minutes'),
    breakMinutes: num('Break length').min(1, 'Break length must be at least 1 minute').max(1440, 'Break length cannot exceed 1440 minutes'),
  }),
], { error: 'Category must be sleep, hydration, movement or break' });

const logQuerySchema = z.object({
  category: z.enum(CATEGORIES).optional(),
  from: dateKey.optional(),
  to: dateKey.optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(25),
  sort: z.enum(['asc', 'desc']).default('desc'),
}).refine((q) => !q.from || !q.to || q.from <= q.to, { message: 'from must be on or before to', path: ['from'] });

// ---------- reminders ----------
const reminderSchema = z.object({
  title: z.string({ error: 'Title is required' }).trim().min(2, 'Title must be at least 2 characters').max(80),
  type: z.enum(['break', 'hydration', 'sleep', 'movement', 'custom']).default('custom'),
  mode: z.enum(['interval', 'daily'], { error: 'Mode must be interval or daily' }),
  intervalMinutes: z.number().int().min(5, 'Interval must be at least 5 minutes').max(480, 'Interval cannot exceed 480 minutes').nullable().optional(),
  time: timeStr('Time').nullable().optional(),
  days: z.array(z.number().int().min(0).max(6)).min(1, 'Select at least one day').max(7).optional(),
  message: z.string().trim().max(140).optional(),
  enabled: z.boolean().optional(),
}).superRefine((r, ctx) => {
  if (r.mode === 'interval' && !r.intervalMinutes) ctx.addIssue({ code: 'custom', path: ['intervalMinutes'], message: 'Interval (minutes) is required' });
  if (r.mode === 'daily' && !r.time) ctx.addIssue({ code: 'custom', path: ['time'], message: 'Time is required' });
});

// ---------- analytics / export ----------
const monthKey = z.string().regex(MONTH_RE, 'Month must be in YYYY-MM format').refine((m) => isValidDateKey(`${m}-01`), 'Invalid month');
const analyticsQuerySchema = z.object({
  range: z.enum(['day', 'week', 'month', 'last7', 'last30']).default('week'),
  date: dateKey.optional(),
  month: monthKey.optional(),
  weeks: z.coerce.number().int().min(2).max(26).default(8),
  months: z.coerce.number().int().min(2).max(12).default(6),
});
const exportQuerySchema = z.object({
  from: dateKey.optional(),
  to: dateKey.optional(),
  category: z.enum(CATEGORIES).optional(),
});

module.exports = {
  registerSchema, loginSchema, profileSchema, passwordSchema, goalSchema, logSchema,
  logQuerySchema, reminderSchema, analyticsQuerySchema, exportQuerySchema,
};
