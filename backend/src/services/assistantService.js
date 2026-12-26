import { pool } from '../config/db.js';
import { env } from '../config/env.js';
import { PRODUCT_BASE_SELECT, attachImagesToProducts } from './productQueryService.js';
import { findGreenerAlternatives } from './ecoService.js';

export function getAssistantStatus() {
  const geminiEnabled = Boolean(env.ai.geminiApiKey);
  return {
    mode: geminiEnabled ? 'gemini_llm' : 'demo_rule_based',
    model: geminiEnabled ? env.ai.geminiModel : 'catalogue-rule-matcher-v1',
    label: geminiEnabled
      ? 'EcoStyle Gemini AI Assistant'
      : 'Rule-Based Demo Assistant (No LLM API Key Configured)'
  };
}

function parseUserQuery(message) {
  const text = String(message || '').toLowerCase();

  // Budget extraction (e.g. "under ₹2000", "below 1500", "budget 1000")
  let maxPrice = null;
  const budgetMatch = text.match(/(?:under|below|less than|within|budget|max|<=?)\s*(?:₹|rs\.?|inr)?\s*(\d{3,5})/);
  if (budgetMatch) maxPrice = Number(budgetMatch[1]);

  const ecoKeywords = ['sustainable', 'eco', 'green', 'organic', 'recycled', 'vegan', 'hemp', 'linen', 'environment'];
  const wantsSustainable = ecoKeywords.some((k) => text.includes(k));
  const wantsAlternatives = text.includes('alternative') || text.includes('greener') || text.includes('replace');

  const categoryHints = [
    { slug: 'shoes', words: ['shoe', 'sneaker', 'slip-on', 'footwear', 'jeans'] },
    { slug: 'bags', words: ['bag', 'tote', 'crossbody', 'backpack', 'carryall'] },
    { slug: 'accessories', words: ['sunglass', 'scarf', 'accessory', 'accessories', 'shade'] },
    { slug: 'womens-clothing', words: ['dress', 'sundress', 'skirt', 'women', 'slip dress', 'trouser'] },
    { slug: 'mens-clothing', words: ['shirt', 't-shirt', 'tee', 'jacket', 'overshirt', 'men'] }
  ];

  const matchedCategorySlugs = categoryHints
    .filter((h) => h.words.some((w) => text.includes(w)))
    .map((h) => h.slug);

  const stopWords = new Set([
    'show', 'me', 'suggest', 'find', 'give', 'want', 'need', 'for', 'with', 'under', 'below',
    'what', 'which', 'that', 'this', 'good', 'best', 'some', 'like', 'a', 'an', 'the', 'to', 'of',
    'in', 'on', 'and', 'or', 'go', 'goes', 'are', 'is', 'my', 'rs', 'inr', 'product', 'outfit',
    'eco', 'friendly', 'sustainable', 'alternative', 'alternatives', 'greener', 'please'
  ]);

  const keywords = text
    .replace(/₹|\d+/g, ' ')
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !stopWords.has(w));

  return { text, maxPrice, wantsSustainable, wantsAlternatives, matchedCategorySlugs, keywords };
}

