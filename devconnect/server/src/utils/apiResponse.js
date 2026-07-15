export const sendSuccess = (res, statusCode, message, data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

export const sendError = (res, statusCode, error, stack = null) => {
  const response = {
    success: false,
    error: typeof error === 'string' ? error : error.message || 'Something went wrong'
  };

  if (process.env.NODE_ENV === 'development' && stack) {
    response.stack = stack;
  }

  return res.status(statusCode).json(response);
};
