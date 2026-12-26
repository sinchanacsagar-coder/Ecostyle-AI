import dotenv from 'dotenv';

dotenv.config();

const parseIntEnv = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseIntEnv(process.env.PORT, 5000),
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseIntEnv(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'ecostyle_ai'
  },
  jwt: {
    secret: process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-insecure-secret-change-in-env'),
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },
  uploadMaxBytes: parseIntEnv(process.env.UPLOAD_MAX_MB, 5) * 1024 * 1024,
  ai: {
    geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
    geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-2.0-flash'
  },
  tryon: {
    provider: (process.env.TRYON_PROVIDER || 'none').trim().toLowerCase(),
    apiKey: process.env.TRYON_API_KEY?.trim() || '',
    apiUrl: process.env.TRYON_API_URL?.trim() || '',
    modelVersion: process.env.TRYON_MODEL_VERSION?.trim() || ''
  }
};

export function assertProductionSecrets() {
  if (env.nodeEnv === 'production' && (!env.jwt.secret || env.jwt.secret.length < 32)) {
    throw new Error('JWT_SECRET must be set to a string of at least 32 characters in production.');
  }
}
