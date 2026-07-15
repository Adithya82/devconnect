import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

export const protect = async (req, res, next) => {
  try {
    let token;
    
    // Check if token exists in Authorization Header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return next(new AppError('You are not logged in. Please log in to get access.', 401));
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // Check if user still exists in DB
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return next(new AppError('The user belonging to this token no longer exists.', 401));
    }

    // Check if email is verified
    if (!currentUser.isVerified) {
      return next(new AppError('Please verify your email address to access this resource.', 403));
    }

    // Grant access to route
    req.user = currentUser;
    next();
  } catch (error) {
    next(new AppError('Authentication failed. Invalid token.', 401));
  }
};
