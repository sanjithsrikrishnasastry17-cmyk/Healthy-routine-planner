const mongoose = require('mongoose');
const { CATEGORIES, UNITS, ACTIVITIES, SESSION_TYPES } = require('./constants');

const dailyLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, enum: CATEGORIES },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // local calendar day (YYYY-MM-DD)
    // Normalised amount: sleep=hours, hydration=ml, movement=minutes, break=break minutes
    value: { type: Number, required: true, min: [0, 'Value cannot be negative'] },
    unit: { type: String, enum: Object.values(UNITS) },
    // sleep
    bedtime: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    wakeTime: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    // movement
    activity: { type: String, enum: ACTIVITIES },
    steps: { type: Number, min: 0, max: 200000 },
    // break
    sessionType: { type: String, enum: SESSION_TYPES },
    sessionMinutes: { type: Number, min: 0, max: 1440 },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

dailyLogSchema.index({ user: 1, date: 1, category: 1 });
dailyLogSchema.index({ user: 1, createdAt: -1 });

dailyLogSchema.pre('validate', function setUnit() {
  if (this.category) this.unit = UNITS[this.category];
});

dailyLogSchema.set('toJSON', {
  transform: (_d, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('DailyLog', dailyLogSchema);
