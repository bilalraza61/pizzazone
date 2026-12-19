const config = require('../config/env');

// Central error handler (Chain of Responsibility end-point): maps every error type to one JSON shape.
const errorHandler = (err, req, res, next) => {
  let statusCode = err.status || err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message || 'Internal Server Error';

  // Malformed / oversized request bodies from express.json()
  if (err.type === 'entity.parse.failed') message = 'Malformed JSON body';
  if (err.type === 'entity.too.large') message = 'Request body is too large';

  // Mongoose bad ObjectId
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 404;
    message = 'Resource not found';
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue || {})[0];
    message = field === 'email' ? 'An account with that email already exists' : 'Duplicate value';
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired, please log in again';
  }

  // Never leak internal error details to clients
  if (statusCode >= 500) {
    console.error(err);
    if (!config.isDev) message = 'Something went wrong, please try again';
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(config.isDev && statusCode >= 500 && { stack: err.stack }),
  });
};

module.exports = errorHandler;
