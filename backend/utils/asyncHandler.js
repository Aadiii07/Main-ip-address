/**
 * Wraps async route handlers so errors reach Express error middleware.
 * Prevents unhandled rejections and Express 5 async edge cases.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
