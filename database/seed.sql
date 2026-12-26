-- =============================================================================
-- EcoStyle AI — Realistic Demo Seed Data
-- Note: User accounts (admin & demo customer) with bcrypt hashes are created by
--       `npm run db:seed` (backend/src/scripts/seed.js) so NO plaintext passwords
--       are ever committed to SQL or source control.
--       All sustainability claims marked `materials_verified = 0` or
--       `certification_verified = 0` are explicitly labelled as unverified demo data.
-- =============================================================================

USE ecostyle_ai;

-- 1. Categories (5 Core Categories)
INSERT INTO categories (id, name, slug, description, image_url) VALUES
(1, 'Men''s Clothing', 'mens-clothing', 'Everyday tees, breathable linen shirts, tailored trousers, and casual layers crafted for modern wardrobes.', 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80'),
(2, 'Women''s Clothing', 'womens-clothing', 'Flowy dresses, relaxed shirts, organic cotton staples, and effortless silhouettes.', 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80'),
(3, 'Shoes', 'shoes', 'Versatile sneakers, minimal flats, and durable everyday footwear designed for comfort.', 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80'),
(4, 'Accessories', 'accessories', 'Timeless scarves, sunglasses, belts, and minimal everyday accents.', 'https://images.unsplash.com/photo-1523779917675-b6ed3a42a561?auto=format&fit=crop&w=900&q=80'),
(5, 'Bags', 'bags', 'Structured totes, everyday crossbodies, and spacious carryalls made to last.', 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  image_url = VALUES(image_url);

-- 2. Products (24 realistic products across 5 categories)
INSERT INTO products (
  id, category_id, name, slug, description, brand, sku, price, discount_percent,
  sizes, colors, stock_quantity, rating_avg, review_count, popularity_score,
  style_tags, is_featured, is_trending, tryon_compatible, tryon_category, is_active
) VALUES
-- === MEN'S CLOTHING (T-Shirts: Prompt Example + 3 Greener Alternatives) ===
(1, 1, 'Classic Cotton Crew T-Shirt', 'classic-cotton-crew-tshirt',
 'Soft everyday crewneck tee in mid-weight jersey knit. Versatile regular fit suited for layering or solo college and weekend wear.',
 'UrbanWeave', 'UW-TEE-101', 799.00, 0.00,
 '["S","M","L","XL"]', '["White","Black","Navy","Sage"]', 45, 4.20, 28, 88,
 '["t-shirt","crewneck","everyday","college","casual","cotton"]', 1, 1, 1, 'tops', 1),

(2, 1, 'Organic Cotton Crew T-Shirt', 'organic-cotton-crew-tshirt',
 'Breathable crewneck tee knitted from combed organic cotton yarn with double-stitched seams for longer wardrobe life.',
 'EarthLoom', 'EL-OTEE-102', 899.00, 5.00,
 '["S","M","L","XL"]', '["White","Sage","Oatmeal","Charcoal"]', 38, 4.70, 42, 95,
 '["t-shirt","crewneck","everyday","college","casual","organic","cotton"]', 1, 1, 1, 'tops', 1),

(3, 1, 'Recycled Cotton Jersey T-Shirt', 'recycled-cotton-jersey-tshirt',
 'Relaxed-fit everyday tee spun with reclaimed post-industrial cotton fibres, giving a softly textured melange finish.',
 'ReThread', 'RT-RTEE-103', 749.00, 0.00,
 '["S","M","L","XL"]', '["Ash Grey","Navy","Olive","Cream"]', 52, 4.50, 31, 91,
 '["t-shirt","crewneck","everyday","college","casual","recycled","cotton"]', 0, 1, 1, 'tops', 1),

(4, 1, 'Hemp-Blend Relaxed T-Shirt', 'hemp-blend-relaxed-tshirt',
 'Airy hemp and cotton blend tee engineered for warm climates. Naturally breathable weave that softens with every wash.',
 'Kora Craft', 'KC-HTEE-104', 999.00, 0.00,
 '["S","M","L","XL"]', '["Sand","Forest Green","White","Slate"]', 24, 4.80, 19, 86,
 '["t-shirt","crewneck","everyday","college","casual","hemp","summer"]', 1, 0, 1, 'tops', 1),

(5, 1, 'Standard Poplin Button-Down Shirt', 'standard-poplin-button-down',
 'Crisp regular-fit long sleeve shirt tailored for smart-casual office days and evening dinners.',
 'MetroLine', 'ML-SHRT-105', 1499.00, 10.00,
 '["S","M","L","XL"]', '["Sky Blue","White","Charcoal"]', 30, 4.10, 15, 74,
 '["shirt","button-down","office","formal","party"]', 0, 0, 1, 'tops', 1),

(6, 1, 'Relaxed European Linen Shirt', 'relaxed-european-linen-shirt',
 'Lightweight flax linen shirt with coconut shell buttons and curved hem. Ideal for humid days, brunches, and coastal trips.',
 'Bhoomi Atelier', 'BA-LSHRT-106', 1699.00, 0.00,
 '["S","M","L","XL"]', '["Sage","Ivory","Terracotta","Navy"]', 22, 4.85, 36, 94,
 '["shirt","button-down","linen","summer","office","party"]', 1, 1, 1, 'tops', 1),

(7, 1, 'Organic Twill Overshirt', 'organic-twill-overshirt',
 'Structured mid-weight cotton twill overshirt that layers cleanly over tees for college or evening outings.',
 'EarthLoom', 'EL-OVRS-107', 1799.00, 5.00,
 '["M","L","XL"]', '["Forest Green","Khaki","Espresso"]', 14, 4.65, 18, 79,
 '["shirt","overshirt","jacket","layer","college","casual"]', 0, 1, 1, 'outerwear', 1),

(8, 1, 'Recycled Denim Utility Jacket', 'recycled-denim-utility-jacket',
 'Durable straight-cut chore jacket crafted from blended recycled cotton denim with reinforced bar-tack pockets.',
 'ReThread', 'RT-DJKT-108', 2199.00, 10.00,
 '["S","M","L","XL"]', '["Indigo","Washed Slate"]', 6, 4.75, 12, 82,
 '["jacket","denim","outerwear","college","casual"]', 0, 0, 1, 'outerwear', 1),

-- === WOMEN'S CLOTHING ===
(9, 2, 'Classic Poplin Wrap Dress', 'classic-poplin-wrap-dress',
 'Midi wrap dress with adjustable waist tie and flutter sleeves, easy to style for brunch or semi-formal parties.',
 'ModaStudio', 'MS-DRS-201', 1699.00, 0.00,
 '["XS","S","M","L","XL"]', '["Blush","Black","Forest Green"]', 27, 4.25, 22, 84,
 '["dress","midi","party","brunch","casual","wrap"]', 0, 1, 1, 'one-pieces', 1),

(10, 2, 'Organic Cotton Midi Sundress', 'organic-cotton-midi-sundress',
 'Breathable organic cotton A-line dress featuring deep side pockets, smocked back panel, and soft cream tones.',
 'Bhoomi Atelier', 'BA-ODRS-202', 1799.00, 5.00,
 '["XS","S","M","L"]', '["Cream","Sage","Dusty Rose"]', 19, 4.90, 48, 97,
 '["dress","midi","cotton","organic","party","summer","casual"]', 1, 1, 1, 'one-pieces', 1),

(11, 2, 'Tencel Lyocell Slip Dress', 'tencel-lyocell-slip-dress',
 'Fluid ankle-length dress draped in silky wood-pulp lyocell fabric. Dresses up easily with heels for evening parties.',
 'Verdant Form', 'VF-TDRS-203', 1899.00, 0.00,
 '["XS","S","M","L"]', '["Emerald","Champagne","Black"]', 16, 4.78, 29, 92,
 '["dress","party","evening","minimal","sustainable"]', 1, 1, 1, 'one-pieces', 1),

(12, 2, 'Handloom Khadi Cotton Dress', 'handloom-khadi-cotton-dress',
 'Relaxed tiered dress woven in breathable cotton khadi with subtle texture and timeless collared neckline.',
 'Kora Craft', 'KC-KDRS-204', 1599.00, 0.00,
 '["XS","S","M","L","XL"]', '["Oatmeal","Indigo","Olive"]', 21, 4.68, 24, 85,
 '["dress","cotton","college","casual","summer","breathable"]', 0, 0, 1, 'one-pieces', 1),

(13, 2, 'Everyday Ribbed Knit Top', 'everyday-ribbed-knit-top',
 'Fitted scoop-neck ribbed top ideal for pairing with blue jeans, skirts, or layered beneath blazers.',
 'UrbanWeave', 'UW-TOP-205', 899.00, 10.00,
 '["XS","S","M","L"]', '["White","Black","Mocha"]', 40, 4.15, 16, 76,
 '["top","knit","casual","college","jeans"]', 0, 0, 1, 'tops', 1),

(14, 2, 'Organic Cotton Wide-Leg Trousers', 'organic-cotton-wide-leg-trousers',
 'High-waist tailored trousers in sturdy organic cotton twill with deep pleats and relaxed straight drape.',
 'EarthLoom', 'EL-TRSR-206', 1899.00, 0.00,
 '["XS","S","M","L"]', '["Cream","Olive","Charcoal"]', 18, 4.72, 26, 89,
 '["trousers","pants","office","college","organic","cotton"]', 1, 0, 1, 'bottoms', 1),

-- === SHOES ===
(15, 3, 'Urban Court Low Sneakers', 'urban-court-low-sneakers',
 'Clean white low-top sneakers with cushioned collar and versatile silhouette that pairs effortlessly with blue jeans.',
 'StrideCo', 'SC-SNK-301', 2199.00, 0.00,
 '["6","7","8","9","10","11"]', '["White","White/Navy"]', 32, 4.20, 34, 90,
 '["shoes","sneakers","white","jeans","casual","college"]', 0, 1, 0, 'footwear', 1),

(16, 3, 'Recycled Canvas Everyday Sneakers', 'recycled-canvas-sneakers',
 'Low-top lace-up sneakers built with reclaimed cotton canvas uppers, natural rubber outsoles, and breathable lining.',
 'TerraStep', 'TS-RSNK-302', 2099.00, 5.00,
 '["6","7","8","9","10","11"]', '["Natural Cream","Sage","Black"]', 25, 4.82, 44, 96,
 '["shoes","sneakers","recycled","jeans","casual","college","vegan"]', 1, 1, 0, 'footwear', 1),

(17, 3, 'Vegan Leather Minimalist Sneakers', 'vegan-leather-sneakers',
 'Sleek animal-free court sneakers featuring smooth bio-PU uppers and memory-foam insoles for all-day walking.',
 'Verdant Form', 'VF-VSNK-303', 2399.00, 0.00,
 '["6","7","8","9","10"]', '["Off White","Forest Trim"]', 17, 4.65, 21, 87,
 '["shoes","sneakers","vegan","jeans","party","smart-casual"]', 1, 0, 0, 'footwear', 1),

(18, 3, 'Cork-Footbed Hemp Slip-Ons', 'cork-hemp-slip-ons',
 'Easy slip-on casual shoes with breathable hemp uppers and contoured cork footbed that adapts to your stride.',
 'TerraStep', 'TS-HSLIP-304', 1899.00, 0.00,
 '["6","7","8","9","10"]', '["Sand","Olive","Slate"]', 8, 4.58, 17, 81,
 '["shoes","slip-on","hemp","vegan","casual","jeans","summer"]', 0, 0, 0, 'footwear', 1),

-- === ACCESSORIES ===
(19, 4, 'Classic Acetate Sunglasses', 'classic-acetate-sunglasses',
 'Timeless rounded-frame sunglasses with UV400 tinted lenses for sunny commutes and outdoor weekends.',
 'MetroLine', 'ML-SUN-401', 999.00, 0.00,
 '["One Size"]', '["Tortoise","Black"]', 35, 4.10, 14, 72,
 '["sunglasses","accessories","summer","college"]', 0, 0, 0, 'none', 1),

(20, 4, 'Recycled Frame UV400 Sunglasses', 'recycled-frame-sunglasses',
 'Lightweight square-frame sunglasses moulded from reclaimed ocean-bound plastic components with polarized UV400 lenses.',
 'Solari Eco', 'SE-RSUN-402', 1199.00, 10.00,
 '["One Size"]', '["Matte Sage","Amber Tortoise","Black"]', 29, 4.74, 27, 86,
 '["sunglasses","accessories","recycled","summer","unisex"]', 1, 0, 0, 'none', 1),

(21, 4, 'Handwoven Organic Cotton Scarf', 'handwoven-organic-cotton-scarf',
 'Soft breathable wrap scarf dyed in muted botanical shades. Lightweight year-round styling layer.',
 'Kora Craft', 'KC-SCRF-403', 799.00, 0.00,
 '["One Size"]', '["Sage","Cream","Terracotta"]', 42, 4.62, 20, 78,
 '["scarf","accessories","organic","cotton","gift"]', 0, 1, 0, 'none', 1),

-- === BAGS ===
(22, 5, 'Structured Faux Leather Tote', 'structured-faux-leather-tote',
 'Roomy work and college tote sized for a 15-inch laptop, inner zip pocket, and magnetic snap closure.',
 'ModaStudio', 'MS-TOTE-501', 1599.00, 0.00,
 '["One Size"]', '["Tan","Black"]', 28, 4.15, 19, 80,
 '["bag","tote","college","office","laptop"]', 0, 0, 0, 'none', 1),

(23, 5, 'Heavyweight Organic Canvas Tote', 'heavyweight-organic-canvas-tote',
 'Durable 14oz unbleached organic cotton canvas tote with wide shoulder straps and internal bottle sleeve.',
 'EarthLoom', 'EL-CTOT-502', 1199.00, 0.00,
 '["One Size"]', '["Natural Cream","Forest Green","Olive"]', 46, 4.86, 51, 96,
 '["bag","tote","canvas","organic","college","vegan","durable"]', 1, 1, 0, 'none', 1),

(24, 5, 'Recycled PET Commuter Crossbody', 'recycled-pet-crossbody',
 'Water-resistant compact crossbody bag woven from recycled polyester yarn with organized travel pockets.',
 'ReThread', 'RT-CBAG-503', 1499.00, 5.00,
 '["One Size"]', '["Moss","Charcoal","Stone"]', 5, 4.70, 23, 88,
 '["bag","crossbody","recycled","college","travel","vegan"]', 0, 1, 0, 'none', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  price = VALUES(price),
  discount_percent = VALUES(discount_percent),
  stock_quantity = VALUES(stock_quantity),
  is_featured = VALUES(is_featured),
  is_trending = VALUES(is_trending);

-- 3. Product Images
INSERT INTO product_images (product_id, image_url, alt_text, color_variant, is_primary, sort_order) VALUES
(1, 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', 'Classic Cotton Crew T-Shirt in white', 'White', 1, 1),
(2, 'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=900&q=80', 'Organic Cotton Crew T-Shirt minimal studio shot', 'Sage', 1, 1),
(3, 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80', 'Recycled Cotton Jersey T-Shirt folded display', 'Ash Grey', 1, 1),
(4, 'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=900&q=80', 'Hemp-Blend Relaxed T-Shirt editorial view', 'Sand', 1, 1),
(5, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=80', 'Standard Poplin Button-Down Shirt', 'Sky Blue', 1, 1),
(6, 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=80', 'Relaxed European Linen Shirt', 'Ivory', 1, 1),
(7, 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=900&q=80', 'Organic Twill Overshirt in olive', 'Forest Green', 1, 1),
(8, 'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=900&q=80', 'Recycled Denim Utility Jacket', 'Indigo', 1, 1),
(9, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80', 'Classic Poplin Wrap Dress', 'Blush', 1, 1),
(10, 'https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&w=900&q=80', 'Organic Cotton Midi Sundress', 'Cream', 1, 1),
(11, 'https://images.unsplash.com/photo-1566174053879-31528523f8ae?auto=format&fit=crop&w=900&q=80', 'Tencel Lyocell Slip Dress', 'Emerald', 1, 1),
(12, 'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80', 'Handloom Khadi Cotton Dress', 'Oatmeal', 1, 1),
(13, 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=80', 'Everyday Ribbed Knit Top', 'White', 1, 1),
(14, 'https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=80', 'Organic Cotton Wide-Leg Trousers', 'Cream', 1, 1),
(15, 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?auto=format&fit=crop&w=900&q=80', 'Urban Court Low Sneakers white', 'White', 1, 1),
(16, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=80', 'Recycled Canvas Everyday Sneakers', 'Natural Cream', 1, 1),
(17, 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=900&q=80', 'Vegan Leather Minimalist Sneakers', 'Off White', 1, 1),
(18, 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=80', 'Cork-Footbed Hemp Slip-Ons', 'Sand', 1, 1),
(19, 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=80', 'Classic Acetate Sunglasses', 'Tortoise', 1, 1),
(20, 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&w=900&q=80', 'Recycled Frame UV400 Sunglasses', 'Matte Sage', 1, 1),
(21, 'https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=900&q=80', 'Handwoven Organic Cotton Scarf', 'Sage', 1, 1),
(22, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=80', 'Structured Faux Leather Tote', 'Tan', 1, 1),
(23, 'https://images.unsplash.com/photo-1597484661643-2f5fef640dd1?auto=format&fit=crop&w=900&q=80', 'Heavyweight Organic Canvas Tote', 'Natural Cream', 1, 1),
(24, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80', 'Recycled PET Commuter Crossbody', 'Moss', 1, 1);

-- 4. Product Sustainability (Transparent Verified vs Unverified Demo Metadata)
INSERT INTO product_sustainability (
  product_id, is_sustainable_pick, eco_tier, material_composition, sustainability_attributes,
  recycled_material_percent, organic_material_percent, materials_verified, packaging_info,
  durability_info, certification_name, certification_verified, brand_sustainability_info, verification_notes
) VALUES
(1, 0, 'conventional', '100% Conventional Cotton', '["everyday-basic"]',
 NULL, NULL, 0, 'Standard polybag inside cardboard mailer',
 'Medium-weight 160 GSM jersey; standard everyday wear life.', NULL, 0,
 'No published brand sustainability report supplied for this demo item.',
 'Conventional baseline item. Material sourcing not third-party verified.'),

(2, 1, 'sustainable', '100% Organic Cotton (claimed demo spec)', '["organic","low-packaging","durable","vegan"]',
 0.00, 100.00, 0, 'Plastic-free recycled kraft paper sleeve',
 'Heavy 190 GSM ring-spun weave with reinforced neck seam.', 'GOTS (Demo Reference — Unverified)', 0,
 'EarthLoom focuses on mono-fibre cotton staples designed for easier recycling.',
 'Demo catalogue data: organic percentage and certification are illustrative and NOT independently audited.'),

(3, 1, 'sustainable', '60% Recycled Cotton, 40% Cotton Blend', '["recycled","low-packaging","vegan"]',
 60.00, NULL, 0, 'Compostable cellulose garment mailer',
 '180 GSM jersey designed to minimize pilling after cold washes.', NULL, 0,
 'ReThread explores post-industrial fabric offcut recovery.',
 'Demo catalogue data: recycled ratio is supplier-stated and not third-party audited.'),

(4, 1, 'sustainable', '55% Hemp, 45% Organic Cotton', '["organic","durable","low-packaging","vegan"]',
 0.00, 45.00, 0, 'Minimal kraft wrap with soy-ink hangtag',
 'Naturally strong bast fibres; designed to last across multiple seasons.', NULL, 0,
 'Kora Craft emphasizes small-batch breathable natural textiles.',
 'Demo catalogue data: exact blend percentages are illustrative for hackathon demo.'),

(5, 0, 'conventional', '65% Polyester, 35% Cotton Poplin', '["easy-care"]',
 NULL, NULL, 0, 'Standard plastic sleeve with collar stay',
 'Smooth poplin weave suitable for regular office rotation.', NULL, 0,
 'No verified sustainability disclosure provided.',
 'Conventional baseline item.'),

(6, 1, 'sustainable', '100% Flax Linen with Shell Buttons', '["organic","durable","low-packaging"]',
 NULL, NULL, 0, 'Zero-plastic cotton drawstring pouch',
 'Long-staple flax linen that softens and endures repeated washing.', 'European Flax (Demo Reference — Unverified)', 0,
 'Bhoomi Atelier prioritizes breathable mono-material shirting.',
 'Demo catalogue data: flax origin and certification require live brand audit.'),

(7, 1, 'sustainable', '100% Organic Cotton Twill', '["organic","durable","low-packaging","vegan"]',
 0.00, 100.00, 0, 'Recycled kraft box, paper tape only',
 'Heavy 280 GSM brushed twill built as a multi-year layering piece.', NULL, 0,
 'EarthLoom focuses on repairable seams and timeless silhouettes.',
 'Demo catalogue data: illustrative organic material disclosure.'),

(8, 1, 'sustainable', '70% Recycled Cotton, 30% Cotton Denim', '["recycled","durable","vegan"]',
 70.00, NULL, 0, 'Unbleached paper mailer',
 '12oz twill denim with bar-tack stress reinforcement.', 'RCS (Demo Reference — Unverified)', 0,
 'ReThread utilizes reclaimed denim yarns in small batches.',
 'Demo catalogue data: certification not independently verified.'),

(9, 0, 'conventional', '100% Conventional Cotton Poplin', '["everyday-basic"]',
 NULL, NULL, 0, 'Standard polybag',
 'Lightweight poplin; gentle cold wash recommended.', NULL, 0,
 'No sustainability certification submitted.',
 'Conventional baseline item.'),

(10, 1, 'sustainable', '100% Organic Cotton Voile', '["organic","low-packaging","durable","vegan"]',
 0.00, 100.00, 0, 'Plastic-free recycled tissue wrap',
 'Double-layered lined bodice with French seam interior finish.', 'GOTS (Demo Reference — Unverified)', 0,
 'Bhoomi Atelier designs timeless silhouettes with low-dye palettes.',
 'Demo catalogue data: illustrative organic specs; not audited in production.'),

(11, 1, 'sustainable', '100% Lyocell (Wood-Pulp Fibre)', '["durable","low-packaging","vegan"]',
 NULL, NULL, 0, 'Recycled garment paper sleeve',
 'Smooth drape; hand wash or delicate cycle extends sheen.', 'FSC Pulp (Demo Reference — Unverified)', 0,
 'Verdant Form prioritizes closed-loop cellulosic fibre sourcing.',
 'Demo catalogue data: fibre chain-of-custody not verified.'),

(12, 1, 'better', '100% Handspun Cotton Khadi', '["durable","low-packaging","vegan"]',
 NULL, NULL, 0, 'Unbleached kraft envelope',
 'Airy textured weave suited for humid everyday wear.', NULL, 0,
 'Kora Craft collaborates with regional handloom clusters (demo narrative).',
 'Demo catalogue data: artisan sourcing claims are illustrative.'),

(13, 0, 'conventional', '95% Cotton, 5% Elastane', '["everyday-basic"]',
 NULL, NULL, 0, 'Standard polybag mailer',
 'Stretch knit suitable for regular casual wear.', NULL, 0,
 'No sustainability disclosure provided.',
 'Conventional baseline item.'),

(14, 1, 'sustainable', '100% Organic Cotton Twill', '["organic","durable","low-packaging","vegan"]',
 0.00, 100.00, 0, 'Plastic-free kraft wrap',
 'High-density 260 GSM twill tailored for repeat wear.', NULL, 0,
 'EarthLoom focuses on seasonless core bottoms.',
 'Demo catalogue data: illustrative spec only.'),

(15, 0, 'conventional', 'Synthetic PU Upper, Rubber Sole', '["everyday-basic"]',
 NULL, NULL, 0, 'Standard laminated shoe box',
 'Wipe-clean upper; moderate everyday tread durability.', NULL, 0,
 'No verified sustainability report provided.',
 'Conventional baseline sneaker.'),

(16, 1, 'sustainable', 'Recycled Cotton Canvas Upper, Natural Rubber Sole', '["recycled","vegan","low-packaging","durable"]',
 65.00, NULL, 0, 'Unbleached recycled pulp box, zero plastic',
 'Vulcanized foxing tape reinforces toe and heel wear zones.', NULL, 0,
 'TerraStep designs glue-reduced footwear using reclaimed canvases.',
 'Demo catalogue data: recycled percentage is supplier-stated only.'),

(17, 1, 'sustainable', 'Bio-Based Vegan Upper, Recycled Lining', '["vegan","recycled","durable"]',
 35.00, NULL, 0, 'Recycled cardboard box with paper laces bag',
 'Abrasion-resistant outsole stitched to sidewall.', NULL, 0,
 'Verdant Form avoids animal-derived leathers across footwear lines.',
 'Demo catalogue data: bio-based ratio not independently verified.'),

(18, 1, 'better', 'Hemp Upper, Cork & EVA Footbed', '["vegan","durable","low-packaging"]',
 NULL, NULL, 0, 'Minimal kraft box without inner foam',
 'Breathable woven upper designed for warm-weather commuting.', NULL, 0,
 'TerraStep focuses on natural upper textiles.',
 'Demo catalogue data: illustrative product spec.'),

(19, 0, 'conventional', 'Standard Acetate Frame', '["everyday-basic"]',
 NULL, NULL, 0, 'Plastic pouch and carton',
 'Standard hinge build for casual daily use.', NULL, 0,
 'No sustainability data listed.',
 'Conventional baseline eyewear.'),

(20, 1, 'sustainable', 'Reclaimed Plastic Frame, Polarized UV400 Lenses', '["recycled","durable","low-packaging","vegan"]',
 85.00, NULL, 0, 'Recycled felt sleeve inside kraft box',
 'Stainless 5-barrel hinges built for long service life.', NULL, 0,
 'Solari Eco experiments with reclaimed polymer frames.',
 'Demo catalogue data: ocean-bound sourcing claim is unverified demo content.'),

(21, 1, 'sustainable', '100% Organic Cotton Gauze', '["organic","low-packaging","vegan"]',
 0.00, 100.00, 0, 'Paper belly band only',
 'Lightweight woven selvedge resists fraying.', NULL, 0,
 'Kora Craft emphasizes minimalist packaging.',
 'Demo catalogue data: organic percentage unverified.'),

(22, 0, 'conventional', '100% Synthetic Polyurethane', '["vegan"]',
 NULL, NULL, 0, 'Polybag with silica packet',
 'Structured exterior for daily office essentials.', NULL, 0,
 'No verified sustainability report provided.',
 'Conventional baseline tote.'),

(23, 1, 'sustainable', '100% Organic Heavyweight Cotton Canvas (14oz)', '["organic","durable","low-packaging","vegan"]',
 0.00, 100.00, 0, 'Zero-plastic flat kraft mailer',
 '14oz duck canvas with double-layered reinforced handles.', 'GOTS (Demo Reference — Unverified)', 0,
 'EarthLoom focuses on repairable utilitarian carryalls.',
 'Demo catalogue data: illustrative organic canvas claim.'),

(24, 1, 'sustainable', '100% Recycled Polyester Shell (rPET)', '["recycled","durable","vegan","low-packaging"]',
 100.00, NULL, 0, 'Recycled tissue and paper tag',
 'Water-resistant ripstop weave with YKK metal zips.', 'GRS (Demo Reference — Unverified)', 0,
 'ReThread converts reclaimed PET textiles into travel bags.',
 'Demo catalogue data: GRS certification reference is illustrative only.')
ON DUPLICATE KEY UPDATE
  is_sustainable_pick = VALUES(is_sustainable_pick),
  eco_tier = VALUES(eco_tier),
  material_composition = VALUES(material_composition);
