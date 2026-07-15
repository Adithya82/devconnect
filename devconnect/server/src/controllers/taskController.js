import Task from '../models/Task.js';
import ProjectMember from '../models/ProjectMember.js';
import Comment from '../models/Comment.js';
import File from '../models/File.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { uploadToCloudinary } from '../config/cloudinary.js';
import Notification from '../models/Notification.js';

// Helper to check if user is a member of the project
const verifyProjectMembership = async (projectId, userId) => {
  const member = await ProjectMember.findOne({ project: projectId, user: userId, status: 'Approved' });
  return !!member;
};

// @desc    Create a new task
// @route   POST /api/v1/projects/:id/tasks
// @access  Private
export const createTask = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const isMember = await verifyProjectMembership(projectId, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project team members can create tasks.', 403));
    }

    const { title, description, status, priority, assignee, dueDate, labels } = req.body;

    // Get number of tasks in the target status column to calculate trailing position
    const statusColCount = await Task.countDocuments({ project: projectId, status: status || 'Todo' });

    const task = await Task.create({
      project: projectId,
      title,
      description,
      status: status || 'Todo',
      priority: priority || 'Medium',
      assignee: assignee || null,
      creator: req.user._id,
      dueDate,
      labels: labels || [],
      position: statusColCount // 0-indexed layout position
    });

    // Notify assignee if set
    if (assignee && assignee.toString() !== req.user.id) {
      await Notification.create({
        recipient: assignee,
        sender: req.user._id,
        type: 'Task Assigned',
        project: projectId,
        task: task._id
      });
    }

    sendSuccess(res, 201, 'Task created successfully.', task);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all project tasks for Kanban
// @route   GET /api/v1/projects/:id/tasks
// @access  Private
export const getProjectTasks = async (req, res, next) => {
  try {
    const projectId = req.params.id;
    const isMember = await verifyProjectMembership(projectId, req.user._id);
    if (!isMember) {
      return next(new AppError('Unauthorized access to task boards.', 403));
    }

    const tasks = await Task.find({ project: projectId })
      .populate('assignee', 'name email profilePicture')
      .populate('attachments')
      .sort({ position: 1 });

    sendSuccess(res, 200, 'Tasks fetched.', tasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Update task details / Kanban Drag & Drop position
// @route   PUT /api/v1/tasks/:taskId
// @access  Private
export const updateTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const isMember = await verifyProjectMembership(task.project, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project team members can update tasks.', 403));
    }

    const { title, description, status, priority, assignee, dueDate, labels, position } = req.body;

    const oldAssignee = task.assignee;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (assignee !== undefined) task.assignee = assignee;
    if (dueDate !== undefined) task.dueDate = dueDate;
    if (labels !== undefined) task.labels = labels;

    // Drag and Drop Logic: Update status and reposition tasks in column if position changed
    if (status !== undefined || position !== undefined) {
      const targetStatus = status !== undefined ? status : task.status;
      const targetPos = position !== undefined ? position : task.position;

      if (task.status !== targetStatus) {
        // If moving between columns:
        // 1. Shift positions down in the source column
        await Task.updateMany(
          { project: task.project, status: task.status, position: { $gt: task.position } },
          { $inc: { position: -1 } }
        );

        // 2. Shift positions up in the destination column
        await Task.updateMany(
          { project: task.project, status: targetStatus, position: { $gte: targetPos } },
          { $inc: { position: 1 } }
        );
      } else if (task.position !== targetPos) {
        // If reordering in the same column:
        if (task.position < targetPos) {
          // Moving down: shift items between old and new position up
          await Task.updateMany(
            { project: task.project, status: task.status, position: { $gt: task.position, $lte: targetPos } },
            { $inc: { position: -1 } }
          );
        } else {
          // Moving up: shift items between new and old position down
          await Task.updateMany(
            { project: task.project, status: task.status, position: { $gte: targetPos, $lt: task.position } },
            { $inc: { position: 1 } }
          );
        }
      }

      task.status = targetStatus;
      task.position = targetPos;
    }

    await task.save();

    // Notify new assignee if changed
    if (assignee && assignee !== oldAssignee?.toString() && assignee.toString() !== req.user.id) {
      await Notification.create({
        recipient: assignee,
        sender: req.user._id,
        type: 'Task Assigned',
        project: task.project,
        task: task._id
      });
    }

    const updatedTask = await Task.findById(taskId)
      .populate('assignee', 'name email profilePicture')
      .populate('attachments');

    sendSuccess(res, 200, 'Task updated successfully.', updatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/v1/tasks/:taskId
// @access  Private
export const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const isMember = await verifyProjectMembership(task.project, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project team members can delete tasks.', 403));
    }

    // Pull positioning indexes back in current column
    await Task.updateMany(
      { project: task.project, status: task.status, position: { $gt: task.position } },
      { $inc: { position: -1 } }
    );

    await Task.findByIdAndDelete(taskId);
    await Comment.deleteMany({ task: taskId });

    sendSuccess(res, 200, 'Task deleted successfully.');
  } catch (error) {
    next(error);
  }
};

// @desc    Add comment on task
// @route   POST /api/v1/tasks/:taskId/comments
// @access  Private
export const addComment = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { content } = req.body;

    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const isMember = await verifyProjectMembership(task.project, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project members can comment.', 403));
    }

    const comment = await Comment.create({
      task: taskId,
      user: req.user._id,
      content
    });

    task.commentsCount += 1;
    await task.save();

    const populatedComment = await Comment.findById(comment._id)
      .populate('user', 'name profilePicture');

    sendSuccess(res, 201, 'Comment added successfully.', populatedComment);
  } catch (error) {
    next(error);
  }
};

// @desc    Get task comments
// @route   GET /api/v1/tasks/:taskId/comments
// @access  Private
export const getComments = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const isMember = await verifyProjectMembership(task.project, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project members can read comments.', 403));
    }

    const comments = await Comment.find({ task: taskId })
      .populate('user', 'name profilePicture')
      .sort({ createdAt: -1 });

    sendSuccess(res, 200, 'Comments fetched.', comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Upload task file attachment
// @route   POST /api/v1/tasks/:taskId/attachments
// @access  Private
export const uploadTaskAttachment = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return next(new AppError('Task not found.', 404));
    }

    const isMember = await verifyProjectMembership(task.project, req.user._id);
    if (!isMember) {
      return next(new AppError('Only project members can upload attachments.', 403));
    }

    if (!req.file) {
      return next(new AppError('Please provide an attachment file.', 400));
    }

    const result = await uploadToCloudinary(req.file.buffer, 'attachments', req.file.originalname);

    const fileDoc = await File.create({
      filename: req.file.originalname,
      url: result.url,
      publicId: result.publicId,
      mimetype: req.file.mimetype,
      size: req.file.size,
      uploadedBy: req.user._id
    });

    task.attachments.push(fileDoc._id);
    await task.save();

    sendSuccess(res, 201, 'Attachment uploaded.', fileDoc);
  } catch (error) {
    next(error);
  }
};
