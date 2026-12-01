const CATEGORIES = ['sleep', 'hydration', 'movement', 'break'];
const UNITS = { sleep: 'hours', hydration: 'ml', movement: 'min', break: 'min' };
const MAX_DAILY = { sleep: 24, hydration: 20000, movement: 1440, break: 1440 };
const ACTIVITIES = ['walking', 'running', 'stretching', 'cycling', 'yoga', 'strength', 'swimming', 'other'];
const SESSION_TYPES = ['work', 'study'];
module.exports = { CATEGORIES, UNITS, MAX_DAILY, ACTIVITIES, SESSION_TYPES };
