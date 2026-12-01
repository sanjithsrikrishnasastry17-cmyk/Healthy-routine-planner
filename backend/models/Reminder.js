const mongoose = require('mongoose');

const reminderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Reminder title is required'], trim: true, minlength: 2, maxlength: 80 },
    type: { type: String, enum: ['break', 'hydration', 'sleep', 'movement', 'custom'], default: 'custom' },
    mode: { type: String, enum: ['interval', 'daily'], required: true },
    intervalMinutes: { type: Number, min: 5, max: 480, default: null }, // for mode=interval
    time: { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/, default: null }, // for mode=daily
    days: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6], validate: (a) => a.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) },
    message: { type: String, trim: true, maxlength: 140, default: '' },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

reminderSchema.pre('validate', function check() {
  if (this.mode === 'interval' && !this.intervalMinutes) this.invalidate('intervalMinutes', 'Interval (minutes) is required for interval reminders');
  if (this.mode === 'daily' && !this.time) this.invalidate('time', 'Time is required for daily reminders');
});

reminderSchema.set('toJSON', {
  transform: (_d, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Reminder', reminderSchema);
