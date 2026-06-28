/**
 * Sends a successful JSON response.
 * @param {Object} res - Express response object.
 * @param {string} message - Success message.
 * @param {Object} [data={}] - Response data payload.
 * @param {number} [statusCode=200] - HTTP status code.
 */
const sendSuccess = (res, message, data = {}, statusCode = 200) => {
  return res.status(statusCode).json({
    status: 'success',
    message,
    data
  });
};

/**
 * Sends an error JSON response.
 * @param {Object} res - Express response object.
 * @param {string} message - Error message details.
 * @param {number} [statusCode=500] - HTTP status code.
 * @param {Object|Array} [errors=null] - Specific field validation errors.
 */
const sendError = (res, message, statusCode = 500, errors = null) => {
  const response = {
    status: 'error',
    message
  };
  if (errors) {
    response.errors = errors;
  }
  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendError
};
