import express from 'express';
import {
  getProjectDescription,
  getREADME,
  getCodeExplanation,
  getTaskSummary
} from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.post('/project-description', getProjectDescription);
router.post('/readme', getREADME);
router.post('/code-explain', getCodeExplanation);
router.post('/task-summary', getTaskSummary);

export default router;
