import { z } from 'zod';
import { asyncHandler } from '../utils/errors.js';
import { getAssistantStatus, handleAssistantChat } from '../services/assistantService.js';

export const chatSchema = z.object({
  message: z.string().trim().min(2, 'Please type a shopping question.').max(600),
  contextProductId: z.number().int().positive().optional().nullable()
});

export const assistantStatus = asyncHandler(async (_req, res) => {
  res.json({ success: true, ...getAssistantStatus() });
});

export const assistantChat = asyncHandler(async (req, res) => {
  const { message, contextProductId } = req.body;
  const response = await handleAssistantChat(message, contextProductId || null);
  res.json({
    success: true,
    ...response
  });
});
