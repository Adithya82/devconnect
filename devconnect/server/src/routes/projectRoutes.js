import express from 'express';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  requestToJoinProject,
  getJoinRequests,
  handleJoinRequest,
  inviteMemberToProject,
  handleInvitation,
  removeMember
} from '../controllers/projectController.js';
import { createTask, getProjectTasks } from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.route('/')
  .post(createProject)
  .get(getProjects);

router.route('/:id')
  .get(getProjectById)
  .put(updateProject)
  .delete(deleteProject);

router.route('/:id/requests')
  .post(requestToJoinProject)
  .get(getJoinRequests);

router.put('/:id/requests/:requestId', handleJoinRequest);

router.post('/:id/invitations', inviteMemberToProject);
router.put('/:id/invitations/:invitationId', handleInvitation);

router.delete('/:id/members/:userId', removeMember);

// Kanban task boards routing inside specific project workspaces
router.route('/:id/tasks')
  .post(createTask)
  .get(getProjectTasks);

export default router;
