const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

module.exports = (_req, _res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return next(new ApiError(503, 'The database is temporarily unavailable. Please try again shortly.'));
  }
  return next();
};
