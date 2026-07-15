import Project from '../models/Project.js';
import ProjectMember from '../models/ProjectMember.js';
import Skill from '../models/Skill.js';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';

// Helper to check user membership role in a project
const checkUserRole = async (projectId, userId) => {
  const member = await ProjectMember.findOne({ project: projectId, user: userId, status: 'Approved' });
  return member ? member.role : null;
};

// Helper to log user action
const logUserAction = async (userId, action, projectId, details = '') => {
  try {
    await ActivityLog.create({ user: userId, action, project: projectId, details });
  } catch (err) {
    console.error('Error logging activity:', err);
  }
};

// @desc    Create a new project workspace
// @route   POST /api/v1/projects
// @access  Private
export const createProject = async (req, res, next) => {
  try {
    const { title, description, visibility, techTags, requiredSkills } = req.body;

    const project = await Project.create({
      title,
      description,
      owner: req.user._id,
      visibility: visibility || 'Public',
      techTags: techTags || [],
      requiredSkills: requiredSkills || []
    });

    // Add creator as Team Lead approved
    await ProjectMember.create({
      project: project._id,
      user: req.user._id,
      role: 'Team Lead',
      status: 'Approved',
      joinedAt: new Date()
    });

    await logUserAction(req.user._id, 'CREATE_PROJECT', project._id, `Created project "${title}"`);

    sendSuccess(res, 201, 'Project created successfully.', project);
  } catch (error) {
    next(error);
  }
};

// @desc    Query list of projects with search, filter, and pagination
// @route   GET /api/v1/projects
// @access  Private
export const getProjects = async (req, res, next) => {
  try {
    const { search, tag, skill, page = 1, limit = 9, joinedOnly, invitationsOnly } = req.query;
    let query = {};

    if (invitationsOnly === 'true') {
      const memberships = await ProjectMember.find({ user: req.user._id, status: 'Pending Invitation' })
        .populate({
          path: 'project',
          populate: { path: 'owner', select: 'name email profilePicture' }
        });
      return sendSuccess(res, 200, 'Pending invitations fetched.', memberships);
    }

    if (joinedOnly === 'true') {
      const memberships = await ProjectMember.find({ user: req.user._id, status: 'Approved' });
      const projectIds = memberships.map(m => m.project);
      query = {
        $or: [
          { owner: req.user._id },
          { _id: { $in: projectIds } }
        ]
      };
    } else {
      query = { visibility: 'Public' };
    }

    if (search) {
      const searchFilter = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
      if (query.$or) {
        query = { $and: [ { $or: query.$or }, { $or: searchFilter } ] };
      } else {
        query.$or = searchFilter;
      }
    }

    if (tag) {
      query.techTags = { $in: [new RegExp(`^${tag}$`, 'i')] };
    }

    if (skill) {
      const skillObj = await Skill.findOne({ name: { $regex: skill, $options: 'i' } });
      if (skillObj) {
        query.requiredSkills = skillObj._id;
      }
    }

    const skipIndex = (page - 1) * limit;
    const total = await Project.countDocuments(query);
    const projects = await Project.find(query)
      .populate('owner', 'name email profilePicture')
      .populate('requiredSkills')
      .skip(skipIndex)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    sendSuccess(res, 200, 'Projects fetched.', {
      projects,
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

// @desc    Get detailed view of project + team members
// @route   GET /api/v1/projects/:id
// @access  Private
export const getProjectById = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id)
      .populate('owner', 'name email profilePicture bio')
      .populate('requiredSkills');

    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    // Secure Private projects checks
    const userRole = await checkUserRole(project._id, req.user._id);
    if (project.visibility === 'Private' && !userRole && project.owner.toString() !== req.user.id) {
      return next(new AppError('Unauthorized access to this private project workspace.', 403));
    }

    const members = await ProjectMember.find({ project: project._id })
      .populate('user', 'name email profilePicture bio skills');

    sendSuccess(res, 200, 'Project details fetched.', { project, members, userRole });
  } catch (error) {
    next(error);
  }
};

// @desc    Update project configs
// @route   PUT /api/v1/projects/:id
// @access  Private
export const updateProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    const userRole = await checkUserRole(project._id, req.user._id);
    if (project.owner.toString() !== req.user.id && userRole !== 'Team Lead') {
      return next(new AppError('Only project owner or team lead can modify workspace settings.', 403));
    }

    const { title, description, status, visibility, techTags, requiredSkills } = req.body;
    if (title) project.title = title;
    if (description) project.description = description;
    if (status) project.status = status;
    if (visibility) project.visibility = visibility;
    if (techTags) project.techTags = techTags;
    if (requiredSkills) project.requiredSkills = requiredSkills;

    await project.save();
    await logUserAction(req.user._id, 'UPDATE_PROJECT', project._id, 'Updated project settings');

    sendSuccess(res, 200, 'Project updated successfully.', project);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete project
// @route   DELETE /api/v1/projects/:id
// @access  Private
export const deleteProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    if (project.owner.toString() !== req.user.id && req.user.role !== 'Admin') {
      return next(new AppError('Only project owner or site administrators can delete workspaces.', 403));
    }

    await Project.findByIdAndDelete(project._id);
    await ProjectMember.deleteMany({ project: project._id });

    sendSuccess(res, 200, 'Project workspace deleted.');
  } catch (error) {
    next(error);
  }
};

