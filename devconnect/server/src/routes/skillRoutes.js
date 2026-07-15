import express from 'express';
import { getSkills } from '../controllers/skillController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.get('/', getSkills);

export default router;
