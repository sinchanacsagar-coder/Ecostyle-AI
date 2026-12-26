import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import {
  PRODUCT_BASE_SELECT,
  attachImagesToProducts,
  getProductByIdOrSlug
} from '../services/productQueryService.js';
import { findGreenerAlternatives } from '../services/ecoService.js';

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, 'Please add a review title.').max(140),
  comment: z.string().trim().min(5, 'Please write a short review comment.').max(1200)
});

export const listCategories = asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(`
    SELECT c.*, COUNT(p.id) AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
    GROUP BY c.id
    ORDER BY c.id ASC
  `);
  res.json({
    success: true,
    categories: rows.map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      imageUrl: r.image_url,
      productCount: Number(r.product_count || 0)
    }))
  });
});

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    size,
    color,
    ecoFilter,
    sustainableOnly,
    verifiedOnly,
    featured,
    trending,
    tryonOnly,
    inStockOnly,
    sort = 'popular',
    page = '1',
    limit = '24'
  } = req.query;

  const conditions = ['p.is_active = 1'];
  const params = [];

  if (search && String(search).trim()) {
    const q = `%${String(search).trim()}%`;
    conditions.push('(p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ? OR c.name LIKE ?)');
    params.push(q, q, q, q);
  }

  if (category && category !== 'all') {
    if (/^\d+$/.test(String(category))) {
      conditions.push('p.category_id = ?');
      params.push(Number(category));
    } else {
      conditions.push('c.slug = ?');
      params.push(String(category));
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    conditions.push('ROUND(p.price * (1 - p.discount_percent / 100), 2) >= ?');
    params.push(Number(minPrice));
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    conditions.push('ROUND(p.price * (1 - p.discount_percent / 100), 2) <= ?');
    params.push(Number(maxPrice));
  }

  if (size && size !== 'all') {
    conditions.push('JSON_CONTAINS(p.sizes, JSON_QUOTE(?))');
    params.push(String(size));
  }

  if (color && color !== 'all') {
    conditions.push('LOWER(CAST(p.colors AS CHAR)) LIKE ?');
    params.push(`%${String(color).toLowerCase()}%`);
  }

  if (sustainableOnly === 'true' || sustainableOnly === '1') {
    conditions.push('ps.is_sustainable_pick = 1');
  }

  if (verifiedOnly === 'true' || verifiedOnly === '1') {
    conditions.push('(ps.materials_verified = 1 OR ps.certification_verified = 1)');
  }

  if (ecoFilter && ecoFilter !== 'all') {
    const filters = String(ecoFilter)
      .split(',')
      .map((f) => f.trim())
      .filter(Boolean);
    for (const f of filters) {
      conditions.push('JSON_CONTAINS(ps.sustainability_attributes, JSON_QUOTE(?))');
      params.push(f);
    }
  }

  if (featured === 'true' || featured === '1') conditions.push('p.is_featured = 1');
  if (trending === 'true' || trending === '1') conditions.push('p.is_trending = 1');
  if (tryonOnly === 'true' || tryonOnly === '1') conditions.push('p.tryon_compatible = 1');
  if (inStockOnly === 'true' || inStockOnly === '1') conditions.push('p.stock_quantity > 0');

  let orderBy = 'p.popularity_score DESC, p.id DESC';
  switch (sort) {
    case 'price_asc':
      orderBy = 'ROUND(p.price * (1 - p.discount_percent / 100), 2) ASC';
      break;
    case 'price_desc':
      orderBy = 'ROUND(p.price * (1 - p.discount_percent / 100), 2) DESC';
      break;
    case 'rating':
      orderBy = 'p.rating_avg DESC, p.review_count DESC';
      break;
    case 'newest':
      orderBy = 'p.created_at DESC, p.id DESC';
      break;
    default:
      orderBy = 'p.popularity_score DESC, p.id DESC';
  }

  const pageNum = Math.max(1, Number.parseInt(String(page), 10) || 1);
  const limitNum = Math.min(50, Math.max(1, Number.parseInt(String(limit), 10) || 24));
  const offset = (pageNum - 1) * limitNum;
  const whereSql = conditions.join(' AND ');

  const [[countRow]] = await pool.query(
    `SELECT COUNT(*) AS total
     FROM products p
     INNER JOIN categories c ON c.id = p.category_id
     LEFT JOIN product_sustainability ps ON ps.product_id = p.id
     WHERE ${whereSql}`,
    params
  );

  const [rows] = await pool.query(
    `${PRODUCT_BASE_SELECT} WHERE ${whereSql} ORDER BY ${orderBy} LIMIT ? OFFSET ?`,
    [...params, limitNum, offset]
  );

  const products = await attachImagesToProducts(rows);

  res.json({
    success: true,
    products,
    pagination: {
      total: Number(countRow.total || 0),
      page: pageNum,
      limit: limitNum,
      totalPages: Math.max(1, Math.ceil(Number(countRow.total || 0) / limitNum))
    }
  });
});

