import multer from 'multer';
import { AppError } from '../utils/errors.js';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `API endpoint not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large. Maximum allowed size is ${Math.round(env.uploadMaxBytes / (1024 * 1024))} MB.`
        : err.message;
    return res.status(400).json({ success: false, code: 'UPLOAD_ERROR', message: msg });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {})
    });
  }

  // MySQL friendly errors
  if (err?.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({
      success: false,
      code: 'DUPLICATE_ENTRY',
      message: 'A record with that unique value already exists.'
    });
  }
  if (err?.code === 'ECONNREFUSED' || err?.code === 'ER_BAD_DB_ERROR') {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      message: 'Database is currently unavailable. Please verify MySQL is running and configured in backend/.env.'
    });
  }

  console.error('[API Error]', err);
  return res.status(500).json({
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: env.nodeEnv === 'production' ? 'An unexpected server error occurred.' : err.message || 'Server error.'
  });
}