async function searchCatalogueCandidates(parsed, contextProductId) {
  const [rows] = await pool.execute(`${PRODUCT_BASE_SELECT} WHERE p.is_active = 1 AND p.stock_quantity > 0`);
  const allProducts = await attachImagesToProducts(rows);

  if (parsed.wantsAlternatives && contextProductId) {
    const current = allProducts.find((p) => p.id === Number(contextProductId));
    if (current) {
      const alts = await findGreenerAlternatives(current, 4);
      return { products: alts.map((a) => a.product), contextProduct: current, isAlternatives: true };
    }
  }

  const scored = allProducts.map((p) => {
    let score = 0;
    const haystack = [
      p.name,
      p.description,
      p.brand,
      p.categoryName,
      p.sustainability.materialComposition,
      ...(p.styleTags || []),
      ...(p.colors || []),
      ...(p.sustainability.attributes || [])
    ]
      .join(' ')
      .toLowerCase();

    if (parsed.maxPrice !== null) {
      if (p.effectivePrice <= parsed.maxPrice) score += 20;
      else score -= 40;
    }

    if (parsed.wantsSustainable && p.sustainability.isSustainablePick) score += 22;
    if (parsed.matchedCategorySlugs.includes(p.categorySlug)) score += 18;

    for (const kw of parsed.keywords) {
      if (haystack.includes(kw)) score += 12;
    }

    // Special outfit pairing hints
    if (parsed.text.includes('blue jeans') && (p.categorySlug === 'shoes' || p.styleTags.includes('jeans'))) {
      score += 20;
    }
    if (parsed.text.includes('party') && p.styleTags.includes('party')) {
      score += 22;
    }
    if (parsed.text.includes('college') && p.styleTags.includes('college')) {
      score += 18;
    }

    score += p.ratingAvg * 1.5;
    return { product: p, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const filtered =
    parsed.maxPrice !== null
      ? scored.filter((s) => s.product.effectivePrice <= parsed.maxPrice)
      : scored;

  const picked = (filtered.length ? filtered : scored).slice(0, 6).map((s) => s.product);
  return { products: picked, contextProduct: null, isAlternatives: false };
}

function buildRuleBasedReply(parsed, { products, contextProduct, isAlternatives }) {
  if (!products.length) {
    return {
      reply:
        'I could not find in-stock catalogue items matching all of those filters. Try widening your budget or browsing Sustainable Picks.',
      recommendedProducts: []
    };
  }

  const top = products.slice(0, 4);
  if (isAlternatives && contextProduct) {
    return {
      reply: `Here are ${top.length} greener alternatives from our live catalogue to **${contextProduct.name}** (₹${Math.round(contextProduct.effectivePrice)}). Compare materials, price differences, and verification labels on each product page.`,
      recommendedProducts: top
    };
  }

  const parts = [];
  if (parsed.text.includes('party')) {
    parts.push('Here are party-ready picks currently in stock');
  } else if (parsed.text.includes('college')) {
    parts.push('Here are comfortable everyday picks ideal for college');
  } else if (parsed.text.includes('blue jeans')) {
    parts.push('Clean low-top sneakers, vegan kicks, and ribbed tops pair effortlessly with blue jeans');
  } else if (parsed.wantsSustainable) {
    parts.push('Here are eco-conscious picks from our catalogue');
  } else {
    parts.push('Here are matching in-stock items from our catalogue');
  }

  if (parsed.maxPrice !== null) {
    parts.push(`within your ₹${parsed.maxPrice} budget`);
  }

  return {
    reply: `${parts.join(' ')} (${top.map((p) => p.name).join(', ')}). Click any card below to inspect sizing, try-on eligibility, and sustainability details.`,
    recommendedProducts: top
  };
}

async function callGeminiWithCatalogue(message, candidates, contextProduct) {
  const catalogContext = candidates.map((p) => ({
    id: p.id,
    name: p.name,
    brand: p.brand,
    category: p.categoryName,
    priceINR: p.effectivePrice,
    colors: p.colors,
    sizes: p.sizes,
    material: p.sustainability.materialComposition,
    isSustainablePick: p.sustainability.isSustainablePick,
    attributes: p.sustainability.attributes,
    materialsVerified: p.sustainability.materialsVerified
  }));

  const systemPrompt = [
    'You are the EcoStyle AI Fashion Shopping Assistant.',
    'STRICT RULE: Recommend ONLY products present in the supplied CATALOGUE JSON. NEVER invent products, brands, prices, certifications, or environmental savings.',
    'Keep answers concise, stylish, warm, and honest about unverified demo sustainability data.',
    'Respond ONLY with valid JSON: {"reply": "short helpful message", "productIds": [id1, id2, ...]} (max 4 IDs).'
  ].join('\n');

  const userPrompt = JSON.stringify({
    customerQuestion: message,
    currentlyViewingProduct: contextProduct
      ? { id: contextProduct.id, name: contextProduct.name, priceINR: contextProduct.effectivePrice }
      : null,
    catalogue: catalogContext
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.ai.geminiModel}:generateContent?key=${env.ai.geminiApiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 350,
        responseMimeType: 'application/json'
      }
    })
  });

  if (!res.ok) {
    throw new Error(`Gemini API returned HTTP ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error('Empty Gemini response');

  const parsedJson = JSON.parse(rawText);
  const allowedIds = new Set(candidates.map((p) => p.id));
  const pickedIds = Array.isArray(parsedJson.productIds)
    ? parsedJson.productIds.map(Number).filter((id) => allowedIds.has(id)).slice(0, 4)
    : [];

  const recommended = pickedIds.length
    ? pickedIds.map((id) => candidates.find((p) => p.id === id)).filter(Boolean)
    : candidates.slice(0, 3);

  return {
    reply: String(parsedJson.reply || 'Here are matching products from our live catalogue.'),
    recommendedProducts: recommended
  };
}

export async function handleAssistantChat(message, contextProductId = null) {
  const parsed = parseUserQuery(message);
  const searchResult = await searchCatalogueCandidates(parsed, contextProductId);
  const status = getAssistantStatus();

  if (status.mode === 'gemini_llm') {
    try {
      const llmResult = await callGeminiWithCatalogue(
        message,
        searchResult.products,
        searchResult.contextProduct
      );
      return {
        ...llmResult,
        mode: 'gemini_llm',
        modeLabel: status.label,
        disclaimer: 'Recommendations are grounded strictly in live catalogue items and prices.'
      };
    } catch (err) {
      console.warn('[Assistant] Gemini API failed, falling back to rule-based demo matcher:', err.message);
      const fallback = buildRuleBasedReply(parsed, searchResult);
      return {
        ...fallback,
        mode: 'demo_rule_based',
        modeLabel: 'Rule-Based Demo Fallback (Gemini Unavailable)',
        disclaimer: 'Live LLM was unreachable, so results were matched directly from the catalogue.'
      };
    }
  }

  const demoResult = buildRuleBasedReply(parsed, searchResult);
  return {
    ...demoResult,
    mode: 'demo_rule_based',
    modeLabel: status.label,
    disclaimer: 'Rule-based assistant matched directly against real MySQL catalogue records. Add GEMINI_API_KEY in backend/.env to enable Gemini LLM responses.'
  };
}