export const getProductDetail = asyncHandler(async (req, res) => {
  const product = await getProductByIdOrSlug(req.params.slug);
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }

  const [reviewRows] = await pool.execute(
    `SELECT r.id, r.rating, r.title, r.comment, r.created_at, u.name AS user_name
     FROM reviews r
     INNER JOIN users u ON u.id = r.user_id
     WHERE r.product_id = ?
     ORDER BY r.created_at DESC`,
    [product.id]
  );

  const alternatives = await findGreenerAlternatives(product, 3);

  res.json({
    success: true,
    product,
    reviews: reviewRows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      userName: r.user_name,
      createdAt: r.created_at
    })),
    greenerAlternatives: alternatives
  });
});

export const getAlternatives = asyncHandler(async (req, res) => {
  const product = await getProductByIdOrSlug(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  const alternatives = await findGreenerAlternatives(product, 3);
  res.json({
    success: true,
    originalProduct: product,
    alternatives
  });
});

export const upsertReview = asyncHandler(async (req, res) => {
  const productId = Number(req.params.id);
  const { rating, title, comment } = req.body;

  const [[product]] = await pool.execute('SELECT id FROM products WHERE id = ? AND is_active = 1', [productId]);
  if (!product) throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');

  await pool.execute(
    `INSERT INTO reviews (product_id, user_id, rating, title, comment)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE rating = VALUES(rating), title = VALUES(title), comment = VALUES(comment)`,
    [productId, req.user.id, rating, title, comment]
  );

  const [[stats]] = await pool.execute(
    'SELECT AVG(rating) AS avg_rating, COUNT(*) AS cnt FROM reviews WHERE product_id = ?',
    [productId]
  );

  await pool.execute(
    'UPDATE products SET rating_avg = ?, review_count = ? WHERE id = ?',
    [Number(stats.avg_rating || 0).toFixed(2), Number(stats.cnt || 0), productId]
  );

  res.status(201).json({
    success: true,
    message: 'Review saved. Thank you for sharing your feedback!'
  });
});

export const listFeaturedReviews = asyncHandler(async (_req, res) => {
  const [rows] = await pool.execute(`
    SELECT r.id, r.rating, r.title, r.comment, r.created_at, u.name AS user_name,
           p.name AS product_name, p.slug AS product_slug
    FROM reviews r
    INNER JOIN users u ON u.id = r.user_id
    INNER JOIN products p ON p.id = r.product_id
    ORDER BY r.rating DESC, r.created_at DESC
    LIMIT 6
  `);
  res.json({
    success: true,
    reviews: rows.map((r) => ({
      id: r.id,
      rating: r.rating,
      title: r.title,
      comment: r.comment,
      userName: r.user_name,
      productName: r.product_name,
      productSlug: r.product_slug,
      createdAt: r.created_at
    }))
  });
});
