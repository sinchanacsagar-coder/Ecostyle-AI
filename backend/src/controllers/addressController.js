import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(60).default('Home'),
  recipientName: z.string().trim().min(2, 'Recipient name is required.').max(120),
  phone: z.string().trim().min(7, 'Valid phone number is required.').max(25),
  street: z.string().trim().min(5, 'Street address is required.').max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(20),
  country: z.string().trim().min(2).max(80).default('India'),
  isDefault: z.boolean().optional().default(false)
});

function mapAddress(row) {
  return {
    id: row.id,
    userId: row.user_id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    street: row.street,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: Boolean(row.is_default),
    createdAt: row.created_at
  };
}

export const listAddresses = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
    [req.user.id]
  );
  res.json({ success: true, addresses: rows.map(mapAddress) });
});

export const createAddress = asyncHandler(async (req, res) => {
  const data = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[countRow]] = await conn.execute(
      'SELECT COUNT(*) AS cnt FROM addresses WHERE user_id = ?',
      [req.user.id]
    );
    const shouldBeDefault = data.isDefault || countRow.cnt === 0;
    if (shouldBeDefault) {
      await conn.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }

    const [result] = await conn.execute(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, street, city, state, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        data.label,
        data.recipientName,
        data.phone,
        data.street,
        data.city,
        data.state,
        data.postalCode,
        data.country,
        shouldBeDefault ? 1 : 0
      ]
    );
    await conn.commit();

    const [[created]] = await pool.execute('SELECT * FROM addresses WHERE id = ?', [result.insertId]);
    res.status(201).json({ success: true, address: mapAddress(created) });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const updateAddress = asyncHandler(async (req, res) => {
  const addressId = Number(req.params.id);
  const data = req.body;
  const [[existing]] = await pool.execute(
    'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
    [addressId, req.user.id]
  );
  if (!existing) throw new AppError('Address not found.', 404, 'NOT_FOUND');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    if (data.isDefault) {
      await conn.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    }
    await conn.execute(
      `UPDATE addresses
       SET label = ?, recipient_name = ?, phone = ?, street = ?, city = ?, state = ?, postal_code = ?, country = ?, is_default = ?
       WHERE id = ? AND user_id = ?`,
      [
        data.label,
        data.recipientName,
        data.phone,
        data.street,
        data.city,
        data.state,
        data.postalCode,
        data.country,
        data.isDefault ? 1 : existing.is_default,
        addressId,
        req.user.id
      ]
    );
    await conn.commit();
    const [[updated]] = await pool.execute('SELECT * FROM addresses WHERE id = ?', [addressId]);
    res.json({ success: true, address: mapAddress(updated) });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const setDefaultAddress = asyncHandler(async (req, res) => {
  const addressId = Number(req.params.id);
  const [[existing]] = await pool.execute(
    'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
    [addressId, req.user.id]
  );
  if (!existing) throw new AppError('Address not found.', 404, 'NOT_FOUND');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [req.user.id]);
    await conn.execute('UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [
      addressId,
      req.user.id
    ]);
    await conn.commit();
    res.json({ success: true, message: 'Default address updated.' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const addressId = Number(req.params.id);
  const [result] = await pool.execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [
    addressId,
    req.user.id
  ]);
  if (result.affectedRows === 0) throw new AppError('Address not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Address deleted.' });
});
