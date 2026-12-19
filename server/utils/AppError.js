// Operational error with an HTTP status. Throw it anywhere; the central error handler formats the response.
class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }

  static badRequest(msg) { return new AppError(msg, 400); }
  static unauthorized(msg = 'Not authorized') { return new AppError(msg, 401); }
  static forbidden(msg = 'Access denied') { return new AppError(msg, 403); }
  static notFound(msg = 'Resource not found') { return new AppError(msg, 404); }
}

module.exports = AppError;
