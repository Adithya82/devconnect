import express from 'express';
import {
  getDirectMessages,
  getProjectMessages,
  getRecentChats
} from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.get('/recent', getRecentChats);
router.get('/direct/:recipientId', getDirectMessages);
router.get('/project/:projectId', getProjectMessages);

export default router;
