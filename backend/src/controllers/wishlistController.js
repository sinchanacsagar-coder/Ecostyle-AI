import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { PRODUCT_BASE_SELECT, attachImagesToProducts } from '../services/productQueryService.js';

export const getWishlist = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `${PRODUCT_BASE_SELECT}
     INNER JOIN wishlists w ON w.product_id = p.id
     WHERE w.user_id = ? AND p.is_active = 1
     ORDER BY w.created_at DESC`,
    [req.user.id]
  );
  const items = await attachImagesToProducts(rows);
  res.json({ success: true, items, productIds: items.map((i) => i.id) });
});

export const addToWishlist = asyncHandler(async (req, res) => {
  const productId = Number(req.params.productId);
  const [[product]] = await pool.execute('SELECT id FROM products WHERE id = ? AND is_active = 1', [productId]);
  if (!product) throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');

  await pool.execute(
    'INSERT IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)',
    [req.user.id, productId]
  );
  res.status(201).json({ success: true, message: 'Saved to wishlist.' });
});

export const removeFromWishlist = asyncHandler(async (req, res) => {
  const productId = Number(req.params.productId);
  await pool.execute('DELETE FROM wishlists WHERE user_id = ? AND product_id = ?', [
    req.user.id,
    productId
  ]);
  res.json({ success: true, message: 'Removed from wishlist.' });
});
