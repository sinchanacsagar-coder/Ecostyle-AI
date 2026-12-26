import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  calculateDeliveryCharge,
  generateOrderNumber,
  generateTransactionRef,
  getEffectivePrice,
  safeJsonParse
} from '../utils/helpers.js';

export const checkoutSchema = z.object({
  addressId: z.number().int().positive().optional().nullable(),
  shippingName: z.string().trim().min(2, 'Recipient name is required.').max(120),
  shippingPhone: z.string().trim().min(7, 'Valid phone number is required.').max(25),
  street: z.string().trim().min(5, 'Delivery street address is required.').max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(4).max(20),
  country: z.string().trim().min(2).max(80).default('India'),
  paymentMethod: z.enum([
    'Simulated UPI',
    'Simulated Net Banking',
    'Simulated Card (Test Token)',
    'Cash on Delivery (Demo)'
  ]),
  simulatePaymentFailure: z.boolean().optional().default(false),
  notes: z.string().trim().max(400).optional().nullable()
});

function formatOrder(row, items = [], payment = null) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    shippingName: row.shipping_name,
    shippingPhone: row.shipping_phone,
    shippingAddress: row.shipping_address_snapshot,
    subtotal: Number(row.subtotal),
    discountTotal: Number(row.discount_total),
    deliveryCharge: Number(row.delivery_charge),
    totalAmount: Number(row.total_amount),
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method,
    notes: row.notes || null,
    statusHistory: safeJsonParse(row.status_history, []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((i) => ({
      id: i.id,
      productId: i.product_id,
      productName: i.product_name_snapshot,
      productImage: i.product_image_snapshot,
      brand: i.brand_snapshot,
      isSustainable: Boolean(i.is_sustainable_snapshot),
      unitPrice: Number(i.unit_price),
      quantity: Number(i.quantity),
      selectedSize: i.selected_size,
      selectedColor: i.selected_color,
      lineTotal: Number(i.line_total)
    })),
    payment: payment
      ? {
          transactionRef: payment.transaction_ref,
          provider: payment.provider,
          method: payment.method,
          amount: Number(payment.amount),
          status: payment.status,
          isSimulated: Boolean(payment.is_simulated),
          failureReason: payment.failure_reason || null,
          createdAt: payment.created_at
        }
      : null
  };
}

