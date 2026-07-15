import express from 'express';
import {
  updateTask,
  deleteTask,
  addComment,
  getComments,
  uploadTaskAttachment
} from '../controllers/taskController.js';
import { protect } from '../middleware/authMiddleware.js';
import upload from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect); // Secure all endpoints below

router.route('/:taskId')
  .put(updateTask)
  .delete(deleteTask);

router.route('/:taskId/comments')
  .post(addComment)
  .get(getComments);

router.post('/:taskId/attachments', upload.single('file'), uploadTaskAttachment);

export default router;
