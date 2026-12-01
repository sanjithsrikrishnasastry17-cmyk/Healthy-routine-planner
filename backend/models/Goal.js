const mongoose = require('mongoose');
const { CATEGORIES, UNITS, MAX_DAILY } = require('./constants');

const goalSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: [true, 'Goal title is required'], trim: true, minlength: 2, maxlength: 80 },
    category: { type: String, required: true, enum: CATEGORIES },
    unit: { type: String, enum: Object.values(UNITS) },
    dailyTarget: { type: Number, required: [true, 'Daily target is required'], min: [0.01, 'Daily target must be greater than 0'] },
    weeklyTarget: { type: Number, min: [0.01, 'Weekly target must be greater than 0'], default: null },
    startDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    active: { type: Boolean, default: true },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

goalSchema.index({ user: 1, category: 1, active: 1 });

goalSchema.pre('validate', function setUnit() {
  if (this.category) this.unit = UNITS[this.category];
  if (this.category && this.dailyTarget > MAX_DAILY[this.category]) {
    this.invalidate('dailyTarget', `Daily target cannot exceed ${MAX_DAILY[this.category]} ${UNITS[this.category]}`);
  }
});

goalSchema.set('toJSON', {
  transform: (_d, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Goal', goalSchema);
