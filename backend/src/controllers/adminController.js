import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeCsvCell, safeJsonParse, slugify } from '../utils/helpers.js';
import { PRODUCT_BASE_SELECT, attachImagesToProducts } from '../services/productQueryService.js';
import { saveValidatedImageBuffer } from '../middleware/upload.js';

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().nullable(),
  imageUrl: z.string().trim().max(500).optional().nullable()
});

export const adminProductSchema = z.object({
  categoryId: z.number().int().positive(),
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().min(10).max(3000),
  brand: z.string().trim().min(1).max(100),
  sku: z.string().trim().min(2).max(60),
  price: z.number().min(0),
  discountPercent: z.number().min(0).max(90).default(0),
  sizes: z.array(z.string().trim().min(1)).min(1),
  colors: z.array(z.string().trim().min(1)).min(1),
  stockQuantity: z.number().int().min(0),
  styleTags: z.array(z.string().trim()).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  tryonCompatible: z.boolean().optional().default(false),
  tryonCategory: z
    .enum(['tops', 'bottoms', 'one-pieces', 'outerwear', 'footwear', 'none'])
    .optional()
    .default('none'),
  isActive: z.boolean().optional().default(true),
  imageUrl: z.string().trim().min(1, 'Primary product image URL is required.').max(500),
  sustainability: z.object({
    isSustainablePick: z.boolean().default(false),
    ecoTier: z.enum(['conventional', 'better', 'sustainable']).default('conventional'),
    materialComposition: z.string().trim().min(2).max(255),
    attributes: z.array(z.string().trim()).default([]),
    recycledMaterialPercent: z.number().min(0).max(100).nullable().optional(),
    organicMaterialPercent: z.number().min(0).max(100).nullable().optional(),
    materialsVerified: z.boolean().default(false),
    packagingInfo: z.string().trim().min(2).max(255),
    durabilityInfo: z.string().trim().min(2).max(255),
    certificationName: z.string().trim().max(180).nullable().optional(),
    certificationVerified: z.boolean().default(false),
    brandSustainabilityInfo: z.string().trim().max(1000).nullable().optional(),
    verificationNotes: z.string().trim().max(1000).nullable().optional()
  })
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(250).optional()
});

