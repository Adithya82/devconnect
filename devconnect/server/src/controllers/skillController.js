import Skill from '../models/Skill.js';
import { sendSuccess } from '../utils/apiResponse.js';

// @desc    Get all active developer skills (searchable)
// @route   GET /api/v1/skills
// @access  Private
export const getSkills = async (req, res, next) => {
  try {
    const { search } = req.query;
    const query = {};

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    const skills = await Skill.find(query).sort({ name: 1 });
    sendSuccess(res, 200, 'Skills list fetched.', skills);
  } catch (error) {
    next(error);
  }
};
