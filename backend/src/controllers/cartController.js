import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { calculateDeliveryCharge, getEffectivePrice, safeJsonParse } from '../utils/helpers.js';

export const addCartItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(20).default(1),
  selectedSize: z.string().trim().min(1).max(30).default('M'),
  selectedColor: z.string().trim().min(1).max(50).default('Standard')
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(20)
});

async function getOrCreateCartId(userId) {
  const [[cart]] = await pool.execute('SELECT id FROM carts WHERE user_id = ?', [userId]);
  if (cart) return cart.id;
  const [res] = await pool.execute('INSERT INTO carts (user_id) VALUES (?)', [userId]);
  return res.insertId;
}

export async function buildCartPayload(userId) {
  const cartId = await getOrCreateCartId(userId);
  const [rows] = await pool.execute(
    `SELECT ci.id, ci.product_id, ci.quantity, ci.selected_size, ci.selected_color,
            p.name, p.slug, p.brand, p.price, p.discount_percent, p.stock_quantity, p.is_active,
            ps.is_sustainable_pick, ps.eco_tier,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     LEFT JOIN product_sustainability ps ON ps.product_id = p.id
     WHERE ci.cart_id = ?
     ORDER BY ci.created_at DESC`,
    [cartId]
  );

  let rawSubtotal = 0;
  let effectiveSubtotal = 0;
  let itemCount = 0;

  const items = rows.map((row) => {
    const unitPrice = getEffectivePrice(row.price, row.discount_percent);
    const originalTotal = Number(row.price) * row.quantity;
    const lineTotal = Number((unitPrice * row.quantity).toFixed(2));
    rawSubtotal += originalTotal;
    effectiveSubtotal += lineTotal;
    itemCount += row.quantity;

    return {
      id: row.id,
      productId: row.product_id,
      name: row.name,
      slug: row.slug,
      brand: row.brand,
      imageUrl: row.image_url,
      price: Number(row.price),
      discountPercent: Number(row.discount_percent || 0),
      unitPrice,
      quantity: row.quantity,
      lineTotal,
      selectedSize: row.selected_size,
      selectedColor: row.selected_color,
      stockQuantity: Number(row.stock_quantity),
      inStock: row.is_active && row.stock_quantity >= row.quantity,
      isSustainablePick: Boolean(row.is_sustainable_pick),
      ecoTier: row.eco_tier || 'conventional'
    };
  });

  const discountTotal = Number((rawSubtotal - effectiveSubtotal).toFixed(2));
  const deliveryCharge = calculateDeliveryCharge(effectiveSubtotal);
  const totalAmount = Number((effectiveSubtotal + deliveryCharge).toFixed(2));

  return {
    cartId,
    items,
    summary: {
      itemCount,
      subtotal: Number(rawSubtotal.toFixed(2)),
      discountTotal,
      discountedSubtotal: Number(effectiveSubtotal.toFixed(2)),
      deliveryCharge,
      freeDeliveryThreshold: 1499,
      totalAmount
    }
  };
}

export const getCart = asyncHandler(async (req, res) => {
  const cart = await buildCartPayload(req.user.id);
  res.json({ success: true, ...cart });
});

export const addCartItem = asyncHandler(async (req, res) => {
  const { productId, quantity, selectedSize, selectedColor } = req.body;
  const [[product]] = await pool.execute(
    'SELECT id, name, stock_quantity, is_active, sizes, colors FROM products WHERE id = ?',
    [productId]
  );

  if (!product || !product.is_active) {
    throw new AppError('This product is currently unavailable.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (product.stock_quantity <= 0) {
    throw new AppError('This product is currently out of stock.', 400, 'OUT_OF_STOCK');
  }

  const cartId = await getOrCreateCartId(req.user.id);
  const sizes = safeJsonParse(product.sizes, []);
  const colors = safeJsonParse(product.colors, []);
  const sizeToUse = sizes.includes(selectedSize) ? selectedSize : sizes[0] || selectedSize;
  const colorToUse = colors.includes(selectedColor) ? selectedColor : colors[0] || selectedColor;

  const [[existing]] = await pool.execute(
    `SELECT id, quantity FROM cart_items
     WHERE cart_id = ? AND product_id = ? AND selected_size = ? AND selected_color = ?`,
    [cartId, productId, sizeToUse, colorToUse]
  );

  const newQty = (existing ? existing.quantity : 0) + quantity;
  if (newQty > product.stock_quantity) {
    throw new AppError(
      `Only ${product.stock_quantity} unit(s) available in stock for ${product.name}.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  if (existing) {
    await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [newQty, existing.id]);
  } else {
    await pool.execute(
      `INSERT INTO cart_items (cart_id, product_id, quantity, selected_size, selected_color)
       VALUES (?, ?, ?, ?, ?)`,
      [cartId, productId, quantity, sizeToUse, colorToUse]
    );
  }

  const cart = await buildCartPayload(req.user.id);
  res.status(201).json({ success: true, message: `${product.name} added to cart.`, ...cart });
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const itemId = Number(req.params.itemId);
  const { quantity } = req.body;
  const cartId = await getOrCreateCartId(req.user.id);

  const [[item]] = await pool.execute(
    `SELECT ci.id, p.name, p.stock_quantity
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.id = ? AND ci.cart_id = ?`,
    [itemId, cartId]
  );

  if (!item) throw new AppError('Cart item not found.', 404, 'NOT_FOUND');
  if (quantity > item.stock_quantity) {
    throw new AppError(
      `Only ${item.stock_quantity} unit(s) available for ${item.name}.`,
      400,
      'INSUFFICIENT_STOCK'
    );
  }

  await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [quantity, itemId]);
  const cart = await buildCartPayload(req.user.id);
  res.json({ success: true, ...cart });
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const itemId = Number(req.params.itemId);
  const cartId = await getOrCreateCartId(req.user.id);
  const [result] = await pool.execute('DELETE FROM cart_items WHERE id = ? AND cart_id = ?', [
    itemId,
    cartId
  ]);
  if (result.affectedRows === 0) throw new AppError('Cart item not found.', 404, 'NOT_FOUND');
  const cart = await buildCartPayload(req.user.id);
  res.json({ success: true, message: 'Item removed from cart.', ...cart });
});

export const clearCart = asyncHandler(async (req, res) => {
  const cartId = await getOrCreateCartId(req.user.id);
  await pool.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
  const cart = await buildCartPayload(req.user.id);
  res.json({ success: true, message: 'Cart cleared.', ...cart });
});
