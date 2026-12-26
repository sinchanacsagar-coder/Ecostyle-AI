import { pool } from '../config/db.js';
import { formatProductRow } from '../utils/helpers.js';

export const PRODUCT_BASE_SELECT = `
  SELECT
    p.*,
    c.name AS category_name,
    c.slug AS category_slug,
    ps.is_sustainable_pick,
    ps.eco_tier,
    ps.material_composition,
    ps.sustainability_attributes,
    ps.recycled_material_percent,
    ps.organic_material_percent,
    ps.materials_verified,
    ps.packaging_info,
    ps.durability_info,
    ps.certification_name,
    ps.certification_verified,
    ps.brand_sustainability_info,
    ps.verification_notes
  FROM products p
  INNER JOIN categories c ON c.id = p.category_id
  LEFT JOIN product_sustainability ps ON ps.product_id = p.id
`;

export async function attachImagesToProducts(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');
  const [imageRows] = await pool.query(
    `SELECT * FROM product_images WHERE product_id IN (${placeholders}) ORDER BY is_primary DESC, sort_order ASC, id ASC`,
    ids
  );

  const byProduct = new Map();
  for (const img of imageRows) {
    if (!byProduct.has(img.product_id)) byProduct.set(img.product_id, []);
    byProduct.get(img.product_id).push(img);
  }

  return rows.map((row) => formatProductRow(row, byProduct.get(row.id) || []));
}

export async function getProductByIdOrSlug(identifier, includeInactive = false) {
  const isNumeric = /^\d+$/.test(String(identifier));
  const whereField = isNumeric ? 'p.id = ?' : 'p.slug = ?';
  const activeClause = includeInactive ? '' : 'AND p.is_active = 1';
  const [rows] = await pool.execute(
    `${PRODUCT_BASE_SELECT} WHERE ${whereField} ${activeClause} LIMIT 1`,
    [identifier]
  );
  if (!rows.length) return null;
  const formatted = await attachImagesToProducts(rows);
  return formatted[0];
}
