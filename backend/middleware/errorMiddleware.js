const { sendError } = require('../utils/response');

/**
 * Middleware to handle 404 (Not Found) routes
 */
const notFound = (req, res, next) => {
  const error = new Error(`API endpoint not found: ${req.originalUrl}`);
  res.status(404);
  next(error);
};

/**
 * Global Express error handling middleware
 */
const errorHandler = (err, req, res, next) => {
  // If the headers have already been sent, delegate to the default Express error handler
  if (res.headersSent) {
    return next(err);
  }

  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  if (err.status) {
    statusCode = err.status;
  }

  let message = err.message || 'Internal Server Error';
  let errors = null;

  // Log full stack trace in development
  if (process.env.NODE_ENV === 'development') {
    console.error('--- ERROR DETAIL ---');
    console.error(err);
  }

  // Handle Mongoose CastError (invalid ObjectId format)
  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
    message = 'Resource not found: invalid ID format';
  }

  // Handle Mongoose Duplicate Key Error (e.g. unique index violation)
  if (err.code === 11000) {
    statusCode = 400;
    const field = Object.keys(err.keyValue)[0];
    message = `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`;
  }

  // Handle Mongoose Validation Errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Database validation failed';
    errors = Object.values(err.errors).map(val => ({
      path: val.path,
      message: val.message
    }));
  }

  // Handle JSON Web Token Errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Not authorized, invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Not authorized, token expired';
  }

  return sendError(res, message, statusCode, errors);
};

module.exports = {
  notFound,
  errorHandler
};