export const checkout = asyncHandler(async (req, res) => {
  const data = req.body;
  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [[cart]] = await conn.execute('SELECT id FROM carts WHERE user_id = ? FOR UPDATE', [
      req.user.id
    ]);
    if (!cart) {
      throw new AppError('Your cart is empty.', 400, 'EMPTY_CART');
    }

    const [cartItems] = await conn.execute(
      `SELECT ci.id, ci.product_id, ci.quantity, ci.selected_size, ci.selected_color,
              p.name, p.brand, p.price, p.discount_percent, p.stock_quantity, p.is_active,
              ps.is_sustainable_pick,
              (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY is_primary DESC, sort_order ASC LIMIT 1) AS image_url
       FROM cart_items ci
       INNER JOIN products p ON p.id = ci.product_id
       LEFT JOIN product_sustainability ps ON ps.product_id = p.id
       WHERE ci.cart_id = ?
       FOR UPDATE`,
      [cart.id]
    );

    if (!cartItems.length) {
      throw new AppError('Your cart is empty. Add products before checking out.', 400, 'EMPTY_CART');
    }

    // Validate live stock
    let rawSubtotal = 0;
    let effectiveSubtotal = 0;
    for (const item of cartItems) {
      if (!item.is_active) {
        throw new AppError(`${item.name} is no longer available.`, 400, 'PRODUCT_UNAVAILABLE');
      }
      if (item.stock_quantity < item.quantity) {
        throw new AppError(
          `Insufficient stock for ${item.name}. Only ${item.stock_quantity} left.`,
          400,
          'INSUFFICIENT_STOCK'
        );
      }
      const unitPrice = getEffectivePrice(item.price, item.discount_percent);
      rawSubtotal += Number(item.price) * item.quantity;
      effectiveSubtotal += unitPrice * item.quantity;
    }

    const discountTotal = Number((rawSubtotal - effectiveSubtotal).toFixed(2));
    const deliveryCharge = calculateDeliveryCharge(effectiveSubtotal);
    const totalAmount = Number((effectiveSubtotal + deliveryCharge).toFixed(2));
    const shippingSnapshot = `${data.street}, ${data.city}, ${data.state} ${data.postalCode}, ${data.country}`;
    const orderNumber = generateOrderNumber();
    const txRef = generateTransactionRef(orderNumber);

    // Simulated payment outcome (NEVER collect real card details)
    const isSimulatedFailure = data.simulatePaymentFailure === true;
    const paymentStatus = isSimulatedFailure
      ? 'Failed'
      : data.paymentMethod === 'Cash on Delivery (Demo)'
        ? 'Pending'
        : 'Simulated Paid';

    const orderStatus = isSimulatedFailure ? 'Cancelled' : 'Order Placed';
    const initialHistory = [
      {
        status: orderStatus,
        note: isSimulatedFailure
          ? 'Simulated sandbox payment failed — order was not fulfilled and stock was preserved.'
          : 'Order created via EcoStyle AI checkout.',
        timestamp: new Date().toISOString()
      }
    ];

    const [orderRes] = await conn.execute(
      `INSERT INTO orders (
        order_number, user_id, address_id, shipping_name, shipping_phone, shipping_address_snapshot,
        subtotal, discount_total, delivery_charge, total_amount, status, payment_status, payment_method,
        notes, status_history
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orderNumber,
        req.user.id,
        data.addressId || null,
        data.shippingName,
        data.shippingPhone,
        shippingSnapshot,
        Number(rawSubtotal.toFixed(2)),
        discountTotal,
        deliveryCharge,
        totalAmount,
        orderStatus,
        paymentStatus,
        data.paymentMethod,
        data.notes || null,
        JSON.stringify(initialHistory)
      ]
    );
    const orderId = orderRes.insertId;

    for (const item of cartItems) {
      const unitPrice = getEffectivePrice(item.price, item.discount_percent);
      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      await conn.execute(
        `INSERT INTO order_items (
          order_id, product_id, product_name_snapshot, product_image_snapshot,
          brand_snapshot, is_sustainable_snapshot, unit_price, quantity,
          selected_size, selected_color, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.product_id,
          item.name,
          item.image_url,
          item.brand,
          item.is_sustainable_pick ? 1 : 0,
          unitPrice,
          item.quantity,
          item.selected_size,
          item.selected_color,
          lineTotal
        ]
      );

      if (!isSimulatedFailure) {
        await conn.execute(
          'UPDATE products SET stock_quantity = stock_quantity - ?, popularity_score = popularity_score + ? WHERE id = ?',
          [item.quantity, item.quantity, item.product_id]
        );
      }
    }

    await conn.execute(
      `INSERT INTO payments (order_id, user_id, transaction_ref, provider, method, amount, status, is_simulated, failure_reason)
       VALUES (?, ?, ?, 'EcoStyle Sandbox', ?, ?, ?, 1, ?)`,
      [
        orderId,
        req.user.id,
        txRef,
        data.paymentMethod,
        totalAmount,
        paymentStatus,
        isSimulatedFailure ? 'Simulated payment failure triggered by user test option.' : null
      ]
    );

    if (!isSimulatedFailure) {
      await conn.execute('DELETE FROM cart_items WHERE cart_id = ?', [cart.id]);
    }

    await conn.commit();

    const [[orderRow]] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
    const [orderItems] = await pool.execute('SELECT * FROM order_items WHERE order_id = ?', [orderId]);
    const [[payment]] = await pool.execute('SELECT * FROM payments WHERE order_id = ? LIMIT 1', [orderId]);

    if (isSimulatedFailure) {
      return res.status(402).json({
        success: false,
        code: 'SIMULATED_PAYMENT_FAILED',
        message: 'Simulated payment failed. Your cart items were preserved so you can retry checkout.',
        order: formatOrder(orderRow, orderItems, payment)
      });
    }

    res.status(201).json({
      success: true,
      message: `Order ${orderNumber} placed successfully!`,
      order: formatOrder(orderRow, orderItems, payment)
    });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const listMyOrders = asyncHandler(async (req, res) => {
  const [orders] = await pool.execute(
    'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC',
    [req.user.id]
  );

  if (!orders.length) {
    return res.json({ success: true, orders: [] });
  }

  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');
  const [items] = await pool.query(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
    orderIds
  );
  const [payments] = await pool.query(
    `SELECT * FROM payments WHERE order_id IN (${placeholders})`,
    orderIds
  );

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push(item);
  }
  const paymentByOrder = new Map();
  for (const pay of payments) paymentByOrder.set(pay.order_id, pay);

  res.json({
    success: true,
    orders: orders.map((o) => formatOrder(o, itemsByOrder.get(o.id) || [], paymentByOrder.get(o.id)))
  });
});

export const getOrderByNumber = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const [[order]] = await pool.execute('SELECT * FROM orders WHERE order_number = ?', [orderNumber]);

  if (!order) {
    throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
  }
  if (order.user_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError('You do not have permission to view this order.', 403, 'FORBIDDEN');
  }

  const [items] = await pool.execute('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
  const [[payment]] = await pool.execute('SELECT * FROM payments WHERE order_id = ? LIMIT 1', [order.id]);

  res.json({
    success: true,
    order: formatOrder(order, items, payment)
  });
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const { orderNumber } = req.params;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[order]] = await conn.execute(
      'SELECT * FROM orders WHERE order_number = ? FOR UPDATE',
      [orderNumber]
    );
    if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');
    if (order.user_id !== req.user.id && req.user.role !== 'admin') {
      throw new AppError('Not allowed to cancel this order.', 403, 'FORBIDDEN');
    }
    if (!['Order Placed', 'Confirmed'].includes(order.status)) {
      throw new AppError(
        `Orders in "${order.status}" stage cannot be cancelled.`,
        400,
        'CANNOT_CANCEL'
      );
    }

    const history = safeJsonParse(order.status_history, []);
    history.push({
      status: 'Cancelled',
      note: 'Cancelled by customer.',
      timestamp: new Date().toISOString()
    });

    const newPaymentStatus = order.payment_status === 'Simulated Paid' ? 'Refunded' : order.payment_status;
    await conn.execute(
      'UPDATE orders SET status = ?, payment_status = ?, status_history = ? WHERE id = ?',
      ['Cancelled', newPaymentStatus, JSON.stringify(history), order.id]
    );
    await conn.execute('UPDATE payments SET status = ? WHERE order_id = ?', [
      newPaymentStatus,
      order.id
    ]);

    // Restock items
    const [items] = await conn.execute('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [
      order.id
    ]);
    for (const item of items) {
      await conn.execute('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?', [
        item.quantity,
        item.product_id
      ]);
    }

    await conn.commit();
    res.json({ success: true, message: `Order ${orderNumber} cancelled and stock restored.` });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});
