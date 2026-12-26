import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { AppError } from '../utils/errors.js';

export function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return next(new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED'));
    }

    const payload = jwt.verify(token, env.jwt.secret);
    const [[user]] = await pool.execute(
      'SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id = ?',
      [payload.sub]
    );

    if (!user) {
      return next(new AppError('Account no longer exists.', 401, 'UNAUTHORIZED'));
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid or expired session token. Please log in again.', 401, 'INVALID_TOKEN'));
    }
    next(err);
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) return next();

    const payload = jwt.verify(token, env.jwt.secret);
    const [[user]] = await pool.execute(
      'SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id = ?',
      [payload.sub]
    );
    if (user) req.user = user;
  } catch {
    // Ignore invalid optional token on public routes
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user) {
    return next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
  }
  if (req.user.role !== 'admin') {
    return next(new AppError('Administrator access required.', 403, 'FORBIDDEN'));
  }
  next();
}
