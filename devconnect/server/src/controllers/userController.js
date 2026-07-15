import User from '../models/User.js';
import Skill from '../models/Skill.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadToCloudinary } from '../config/cloudinary.js';

// @desc    Get current user profile
// @route   GET /api/v1/users/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).populate('skills');
    if (!user) {
      return next(new AppError('User not found.', 404));
    }
    sendSuccess(res, 200, 'Current profile fetched.', user);
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile info
// @route   PUT /api/v1/users/me
// @access  Private
export const updateMe = async (req, res, next) => {
  try {
    const { name, bio, experience, education, portfolioLinks, githubProfile, socialLinks } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    if (name) user.name = name;
    if (bio !== undefined) user.bio = bio;
    if (experience !== undefined) user.experience = experience;
    if (education !== undefined) user.education = education;
    if (portfolioLinks !== undefined) user.portfolioLinks = portfolioLinks;
    if (githubProfile !== undefined) user.githubProfile = githubProfile;
    if (socialLinks !== undefined) user.socialLinks = socialLinks;

    await user.save();
    const updatedUser = await User.findById(user._id).populate('skills');

    sendSuccess(res, 200, 'Profile details updated.', updatedUser);
  } catch (error) {
    next(error);
  }
};

// @desc    Update developer skills list
// @route   PUT /api/v1/users/me/skills
// @access  Private
export const updateSkills = async (req, res, next) => {
  try {
    const { skills } = req.body; // Array of Skill ObjectIds or names

    if (!Array.isArray(skills)) {
      return next(new AppError('Skills must be an array of skill IDs or names.', 400));
    }

    // Resolve skill IDs
    const skillIds = [];
    for (const skillItem of skills) {
      let skillObj;
      // If it looks like a Mongo ID
      if (skillItem.match(/^[0-9a-fA-F]{24}$/)) {
        skillObj = await Skill.findById(skillItem);
      } else {
        // Find by name case-insensitive, or create on-the-fly
        skillObj = await Skill.findOne({ name: { $regex: new RegExp(`^${skillItem}$`, 'i') } });
        if (!skillObj) {
          skillObj = await Skill.create({ name: skillItem, category: 'Other' });
        }
      }
      if (skillObj) {
        skillIds.push(skillObj._id);
      }
    }

    const user = await User.findById(req.user.id);
    user.skills = skillIds;
    await user.save();

    const updatedUser = await User.findById(user._id).populate('skills');
    sendSuccess(res, 200, 'Skills list updated successfully.', updatedUser);
  } catch (error) {
    next(error);
  }
};

// @desc    Upload profile picture
// @route   POST /api/v1/users/me/avatar
// @access  Private
export const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please provide an image file.', 400));
    }

    const result = await uploadToCloudinary(req.file.buffer, 'avatars', `${req.user._id}_avatar`);
    
    const user = await User.findById(req.user.id);
    user.profilePicture = result.url;
    await user.save();

    sendSuccess(res, 200, 'Profile picture uploaded.', { profilePicture: user.profilePicture });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload developer resume
// @route   POST /api/v1/users/me/resume
// @access  Private
export const uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please provide a document file.', 400));
    }

    const result = await uploadToCloudinary(req.file.buffer, 'resumes', `${req.user._id}_resume`);

    const user = await User.findById(req.user.id);
    user.resumeUrl = result.url;
    await user.save();

    sendSuccess(res, 200, 'Resume uploaded successfully.', { resumeUrl: user.resumeUrl });
  } catch (error) {
    next(error);
  }
};

// @desc    Get developer profile by ID
// @route   GET /api/v1/users/:id
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).populate('skills');
    if (!user) {
      return next(new AppError('Developer not found.', 404));
    }
    sendSuccess(res, 200, 'Developer profile retrieved.', user);
  } catch (error) {
    next(error);
  }
};

// @desc    Search/List developers with pagination and skills filter
// @route   GET /api/v1/users
// @access  Private
export const searchUsers = async (req, res, next) => {
  try {
    const { name, skill, page = 1, limit = 10 } = req.query;
    const query = {};

    if (name) {
      query.$or = [
        { name: { $regex: name, $options: 'i' } },
        { email: { $regex: name, $options: 'i' } }
      ];
    }

    if (skill) {
      // Find skill first
      const skillObj = await Skill.findOne({ name: { $regex: skill, $options: 'i' } });
      if (skillObj) {
        query.skills = skillObj._id;
      } else {
        // If skill isn't found, return empty results immediately
        return sendSuccess(res, 200, 'No developers found matching skills.', {
          users: [],
          pagination: { total: 0, page: Number(page), pages: 0 }
        });
      }
    }

    // Pagination
    const skipIndex = (page - 1) * limit;
    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .populate('skills')
      .skip(skipIndex)
      .limit(Number(limit));

    sendSuccess(res, 200, 'Developers fetched.', {
      users,
      pagination: {
        total,
        page: Number(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};
