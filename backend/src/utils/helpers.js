import crypto from 'crypto';

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function safeJsonParse(value, fallback = []) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

export function getEffectivePrice(price, discountPercent = 0) {
  const p = Number(price || 0);
  const d = Number(discountPercent || 0);
  if (d <= 0) return Number(p.toFixed(2));
  return Number((p * (1 - d / 100)).toFixed(2));
}

export function calculateDeliveryCharge(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= 1499 ? 0 : 99;
}

export function generateOrderNumber() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ECO-${y}${m}${d}-${rand}`;
}

export function generateTransactionRef(orderNumber) {
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `TXN-${orderNumber}-${rand}`;
}

export function formatProductRow(row, images = []) {
  const effectivePrice = getEffectivePrice(row.price, row.discount_percent);
  const primaryImage =
    images.find((img) => img.is_primary)?.image_url ||
    images[0]?.image_url ||
    row.primary_image ||
    null;

  return {
    id: row.id,
    categoryId: row.category_id,
    categoryName: row.category_name || null,
    categorySlug: row.category_slug || null,
    name: row.name,
    slug: row.slug,
    description: row.description,
    brand: row.brand,
    sku: row.sku,
    price: Number(row.price),
    discountPercent: Number(row.discount_percent || 0),
    effectivePrice,
    sizes: safeJsonParse(row.sizes, []),
    colors: safeJsonParse(row.colors, []),
    stockQuantity: Number(row.stock_quantity || 0),
    ratingAvg: Number(row.rating_avg || 0),
    reviewCount: Number(row.review_count || 0),
    popularityScore: Number(row.popularity_score || 0),
    styleTags: safeJsonParse(row.style_tags, []),
    isFeatured: Boolean(row.is_featured),
    isTrending: Boolean(row.is_trending),
    tryonCompatible: Boolean(row.tryon_compatible),
    tryonCategory: row.tryon_category || 'none',
    isActive: Boolean(row.is_active),
    primaryImage,
    images: images.map((img) => ({
      id: img.id,
      imageUrl: img.image_url,
      altText: img.alt_text,
      colorVariant: img.color_variant,
      isPrimary: Boolean(img.is_primary),
      sortOrder: img.sort_order
    })),
    sustainability: {
      isSustainablePick: Boolean(row.is_sustainable_pick),
      ecoTier: row.eco_tier || 'conventional',
      materialComposition: row.material_composition || 'Not specified',
      attributes: safeJsonParse(row.sustainability_attributes, []),
      recycledMaterialPercent:
        row.recycled_material_percent !== null && row.recycled_material_percent !== undefined
          ? Number(row.recycled_material_percent)
          : null,
      organicMaterialPercent:
        row.organic_material_percent !== null && row.organic_material_percent !== undefined
          ? Number(row.organic_material_percent)
          : null,
      materialsVerified: Boolean(row.materials_verified),
      packagingInfo: row.packaging_info || 'Not specified',
      durabilityInfo: row.durability_info || 'Not specified',
      certificationName: row.certification_name || null,
      certificationVerified: Boolean(row.certification_verified),
      brandSustainabilityInfo: row.brand_sustainability_info || null,
      verificationNotes: row.verification_notes || 'No independent verification data supplied.'
    },
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
