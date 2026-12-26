// student routes
import express from 'express';
import { verifyToken } from '../middleware/authMiddleware.js';
import { profileUpdateLimiter } from '../middleware/rateLimiters.js';
import { getStudentProfile, updateStudentProfile } from '../controllers/studentcontroller.js';
const router = express.Router();

router.get('/profile', verifyToken, getStudentProfile);
router.put('/profile', verifyToken, profileUpdateLimiter, updateStudentProfile);
export default router;