// Wraps an async route handler so rejected promises reach the error middleware (no try/catch in every controller).
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

module.exports = asyncHandler;
