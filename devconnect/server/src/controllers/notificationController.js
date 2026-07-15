import Notification from '../models/Notification.js';
import { sendSuccess } from '../utils/apiResponse.js';
import AppError from '../utils/AppError.js';

// @desc    Get user notifications
// @route   GET /api/v1/notifications
// @access  Private
export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .populate('sender', 'name profilePicture')
      .populate('project', 'title')
      .populate('task', 'title')
      .sort({ createdAt: -1 });

    sendSuccess(res, 200, 'Notifications fetched successfully.', notifications);
  } catch (error) {
    next(error);
  }
};

// @desc    Mark specific notification as read
// @route   PUT /api/v1/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) {
      return next(new AppError('Notification not found.', 404));
    }

    if (notification.recipient.toString() !== req.user.id) {
      return next(new AppError('Unauthorized update action.', 403));
    }

    notification.isRead = true;
    await notification.save();

    sendSuccess(res, 200, 'Notification marked as read.', notification);
  } catch (error) {
    next(error);
  }
};

// @desc    Mark all user notifications as read
// @route   PUT /api/v1/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    sendSuccess(res, 200, 'All notifications marked as read.');
  } catch (error) {
    next(error);
  }
};
