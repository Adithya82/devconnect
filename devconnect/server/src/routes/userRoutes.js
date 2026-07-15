import express from 'express';
import {
  getMe,
  updateMe,
  updateSkills,
  uploadAvatar,
  uploadResume,
  getUserProfile,
  searchUsers
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.get('/me', getMe);
router.put('/me', updateMe);
router.put('/me/skills', updateSkills);
router.post('/me/avatar', upload.single('avatar'), uploadAvatar);
router.post('/me/resume', upload.single('resume'), uploadResume);
router.get('/:id', getUserProfile);
router.get('/', searchUsers);

export default router;
