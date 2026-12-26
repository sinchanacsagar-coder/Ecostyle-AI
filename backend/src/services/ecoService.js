import { pool } from '../config/db.js';
import { PRODUCT_BASE_SELECT, attachImagesToProducts } from './productQueryService.js';

function tokenize(values = []) {
  const set = new Set();
  for (const val of values) {
    for (const token of String(val || '').toLowerCase().split(/[^a-z0-9]+/)) {
      if (token.length >= 2) set.add(token);
    }
  }
  return set;
}

function buildReasonsAndBenefits(original, candidate) {
  const reasons = [];
  const benefits = [];

  const origPrice = original.effectivePrice;
  const candPrice = candidate.effectivePrice;
  const diff = candPrice - origPrice;

  if (diff < -1) {
    reasons.push(`Saves ₹${Math.abs(Math.round(diff))} compared to the original item`);
  } else if (diff <= 1) {
    reasons.push('Same effective price point');
  } else if (diff <= origPrice * 0.25) {
    reasons.push(`Within +₹${Math.round(diff)} of the original price`);
  }

  const origTags = new Set(original.styleTags.map((t) => String(t).toLowerCase()));
  const sharedTags = candidate.styleTags.filter((t) => origTags.has(String(t).toLowerCase()));
  if (sharedTags.length > 0) {
    reasons.push(`Matches style profile (${sharedTags.slice(0, 3).join(', ')})`);
  } else if (candidate.categoryId === original.categoryId) {
    reasons.push(`Same category (${candidate.categoryName})`);
  }

  const attrs = candidate.sustainability.attributes || [];
  if (attrs.includes('organic')) benefits.push('Organic-fibre option listed');
  if (attrs.includes('recycled')) benefits.push('Contains reclaimed / recycled fibres');
  if (attrs.includes('vegan')) benefits.push('Animal-free (vegan) material choice');
  if (attrs.includes('low-packaging')) benefits.push('Lower-plastic / kraft packaging noted');
  if (attrs.includes('durable')) benefits.push('Highlighted for longer garment durability');

  if (candidate.ratingAvg > original.ratingAvg) {
    reasons.push(`Higher customer rating (${candidate.ratingAvg.toFixed(1)} vs ${original.ratingAvg.toFixed(1)})`);
  }

  if (!candidate.sustainability.materialsVerified) {
    benefits.push('Note: material claims are unverified demo metadata');
  }

  return {
    reasons: reasons.length ? reasons : ['Higher-tier sustainability profile in this category'],
    benefits: benefits.length ? benefits : [candidate.sustainability.materialComposition]
  };
}

export async function findGreenerAlternatives(originalProduct, limit = 3) {
  const [rows] = await pool.execute(
    `${PRODUCT_BASE_SELECT}
     WHERE p.is_active = 1
       AND p.id <> ?
       AND (ps.eco_tier IN ('sustainable', 'better') OR ps.is_sustainable_pick = 1)
     ORDER BY p.popularity_score DESC`,
    [originalProduct.id]
  );

  const candidates = await attachImagesToProducts(rows);
  const origTokens = tokenize([
    originalProduct.name,
    originalProduct.tryonCategory,
    ...(originalProduct.styleTags || [])
  ]);

  const scored = candidates.map((cand) => {
    let score = 0;

    // 1. Category & garment-type match
    if (cand.categoryId === originalProduct.categoryId) score += 35;
    if (
      originalProduct.tryonCategory !== 'none' &&
      cand.tryonCategory === originalProduct.tryonCategory
    ) {
      score += 20;
    }

    // 2. Style/design similarity via tags & name tokens
    const candTokens = tokenize([cand.name, cand.tryonCategory, ...(cand.styleTags || [])]);
    let overlap = 0;
    for (const token of candTokens) {
      if (origTokens.has(token)) overlap += 1;
    }
    score += Math.min(overlap * 8, 28);

    // 3. Similar price range (penalize very distant prices)
    const priceRatio =
      originalProduct.effectivePrice > 0
        ? Math.abs(cand.effectivePrice - originalProduct.effectivePrice) / originalProduct.effectivePrice
        : 0.5;
    score += Math.max(0, 20 - priceRatio * 28);

    // 4. Material sustainability tier & attributes (no fabricated numeric savings)
    if (cand.sustainability.ecoTier === 'sustainable') score += 16;
    else if (cand.sustainability.ecoTier === 'better') score += 10;
    const attrs = cand.sustainability.attributes || [];
    score += Math.min(attrs.length * 2.5, 10);
    if (cand.sustainability.materialsVerified) score += 5;
    if (cand.sustainability.certificationVerified) score += 5;

    // 5. Durability & customer rating
    if (attrs.includes('durable')) score += 6;
    score += cand.ratingAvg * 2.5;

    // Prefer in-stock options
    if (cand.stockQuantity > 0) score += 8;

    const { reasons, benefits } = buildReasonsAndBenefits(originalProduct, cand);
    const priceDifference = Number((cand.effectivePrice - originalProduct.effectivePrice).toFixed(2));

    return {
      product: cand,
      score: Number(score.toFixed(1)),
      comparison: {
        priceDifference,
        priceDifferenceLabel:
          priceDifference === 0
            ? 'Same price'
            : priceDifference > 0
              ? `+₹${Math.round(priceDifference)} more`
              : `₹${Math.abs(Math.round(priceDifference))} less`,
        materialDifference: `${originalProduct.sustainability.materialComposition} → ${cand.sustainability.materialComposition}`,
        packagingDifference: `${originalProduct.sustainability.packagingInfo} → ${cand.sustainability.packagingInfo}`,
        durabilityDifference: `${originalProduct.sustainability.durabilityInfo} → ${cand.sustainability.durabilityInfo}`,
        ratingDifference: Number((cand.ratingAvg - originalProduct.ratingAvg).toFixed(2)),
        recommendationReasons: reasons,
        sustainabilityBenefits: benefits,
        verificationStatus:
          cand.sustainability.materialsVerified || cand.sustainability.certificationVerified
            ? 'Partially or fully verified'
            : 'Unverified demo metadata'
      }
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Strictly prioritize same-category items when available
  const sameCategory = scored.filter((item) => item.product.categoryId === originalProduct.categoryId);
  const poolToPick = sameCategory.length >= limit ? sameCategory : scored;

  return poolToPick.slice(0, limit);
}
