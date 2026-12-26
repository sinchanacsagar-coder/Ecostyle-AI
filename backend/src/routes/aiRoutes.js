import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  deleteTryonHistory,
  getTryonHistory,
  runTryon,
  saveTryonResult,
  saveTryonSchema,
  tryonStatus
} from '../controllers/tryonController.js';
import { assistantChat, assistantStatus, chatSchema } from '../controllers/assistantController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { memoryImageUpload, verifyUploadedImageBuffer } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, code: 'RATE_LIMITED', message: 'Too many AI requests. Please wait a moment.' }
});

// Virtual Try-On
router.get('/tryon/status', tryonStatus);
router.post(
  '/tryon/generate',
  aiLimiter,
  optionalAuth,
  memoryImageUpload.single('photo'),
  verifyUploadedImageBuffer,
  runTryon
);
router.post('/tryon/save', requireAuth, validate(saveTryonSchema), saveTryonResult);
router.get('/tryon/history', requireAuth, getTryonHistory);
router.delete('/tryon/history/:id', requireAuth, deleteTryonHistory);

// AI Shopping Assistant
router.get('/assistant/status', assistantStatus);
router.post('/assistant/chat', aiLimiter, validate(chatSchema), assistantChat);

export default router;
