import { z } from 'zod';
import { pool } from '../config/db.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { generateVirtualTryOn, getTryonStatus } from '../services/tryonService.js';
import { getProductByIdOrSlug } from '../services/productQueryService.js';

export const saveTryonSchema = z.object({
  productId: z.number().int().positive(),
  providerName: z.string().trim().min(1).max(60),
  resultImageUrl: z.string().trim().min(10, 'Result image is required.'),
  consentGiven: z.boolean().refine((val) => val === true, {
    message: 'User consent is required to save this result.'
  })
});

export const tryonStatus = asyncHandler(async (_req, res) => {
  res.json({
    success: true,
    ...getTryonStatus()
  });
});

export const runTryon = asyncHandler(async (req, res) => {
  const productId = Number(req.body.productId);
  const consentGiven = req.body.consent === 'true' || req.body.consent === true;

  if (!consentGiven) {
    throw new AppError(
      'You must confirm photo processing consent before using AI Virtual Try-On.',
      400,
      'CONSENT_REQUIRED'
    );
  }
  if (!Number.isInteger(productId) || productId <= 0) {
    throw new AppError('Please select a valid clothing product.', 400, 'INVALID_PRODUCT');
  }

  const product = await getProductByIdOrSlug(productId);
  if (!product) {
    throw new AppError('Selected product was not found.', 404, 'PRODUCT_NOT_FOUND');
  }
  if (!product.tryonCompatible) {
    throw new AppError(
      'This item is not compatible with garment Virtual Try-On. Please select clothing items (tops, dresses, jackets, or trousers).',
      400,
      'NOT_TRYON_COMPATIBLE'
    );
  }

  // Note: req.file.buffer is held ONLY in RAM and discarded immediately after provider call!
  try {
    const result = await generateVirtualTryOn({
      personBuffer: req.file.buffer,
      imageFormat: req.detectedImageFormat,
      garmentUrl: product.primaryImage,
      category: product.tryonCategory,
      productName: product.name
    });

    // Log anonymous ephemeral attempt (no user photo, no result stored unless explicitly saved)
    await pool.execute(
      `INSERT INTO virtual_tryon_history (user_id, product_id, provider_name, status, result_image_url, user_saved, consent_given, consent_timestamp)
       VALUES (?, ?, ?, 'completed', NULL, 0, 1, NOW())`,
      [req.user?.id || null, product.id, result.provider]
    );

    res.json({
      success: true,
      resultImageUrl: result.imageUrl,
      provider: result.provider,
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        effectivePrice: product.effectivePrice,
        primaryImage: product.primaryImage
      },
      privacyNote:
        'Your uploaded photograph was processed in memory and was NOT saved to our servers.'
    });
  } catch (err) {
    if (err.code !== 'TRYON_NOT_CONFIGURED') {
      await pool.execute(
        `INSERT INTO virtual_tryon_history (user_id, product_id, provider_name, status, result_image_url, user_saved, consent_given, consent_timestamp, error_message)
         VALUES (?, ?, ?, 'failed', NULL, 0, 1, NOW(), ?)`,
        [req.user?.id || null, product.id, process.env.TRYON_PROVIDER || 'none', String(err.message).slice(0, 250)]
      );
    }
    throw err;
  }
});

export const saveTryonResult = asyncHandler(async (req, res) => {
  const { productId, providerName, resultImageUrl } = req.body;
  const [[product]] = await pool.execute('SELECT id FROM products WHERE id = ?', [productId]);
  if (!product) throw new AppError('Product not found.', 404, 'PRODUCT_NOT_FOUND');

  const [result] = await pool.execute(
    `INSERT INTO virtual_tryon_history (user_id, product_id, provider_name, status, result_image_url, user_saved, consent_given, consent_timestamp)
     VALUES (?, ?, ?, 'completed', ?, 1, 1, NOW())`,
    [req.user.id, productId, providerName, resultImageUrl]
  );

  res.status(201).json({
    success: true,
    id: result.insertId,
    message: 'Virtual try-on result saved to your profile.'
  });
});

export const getTryonHistory = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT h.id, h.product_id, h.provider_name, h.status, h.result_image_url, h.created_at,
            p.name AS product_name, p.slug AS product_slug, p.price, p.discount_percent,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY is_primary DESC LIMIT 1) AS product_image
     FROM virtual_tryon_history h
     INNER JOIN products p ON p.id = h.product_id
     WHERE h.user_id = ? AND h.user_saved = 1
     ORDER BY h.created_at DESC`,
    [req.user.id]
  );

  res.json({
    success: true,
    history: rows.map((r) => ({
      id: r.id,
      productId: r.product_id,
      productName: r.product_name,
      productSlug: r.product_slug,
      productImage: r.product_image,
      providerName: r.provider_name,
      resultImageUrl: r.result_image_url,
      createdAt: r.created_at
    }))
  });
});

export const deleteTryonHistory = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [result] = await pool.execute(
    'DELETE FROM virtual_tryon_history WHERE id = ? AND user_id = ?',
    [id, req.user.id]
  );
  if (result.affectedRows === 0) throw new AppError('Saved try-on item not found.', 404, 'NOT_FOUND');
  res.json({ success: true, message: 'Saved result removed.' });
});