// @desc    Request to join project
// @route   POST /api/v1/projects/:id/requests
// @access  Private
export const requestToJoinProject = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    // Check if user is already a member or has pending status
    const existing = await ProjectMember.findOne({ project: project._id, user: req.user._id });
    if (existing) {
      return next(new AppError('You have already applied or joined this project team.', 400));
    }

    const application = await ProjectMember.create({
      project: project._id,
      user: req.user._id,
      role: 'Developer',
      status: 'Pending Request'
    });

    // Notify Project Owner / Team Leads
    await Notification.create({
      recipient: project.owner,
      sender: req.user._id,
      type: 'Join Request',
      project: project._id
    });

    sendSuccess(res, 201, 'Request to join project has been submitted.', application);
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending join requests
// @route   GET /api/v1/projects/:id/requests
// @access  Private
export const getJoinRequests = async (req, res, next) => {
  try {
    const userRole = await checkUserRole(req.params.id, req.user._id);
    if (userRole !== 'Team Lead') {
      return next(new AppError('Only project leads can view pending applicant logs.', 403));
    }

    const requests = await ProjectMember.find({ project: req.params.id, status: 'Pending Request' })
      .populate('user', 'name email profilePicture bio skills');

    sendSuccess(res, 200, 'Pending join applications fetched.', requests);
  } catch (error) {
    next(error);
  }
};

// @desc    Approve/Reject join request
// @route   PUT /api/v1/projects/:id/requests/:requestId
// @access  Private
export const handleJoinRequest = async (req, res, next) => {
  try {
    const { action } = req.body; // 'Approve' or 'Reject'
    const userRole = await checkUserRole(req.params.id, req.user._id);
    if (userRole !== 'Team Lead') {
      return next(new AppError('Only project leads can review join applications.', 403));
    }

    const member = await ProjectMember.findById(req.params.requestId);
    if (!member || member.project.toString() !== req.params.id) {
      return next(new AppError('Application record not found.', 404));
    }

    if (action === 'Approve') {
      member.status = 'Approved';
      member.joinedAt = new Date();
      await member.save();

      // Send Notification to developer
      await Notification.create({
        recipient: member.user,
        sender: req.user._id,
        type: 'Status Update',
        project: req.params.id
      });

      await logUserAction(member.user, 'JOIN_PROJECT', req.params.id, 'Joined project team');
      sendSuccess(res, 200, 'Developer approved to team.', member);
    } else {
      member.status = 'Rejected';
      await member.save();
      sendSuccess(res, 200, 'Developer join application rejected.', member);
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Invite a developer to project
// @route   POST /api/v1/projects/:id/invitations
// @access  Private
export const inviteMemberToProject = async (req, res, next) => {
  try {
    const { userId, role } = req.body;
    const userRole = await checkUserRole(req.params.id, req.user._id);
    if (userRole !== 'Team Lead') {
      return next(new AppError('Only project leads can invite developers.', 403));
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return next(new AppError('Developer not found.', 404));
    }

    const existing = await ProjectMember.findOne({ project: req.params.id, user: userId });
    if (existing) {
      return next(new AppError('Developer is already a member or has pending invitation.', 400));
    }

    const invitation = await ProjectMember.create({
      project: req.params.id,
      user: userId,
      role: role || 'Developer',
      status: 'Pending Invitation'
    });

    // Send notification
    await Notification.create({
      recipient: userId,
      sender: req.user._id,
      type: 'Project Invitation',
      project: req.params.id
    });

    sendSuccess(res, 201, 'Invitation sent to developer.', invitation);
  } catch (error) {
    next(error);
  }
};

// @desc    Accept/Reject project invitation
// @route   PUT /api/v1/projects/:id/invitations/:invitationId
// @access  Private
export const handleInvitation = async (req, res, next) => {
  try {
    const { action } = req.body; // 'Approve' or 'Reject'
    const member = await ProjectMember.findById(req.params.invitationId);

    if (!member || member.user.toString() !== req.user._id.toString() || member.project.toString() !== req.params.id) {
      return next(new AppError('Invitation record not found or unauthorized.', 404));
    }

    if (action === 'Approve') {
      member.status = 'Approved';
      member.joinedAt = new Date();
      await member.save();

      await logUserAction(req.user._id, 'JOIN_PROJECT', req.params.id, 'Accepted project invitation');
      sendSuccess(res, 200, 'Invitation accepted.', member);
    } else {
      member.status = 'Rejected';
      await member.save();
      sendSuccess(res, 200, 'Invitation rejected.', member);
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Remove member / leave team
// @route   DELETE /api/v1/projects/:id/members/:userId
// @access  Private
export const removeMember = async (req, res, next) => {
  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      return next(new AppError('Project not found.', 404));
    }

    const userRole = await checkUserRole(project._id, req.user._id);

    // Permission checks: Can leave (self), or team lead can kick, or owner
    const isSelf = req.user.id === req.params.userId;
    const isLead = userRole === 'Team Lead';
    const isOwner = project.owner.toString() === req.user.id;

    if (!isSelf && !isLead && !isOwner) {
      return next(new AppError('Unauthorized deletion action.', 403));
    }

    // Owner cannot leave before assigning a new owner
    if (project.owner.toString() === req.params.userId && isSelf) {
      return next(new AppError('Project owner cannot leave team. Assign ownership transfer first.', 400));
    }

    await ProjectMember.findOneAndDelete({ project: project._id, user: req.params.userId });
    await logUserAction(req.params.userId, 'LEAVE_PROJECT', project._id, 'Left or removed from project team');

    sendSuccess(res, 200, 'Member removed from team.');
  } catch (error) {
    next(error);
  }
};
