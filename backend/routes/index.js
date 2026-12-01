const express = require('express');
const rateLimit = require('express-rate-limit');
const { env } = require('../config/env');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const v = require('../validators');
const auth = require('../controllers/authController');
const goals = require('../controllers/goalController');
const logs = require('../controllers/logController');
const reminders = require('../controllers/reminderController');
const analytics = require('../controllers/analyticsController');
const exporter = require('../controllers/exportController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: env.AUTH_RATE_LIMIT, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

// Auth
router.post('/auth/register', authLimiter, validate(v.registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(v.loginSchema), auth.login);
router.post('/auth/logout', auth.logout);
router.get('/auth/me', protect, auth.me);
router.put('/auth/me', protect, validate(v.profileSchema), auth.updateProfile);
router.put('/auth/password', protect, validate(v.passwordSchema), auth.changePassword);

// Everything below requires a signed-in user and only ever touches that user's data.
router.use(protect);

router.route('/goals').get(goals.list).post(validate(v.goalSchema), goals.create);
router.route('/goals/:id').put(validate(v.goalSchema), goals.update).delete(goals.remove);

router.route('/logs').get(validate(v.logQuerySchema, 'query'), logs.list).post(validate(v.logSchema), logs.create);
router.route('/logs/:id').get(logs.getOne).put(validate(v.logSchema), logs.update).delete(logs.remove);

router.get('/analytics/summary', validate(v.analyticsQuerySchema, 'query'), analytics.summary);
router.get('/analytics/weekly', validate(v.analyticsQuerySchema, 'query'), analytics.weekly);
router.get('/analytics/monthly', validate(v.analyticsQuerySchema, 'query'), analytics.monthly);

router.route('/reminders').get(reminders.list).post(validate(v.reminderSchema), reminders.create);
router.route('/reminders/:id').put(validate(v.reminderSchema), reminders.update).delete(reminders.remove);

router.get('/export/csv', validate(v.exportQuerySchema, 'query'), exporter.csv);

module.exports = router;
