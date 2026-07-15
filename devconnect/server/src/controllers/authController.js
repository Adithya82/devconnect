import crypto from 'crypto';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { sendVerificationEmail, sendResetPasswordEmail } from '../services/emailService.js';
import { generateAccessToken, generateRefreshToken, sendRefreshTokenCookie } from '../utils/generateToken.js';
import jwt from 'jsonwebtoken';

// @desc    Register a new developer
// @route   POST /api/v1/auth/register
// @access  Public
export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return next(new AppError('A developer with this email address already exists.', 400));
    }

    // Create verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    // Create developer
    const user = await User.create({
      name,
      email,
      password,
      verificationToken,
      verificationTokenExpires,
      isVerified: process.env.NODE_ENV === 'development'
    });

    // Send email
    try {
      await sendVerificationEmail(user.email, user.name, verificationToken);
    } catch (err) {
      console.error(`Error sending email: ${err.message}`);
      // Don't fail registration if mail fails in dev, but log it
    }

    sendSuccess(res, 201, 'Verification email sent. Please activate your account.');
  } catch (error) {
    next(error);
  }
};

// @desc    Verify email address
// @route   GET /api/v1/auth/verify-email/:token
// @access  Public
export const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.params;

    const user = await User.findOne({
      verificationToken: token,
      verificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return next(new AppError('Verification link is invalid or has expired.', 400));
    }

    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    sendSuccess(res, 200, 'Email verified successfully. You can now log in.');
  } catch (error) {
    next(error);
  }
};

// @desc    Log in developer
// @route   POST /api/v1/auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return next(new AppError('Invalid credentials.', 401));
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return next(new AppError('Invalid credentials.', 401));
    }

    if (!user.isVerified) {
      return next(new AppError('Please verify your email address before logging in.', 403));
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    sendRefreshTokenCookie(res, refreshToken);

    sendSuccess(res, 200, 'Logged in successfully.', {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Refresh access token
// @route   POST /api/v1/auth/refresh-token
// @access  Public
export const refreshAccessToken = async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return next(new AppError('Refresh token not provided.', 401));
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      return next(new AppError('Invalid or expired refresh token. Please log in again.', 401));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError('Developer no longer exists.', 401));
    }

    const accessToken = generateAccessToken(user._id);

    sendSuccess(res, 200, 'Token refreshed.', { accessToken });
  } catch (error) {
    next(error);
  }
};

// @desc    Log out developer
// @route   POST /api/v1/auth/logout
// @access  Private
export const logout = async (req, res, next) => {
  try {
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });
    sendSuccess(res, 200, 'Logged out successfully.');
  } catch (error) {
    next(error);
  }
};

// @desc    Request password recovery
// @route   POST /api/v1/auth/forgot-password
// @access  Public
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return next(new AppError('A developer with this email address does not exist.', 404));
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
    await user.save();

    try {
      await sendResetPasswordEmail(user.email, user.name, resetToken);
    } catch (err) {
      console.error(`Error sending reset password email: ${err.message}`);
    }

    sendSuccess(res, 200, 'Password recovery link sent to your email address.');
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password
// @route   POST /api/v1/auth/reset-password/:token
// @access  Public
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!user) {
      return next(new AppError('Password recovery link is invalid or has expired.', 400));
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    sendSuccess(res, 200, 'Password reset successful. You can now log in.');
  } catch (error) {
    next(error);
  }
};

// @desc    Google Social Authentication
// @route   POST /api/v1/auth/google
// @access  Public
export const googleLogin = async (req, res, next) => {
  try {
    const { email, name, googleId, profilePicture } = req.body;

    if (!email || !googleId) {
      return next(new AppError('Invalid Google Auth payload.', 400));
    }

    let user = await User.findOne({ email });

    if (user) {
      // Connect Google account if not linked
      if (!user.googleId) {
        user.googleId = googleId;
        user.isVerified = true; // Auto-verify linked social log-ins
        if (!user.profilePicture) user.profilePicture = profilePicture;
        await user.save();
      }
    } else {
      // Create user
      user = await User.create({
        name,
        email,
        googleId,
        profilePicture: profilePicture || '',
        isVerified: true, // Social signups are automatically verified
      });
    }

    const accessToken = generateAccessToken(user._id);
    const refreshToken = generateRefreshToken(user._id);

    sendRefreshTokenCookie(res, refreshToken);

    sendSuccess(res, 200, 'Authenticated via Google successfully.', {
      accessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture
      }
    });
  } catch (error) {
    next(error);
  }
};