export const getAnalytics = asyncHandler(async (_req, res) => {
  const [[kpi]] = await pool.execute(`
    SELECT
      COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN total_amount ELSE 0 END), 0) AS total_sales,
      COUNT(*) AS total_orders,
      SUM(CASE WHEN status = 'Delivered' THEN 1 ELSE 0 END) AS delivered_orders,
      SUM(CASE WHEN status IN ('Order Placed','Confirmed','Packed','Shipped','Out for Delivery') THEN 1 ELSE 0 END) AS active_orders
    FROM orders
  `);

  const [[custCount]] = await pool.execute(
    "SELECT COUNT(*) AS total_customers FROM users WHERE role = 'customer'"
  );

  const [[sustSales]] = await pool.execute(`
    SELECT
      COALESCE(SUM(CASE WHEN oi.is_sustainable_snapshot = 1 THEN oi.line_total ELSE 0 END), 0) AS sustainable_revenue,
      COALESCE(SUM(oi.line_total), 0) AS total_item_revenue,
      COALESCE(SUM(CASE WHEN oi.is_sustainable_snapshot = 1 THEN oi.quantity ELSE 0 END), 0) AS sustainable_units,
      COALESCE(SUM(oi.quantity), 0) AS total_units
    FROM order_items oi
    INNER JOIN orders o ON o.id = oi.order_id
    WHERE o.status <> 'Cancelled'
  `);

  const [bestSellers] = await pool.execute(`
    SELECT
      p.id, p.name, p.brand, p.slug, p.stock_quantity, p.price, p.discount_percent,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN oi.quantity ELSE 0 END), 0) AS units_sold,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN oi.line_total ELSE 0 END), 0) AS revenue
    FROM products p
    LEFT JOIN order_items oi ON oi.product_id = p.id
    LEFT JOIN orders o ON o.id = oi.order_id
    GROUP BY p.id
    ORDER BY units_sold DESC, revenue DESC, p.popularity_score DESC
    LIMIT 6
  `);

  const [lowStock] = await pool.execute(`
    SELECT p.id, p.name, p.sku, p.stock_quantity, c.name AS category_name
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.is_active = 1 AND p.stock_quantity <= 10
    ORDER BY p.stock_quantity ASC
    LIMIT 10
  `);

  const [categorySales] = await pool.execute(`
    SELECT
      c.name AS category,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN oi.line_total ELSE 0 END), 0) AS revenue,
      COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN oi.quantity ELSE 0 END), 0) AS units
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    LEFT JOIN order_items oi ON oi.product_id = p.id
    LEFT JOIN orders o ON o.id = oi.order_id
    GROUP BY c.id
    ORDER BY revenue DESC
  `);

  const [salesByDate] = await pool.execute(`
    SELECT
      DATE(created_at) AS date,
      SUM(CASE WHEN status <> 'Cancelled' THEN total_amount ELSE 0 END) AS sales,
      COUNT(*) AS orders
    FROM orders
    GROUP BY DATE(created_at)
    ORDER BY date ASC
    LIMIT 14
  `);

  const totalItemRev = Number(sustSales.total_item_revenue || 0);
  const sustRev = Number(sustSales.sustainable_revenue || 0);

  res.json({
    success: true,
    summary: {
      totalSales: Number(kpi.total_sales || 0),
      totalOrders: Number(kpi.total_orders || 0),
      deliveredOrders: Number(kpi.delivered_orders || 0),
      activeOrders: Number(kpi.active_orders || 0),
      totalCustomers: Number(custCount.total_customers || 0),
      lowStockCount: lowStock.length,
      sustainableRevenue: sustRev,
      conventionalRevenue: Math.max(0, Number((totalItemRev - sustRev).toFixed(2))),
      sustainableSharePercent:
        totalItemRev > 0 ? Number(((sustRev / totalItemRev) * 100).toFixed(1)) : 0,
      sustainableUnits: Number(sustSales.sustainable_units || 0),
      totalUnits: Number(sustSales.total_units || 0)
    },
    bestSellers: bestSellers.map((b) => ({
      id: b.id,
      name: b.name,
      brand: b.brand,
      slug: b.slug,
      stockQuantity: Number(b.stock_quantity),
      unitsSold: Number(b.units_sold || 0),
      revenue: Number(b.revenue || 0)
    })),
    lowStock: lowStock.map((l) => ({
      id: l.id,
      name: l.name,
      sku: l.sku,
      stockQuantity: Number(l.stock_quantity),
      categoryName: l.category_name
    })),
    categorySales: categorySales.map((c) => ({
      category: c.category,
      revenue: Number(c.revenue || 0),
      units: Number(c.units || 0)
    })),
    salesTrend: salesByDate.map((d) => ({
      date: typeof d.date === 'string' ? d.date : new Date(d.date).toISOString().slice(0, 10),
      sales: Number(d.sales || 0),
      orders: Number(d.orders || 0)
    }))
  });
});

