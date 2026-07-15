import {
  generateProjectDescription,
  generateREADME,
  explainCode,
  summarizeTask
} from '../services/aiService.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import AIHistory from '../models/AIHistory.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';

// Helper to log AI usage history
const logAIHistory = async (userId, actionType, input, output) => {
  try {
    await AIHistory.create({
      user: userId,
      actionType,
      inputPrompt: input.substring(0, 1000), // Cap size
      outputResponse: output
    });
  } catch (err) {
    console.error('Error logging AI history:', err);
  }
};

// @desc    Generate AI project description
// @route   POST /api/v1/ai/project-description
// @access  Private
export const getProjectDescription = async (req, res, next) => {
  try {
    const { title, techTags, goal } = req.body;
    if (!title || !goal) {
      return next(new AppError('Project title and goal are required for AI generation.', 400));
    }

    const description = await generateProjectDescription(title, techTags || [], goal);
    await logAIHistory(req.user._id, 'Project Description', `Title: ${title}, Concept: ${goal}`, description);

    sendSuccess(res, 200, 'Project description generated.', { description });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate AI README.md file
// @route   POST /api/v1/ai/readme
// @access  Private
export const getREADME = async (req, res, next) => {
  try {
    const { title, description, techTags } = req.body;
    if (!title || !description) {
      return next(new AppError('Project title and description are required for AI generation.', 400));
    }

    const readme = await generateREADME(title, description, techTags || []);
    await logAIHistory(req.user._id, 'README Generation', `Title: ${title}, Specs: ${description}`, readme);

    sendSuccess(res, 200, 'README.md generated.', { readme });
  } catch (error) {
    next(error);
  }
};

// @desc    Explain code snippet logic
// @route   POST /api/v1/ai/code-explain
// @access  Private
export const getCodeExplanation = async (req, res, next) => {
  try {
    const { code } = req.body;
    if (!code) {
      return next(new AppError('Code snippet is required for AI analysis.', 400));
    }

    const explanation = await explainCode(code);
    await logAIHistory(req.user._id, 'Code Explanation', code, explanation);

    sendSuccess(res, 200, 'Code explanation completed.', { explanation });
  } catch (error) {
    next(error);
  }
};

// @desc    Summarize task comments and details
// @route   POST /api/v1/ai/task-summary
// @access  Private
export const getTaskSummary = async (req, res, next) => {
  try {
    const { taskId } = req.body;
    if (!taskId) {
      return next(new AppError('Task ID is required for AI summary.', 400));
    }

    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const comments = await Comment.find({ task: taskId }).populate('user', 'name');
    const commentsList = comments.map(c => ({ user: c.user.name, content: c.content }));

    const summary = await summarizeTask(task.title, task.description, commentsList);
    await logAIHistory(req.user._id, 'Task Summary', `Task: ${task.title}, CommentsCount: ${comments.length}`, summary);

    sendSuccess(res, 200, 'Task summary generated.', { summary });
  } catch (error) {
    next(error);
  }
};
