import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png']);

export function detectImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 8) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'png';
  }
  return null;
}

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_MIMES.has(file.mimetype) || !ALLOWED_EXTS.has(ext)) {
    return cb(new AppError('Only JPG, JPEG, and PNG images are allowed.', 400, 'INVALID_FILE_TYPE'));
  }
  cb(null, true);
};

// Memory storage used for ephemeral Try-On uploads (never written to disk!)
export const memoryImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.uploadMaxBytes, files: 1 },
  fileFilter
});

export function verifyUploadedImageBuffer(req, res, next) {
  if (!req.file) {
    return next(new AppError('Please upload an image file (JPG, JPEG, or PNG).', 400, 'FILE_REQUIRED'));
  }
  const detected = detectImageMagicBytes(req.file.buffer);
  if (!detected) {
    return next(
      new AppError(
        'Uploaded file content does not match a valid JPEG or PNG image.',
        400,
        'INVALID_IMAGE_CONTENT'
      )
    );
  }
  req.detectedImageFormat = detected;
  next();
}

export function saveValidatedImageBuffer(buffer, format, prefix = 'img') {
  const ext = format === 'png' ? '.png' : '.jpg';
  const filename = `${prefix}-${uuidv4()}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, filename);
  fs.writeFileSync(fullPath, buffer);
  return `/uploads/${filename}`;
}
