import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  getMe,
  login,
  loginSchema,
  profileUpdateSchema,
  register,
  registerSchema,
  updateProfile
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMITED', message: 'Too many authentication attempts. Please try again later.' }
});

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.get('/me', requireAuth, getMe);
router.put('/profile', requireAuth, validate(profileUpdateSchema), updateProfile);

export default router;
