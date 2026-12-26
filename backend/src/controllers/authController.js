import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { signToken } from '../middleware/auth.js';

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(180),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
  phone: z.string().trim().max(25).optional().nullable()
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.')
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(25).optional().nullable()
});

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone || null,
    role: row.role,
    avatarUrl: row.avatar_url || null,
    createdAt: row.created_at
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const normalizedEmail = email.toLowerCase();

  const [[existing]] = await pool.execute('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
  if (existing) {
    throw new AppError('An account with this email already exists.', 409, 'EMAIL_EXISTS');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const [result] = await pool.execute(
    'INSERT INTO users (name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?)',
    [name, normalizedEmail, passwordHash, phone || null, 'customer']
  );

  // Create empty cart immediately
  await pool.execute('INSERT INTO carts (user_id) VALUES (?)', [result.insertId]);

  const [[user]] = await pool.execute(
    'SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id = ?',
    [result.insertId]
  );

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token: signToken(user),
    user: sanitizeUser(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const [[user]] = await pool.execute(
    'SELECT id, name, email, password_hash, phone, role, avatar_url, created_at FROM users WHERE email = ?',
    [email.toLowerCase()]
  );

  if (!user) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  const match = await bcrypt.compare(password, user.password_hash);
  if (!match) {
    throw new AppError('Invalid email or password.', 401, 'INVALID_CREDENTIALS');
  }

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token: signToken(user),
    user: sanitizeUser(user)
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user)
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  await pool.execute('UPDATE users SET name = ?, phone = ? WHERE id = ?', [
    name,
    phone || null,
    req.user.id
  ]);

  const [[updated]] = await pool.execute(
    'SELECT id, name, email, phone, role, avatar_url, created_at FROM users WHERE id = ?',
    [req.user.id]
  );

  res.json({
    success: true,
    message: 'Profile updated.',
    user: sanitizeUser(updated)
  });
});
