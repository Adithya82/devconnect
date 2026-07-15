import Message from '../models/Message.js';
import ProjectMember from '../models/ProjectMember.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

// @desc    Get direct messages between two users
// @route   GET /api/v1/chat/direct/:recipientId
// @access  Private
export const getDirectMessages = async (req, res, next) => {
  try {
    const { recipientId } = req.params;
    const userId = req.user._id;

    const messages = await Message.find({
      $or: [
        { sender: userId, recipient: recipientId },
        { sender: recipientId, recipient: userId }
      ],
      project: null // Filter out project chats
    })
    .populate('sender', 'name profilePicture')
    .populate('recipient', 'name profilePicture')
    .sort({ createdAt: 1 });

    sendSuccess(res, 200, 'Direct messages fetched.', messages);
  } catch (error) {
    next(error);
  }
};

// @desc    Get project group chats
// @route   GET /api/v1/chat/project/:projectId
// @access  Private
export const getProjectMessages = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user._id;

    // Verify membership
    const member = await ProjectMember.findOne({ project: projectId, user: userId, status: 'Approved' });
    if (!member) {
      return next(new AppError('You are not a member of this project workspace.', 403));
    }

    const messages = await Message.find({ project: projectId })
      .populate('sender', 'name profilePicture')
      .sort({ createdAt: 1 });

    sendSuccess(res, 200, 'Project chat messages fetched.', messages);
  } catch (error) {
    next(error);
  }
};

// @desc    Get list of recent chats with last message details
// @route   GET /api/v1/chat/recent
// @access  Private
export const getRecentChats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Find all direct messages involving current user
    const messages = await Message.find({
      $or: [{ sender: userId }, { recipient: userId }],
      project: null
    })
    .sort({ createdAt: -1 })
    .populate('sender', 'name profilePicture')
    .populate('recipient', 'name profilePicture');

    // Aggregate unique contacts
    const chatMap = new Map();
    for (const msg of messages) {
      const contact = msg.sender._id.toString() === userId.toString() ? msg.recipient : msg.sender;
      if (!contact) continue;
      
      const contactId = contact._id.toString();
      if (!chatMap.has(contactId)) {
        chatMap.set(contactId, {
          contact,
          lastMessage: msg.content,
          createdAt: msg.createdAt,
          senderId: msg.sender._id
        });
      }
    }

    const recentChats = Array.from(chatMap.values());
    sendSuccess(res, 200, 'Recent chats list retrieved.', recentChats);
  } catch (error) {
    next(error);
  }
};
