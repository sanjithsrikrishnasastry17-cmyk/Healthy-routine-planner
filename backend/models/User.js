const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email address'],
    },
    password: { type: String, required: true, select: false },
    bio: { type: String, trim: true, maxlength: 200, default: '' },
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      quickAddAmounts: {
        type: [Number], default: [150, 250, 500],
        validate: { validator: (a) => a.length >= 1 && a.length <= 5 && a.every((n) => n > 0 && n <= 5000), message: 'Quick-add amounts must be 1–5 values between 1 and 5000 ml' },
      },
      streakThreshold: { type: Number, enum: [50, 75, 100], default: 100 },
    },
    // Optional personal starting points the user may apply as goals. Never pre-filled.
    defaults: {
      sleepHours: { type: Number, min: 0.5, max: 24, default: null },
      hydrationMl: { type: Number, min: 1, max: 20000, default: null },
      movementMinutes: { type: Number, min: 1, max: 1440, default: null },
      breakMinutes: { type: Number, min: 1, max: 1440, default: null },
    },
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    delete ret.__v;
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