export const exportCsv = asyncHandler(async (req, res) => {
  const type = String(req.query.type || 'orders');
  let csv = '';

  if (type === 'products') {
    const [rows] = await pool.execute(`
      SELECT p.id, p.sku, p.name, p.brand, c.name AS category, p.price, p.discount_percent,
             p.stock_quantity, ps.eco_tier, ps.is_sustainable_pick, ps.materials_verified
      FROM products p
      INNER JOIN categories c ON c.id = p.category_id
      LEFT JOIN product_sustainability ps ON ps.product_id = p.id
      ORDER BY p.id ASC
    `);
    const headers = ['ID', 'SKU', 'Name', 'Brand', 'Category', 'Price', 'Discount%', 'Stock', 'EcoTier', 'SustainablePick', 'MaterialsVerified'];
    csv = [
      headers.join(','),
      ...rows.map((r) =>
        [r.id, r.sku, r.name, r.brand, r.category, r.price, r.discount_percent, r.stock_quantity, r.eco_tier, r.is_sustainable_pick ? 'Yes' : 'No', r.materials_verified ? 'Verified' : 'Unverified']
          .map(escapeCsvCell)
          .join(',')
      )
    ].join('\n');
  } else {
    const [rows] = await pool.execute(`
      SELECT order_number, shipping_name, status, payment_status, payment_method,
             subtotal, discount_total, delivery_charge, total_amount, created_at
      FROM orders
      ORDER BY created_at DESC
    `);
    const headers = ['OrderNumber', 'Customer', 'Status', 'PaymentStatus', 'PaymentMethod', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Date'];
    csv = [
      headers.join(','),
      ...rows.map((r) =>
        [r.order_number, r.shipping_name, r.status, r.payment_status, r.payment_method, r.subtotal, r.discount_total, r.delivery_charge, r.total_amount, new Date(r.created_at).toISOString()]
          .map(escapeCsvCell)
          .join(',')
      )
    ].join('\n');
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="ecostyle-${type}-report.csv"`);
  res.send(csv);
});

export const adminListProducts = asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(`${PRODUCT_BASE_SELECT} ORDER BY p.created_at DESC, p.id DESC`);
  const products = await attachImagesToProducts(rows);
  res.json({ success: true, products });
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const data = req.body;
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const baseSlug = slugify(data.name);
    const [[existingSlug]] = await conn.execute('SELECT id FROM products WHERE slug = ?', [baseSlug]);
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const [pRes] = await conn.execute(
      `INSERT INTO products (
        category_id, name, slug, description, brand, sku, price, discount_percent,
        sizes, colors, stock_quantity, style_tags, is_featured, is_trending,
        tryon_compatible, tryon_category, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.categoryId,
        data.name,
        finalSlug,
        data.description,
        data.brand,
        data.sku,
        data.price,
        data.discountPercent,
        JSON.stringify(data.sizes),
        JSON.stringify(data.colors),
        data.stockQuantity,
        JSON.stringify(data.styleTags || []),
        data.isFeatured ? 1 : 0,
        data.isTrending ? 1 : 0,
        data.tryonCompatible ? 1 : 0,
        data.tryonCategory,
        data.isActive ? 1 : 0
      ]
    );
    const productId = pRes.insertId;

    await conn.execute(
      `INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order)
       VALUES (?, ?, ?, 1, 1)`,
      [productId, data.imageUrl, data.name]
    );

    const s = data.sustainability;
    await conn.execute(
      `INSERT INTO product_sustainability (
        product_id, is_sustainable_pick, eco_tier, material_composition, sustainability_attributes,
        recycled_material_percent, organic_material_percent, materials_verified, packaging_info,
        durability_info, certification_name, certification_verified, brand_sustainability_info, verification_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        productId,
        s.isSustainablePick ? 1 : 0,
        s.ecoTier,
        s.materialComposition,
        JSON.stringify(s.attributes || []),
        s.recycledMaterialPercent ?? null,
        s.organicMaterialPercent ?? null,
        s.materialsVerified ? 1 : 0,
        s.packagingInfo,
        s.durabilityInfo,
        s.certificationName || null,
        s.certificationVerified ? 1 : 0,
        s.brandSustainabilityInfo || null,
        s.verificationNotes || null
      ]
    );

    await conn.commit();
    res.status(201).json({ success: true, id: productId, slug: finalSlug, message: 'Product added.' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const data = req.body;

  const [[existing]] = await pool.execute('SELECT id FROM products WHERE id = ?', [productId]);
  if (!existing) throw new AppError('Product not found.', 404, 'NOT_FOUND');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute(
      `UPDATE products SET
        category_id = ?, name = ?, description = ?, brand = ?, sku = ?, price = ?, discount_percent = ?,
        sizes = ?, colors = ?, stock_quantity = ?, style_tags = ?, is_featured = ?, is_trending = ?,
        tryon_compatible = ?, tryon_category = ?, is_active = ?
       WHERE id = ?`,
      [
        data.categoryId,
        data.name,
        data.description,
        data.brand,
        data.sku,
        data.price,
        data.discountPercent,
        JSON.stringify(data.sizes),
        JSON.stringify(data.colors),
        data.stockQuantity,
        JSON.stringify(data.styleTags || []),
        data.isFeatured ? 1 : 0,
        data.isTrending ? 1 : 0,
        data.tryonCompatible ? 1 : 0,
        data.tryonCategory,
        data.isActive ? 1 : 0,
        productId
      ]
    );

    const [[primaryImg]] = await conn.execute(
      'SELECT id FROM product_images WHERE product_id = ? AND is_primary = 1 LIMIT 1',
      [productId]
    );
    if (primaryImg) {
      await conn.execute('UPDATE product_images SET image_url = ?, alt_text = ? WHERE id = ?', [
        data.imageUrl,
        data.name,
        primaryImg.id
      ]);
    } else {
      await conn.execute(
        'INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (?, ?, ?, 1, 1)',
        [productId, data.imageUrl, data.name]
      );
    }

    const s = data.sustainability;
    await conn.execute(
      `INSERT INTO product_sustainability (
        product_id, is_sustainable_pick, eco_tier, material_composition, sustainability_attributes,
        recycled_material_percent, organic_material_percent, materials_verified, packaging_info,
        durability_info, certification_name, certification_verified, brand_sustainability_info, verification_notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        is_sustainable_pick = VALUES(is_sustainable_pick),
        eco_tier = VALUES(eco_tier),
        material_composition = VALUES(material_composition),
        sustainability_attributes = VALUES(sustainability_attributes),
        recycled_material_percent = VALUES(recycled_material_percent),
        organic_material_percent = VALUES(organic_material_percent),
        materials_verified = VALUES(materials_verified),
        packaging_info = VALUES(packaging_info),
        durability_info = VALUES(durability_info),
        certification_name = VALUES(certification_name),
        certification_verified = VALUES(certification_verified),
        brand_sustainability_info = VALUES(brand_sustainability_info),
        verification_notes = VALUES(verification_notes)`,
      [
        productId,
        s.isSustainablePick ? 1 : 0,
        s.ecoTier,
        s.materialComposition,
        JSON.stringify(s.attributes || []),
        s.recycledMaterialPercent ?? null,
        s.organicMaterialPercent ?? null,
        s.materialsVerified ? 1 : 0,
        s.packagingInfo,
        s.durabilityInfo,
        s.certificationName || null,
        s.certificationVerified ? 1 : 0,
        s.brandSustainabilityInfo || null,
        s.verificationNotes || null
      ]
    );

    await conn.commit();
    res.json({ success: true, message: 'Product updated.' });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const adminDeleteProduct = asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const [[hasOrders]] = await pool.execute(
    'SELECT COUNT(*) AS cnt FROM order_items WHERE product_id = ?',
    [productId]
  );

  if (Number(hasOrders.cnt) > 0) {
    // Preserve order history integrity via soft delete
    await pool.execute('UPDATE products SET is_active = 0 WHERE id = ?', [productId]);
    return res.json({
      success: true,
      softDeleted: true,
      message: 'Product has historical orders, so it was archived (hidden from storefront) to preserve order records.'
    });
  }

  const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [productId]);
  if (result.affectedRows === 0) throw new AppError('Product not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Product deleted.' });
});

export const adminUploadProductImage = asyncHandler(async (req, res) => {
  const publicPath = saveValidatedImageBuffer(req.file.buffer, req.detectedImageFormat, 'product');
  res.status(201).json({
    success: true,
    imageUrl: publicPath,
    message: 'Image uploaded successfully.'
  });
});

export const adminCreateCategory = asyncHandler(async (req, res) => {
  const { name, description, imageUrl } = req.body;
  const slug = slugify(name);
  const [result] = await pool.execute(
    'INSERT INTO categories (name, slug, description, image_url) VALUES (?, ?, ?, ?)',
    [name, slug, description || null, imageUrl || null]
  );
  res.status(201).json({ success: true, id: result.insertId, slug, message: 'Category created.' });
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { name, description, imageUrl } = req.body;
  const [result] = await pool.execute(
    'UPDATE categories SET name = ?, slug = ?, description = ?, image_url = ? WHERE id = ?',
    [name, slugify(name), description || null, imageUrl || null, id]
  );
  if (result.affectedRows === 0) throw new AppError('Category not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Category updated.' });
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[count]] = await pool.execute('SELECT COUNT(*) AS cnt FROM products WHERE category_id = ?', [id]);
  if (Number(count.cnt) > 0) {
    throw new AppError('Cannot delete a category that still contains products.', 400, 'CATEGORY_IN_USE');
  }
  const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError('Category not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Category deleted.' });
});

export const adminListOrders = asyncHandler(async (req, res) => {
  const statusFilter = req.query.status;
  const params = [];
  let whereSql = '';
  if (statusFilter && statusFilter !== 'all') {
    whereSql = 'WHERE o.status = ?';
    params.push(String(statusFilter));
  }

  const [orders] = await pool.query(
    `SELECT o.*, u.email AS customer_email
     FROM orders o
     INNER JOIN users u ON u.id = o.user_id
     ${whereSql}
     ORDER BY o.created_at DESC`,
    params
  );

  if (!orders.length) return res.json({ success: true, orders: [] });

  const orderIds = orders.map((o) => o.id);
  const placeholders = orderIds.map(() => '?').join(',');
  const [items] = await pool.query(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
    orderIds
  );

  const itemsByOrder = new Map();
  for (const item of items) {
    if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
    itemsByOrder.get(item.order_id).push(item);
  }

  res.json({
    success: true,
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.order_number,
      customerName: o.shipping_name,
      customerEmail: o.customer_email,
      customerPhone: o.shipping_phone,
      shippingAddress: o.shipping_address_snapshot,
      totalAmount: Number(o.total_amount),
      status: o.status,
      paymentStatus: o.payment_status,
      paymentMethod: o.payment_method,
      statusHistory: safeJsonParse(o.status_history, []),
      createdAt: o.created_at,
      items: (itemsByOrder.get(o.id) || []).map((i) => ({
        id: i.id,
        productName: i.product_name_snapshot,
        quantity: i.quantity,
        unitPrice: Number(i.unit_price),
        selectedSize: i.selected_size,
        selectedColor: i.selected_color
      }))
    }))
  });
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const orderId = Number(req.params.id);
  const { status, note } = req.body;

  const [[order]] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
  if (!order) throw new AppError('Order not found.', 404, 'ORDER_NOT_FOUND');

  const history = safeJsonParse(order.status_history, []);
  history.push({
    status,
    note: note || `Status updated to ${status} by store administrator.`,
    timestamp: new Date().toISOString()
  });

  await pool.execute('UPDATE orders SET status = ?, status_history = ? WHERE id = ?', [
    status,
    JSON.stringify(history),
    orderId
  ]);

  res.json({
    success: true,
    message: `Order ${order.order_number} updated to "${status}".`,
    status,
    statusHistory: history
  });
});

export const adminListCustomers = asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(`
    SELECT u.id, u.name, u.email, u.phone, u.created_at,
           COUNT(o.id) AS order_count,
           COALESCE(SUM(CASE WHEN o.status <> 'Cancelled' THEN o.total_amount ELSE 0 END), 0) AS total_spent
    FROM users u
    LEFT JOIN orders o ON o.user_id = u.id
    WHERE u.role = 'customer'
    GROUP BY u.id
    ORDER BY u.created_at DESC
  `);
  res.json({
    success: true,
    customers: rows.map((r) => ({
      id: r.id,
      name: r.name,
      email: r.email,
      phone: r.phone,
      orderCount: Number(r.order_count || 0),
      totalSpent: Number(r.total_spent || 0),
      createdAt: r.created_at
    }))
  });
});
