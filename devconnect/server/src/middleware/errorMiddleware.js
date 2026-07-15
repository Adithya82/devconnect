import AppError from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Handle Mongoose CastError (e.g., invalid ObjectId)
  if (err.name === 'CastError') {
    err = new AppError(`Invalid value for path: ${err.path}`, 400);
  }

  // Handle Mongoose Validation Error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((el) => el.message);
    err = new AppError(`Validation failed: ${messages.join(', ')}`, 400);
  }

  // Handle Mongo Duplicate Key Error (code 11000)
  if (err.code === 11000) {
    const key = Object.keys(err.keyValue)[0];
    const val = err.keyValue[key];
    err = new AppError(`Duplicate field value: '${val}'. Please use another ${key}.`, 400);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    err = new AppError('Invalid token. Please log in again.', 401);
  }
  if (err.name === 'TokenExpiredError') {
    err = new AppError('Token expired. Please log in again.', 401);
  }

  sendError(res, err.statusCode, err.message, err.stack);
};

export default errorHandler;
