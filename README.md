# EcoStyle AI — AI-Powered Sustainable Online Fashion Shopping Platform

> **Style Yourself. Shop Sustainably.**  
> A full-stack responsive fashion e-commerce platform combining a complete shopping workflow (catalogue, search/filters, wishlist, cart, simulated checkout, order tracking, admin analytics) with two signature features: **AI Virtual Try-On** (provider-agnostic real model integration) and **Eco-Friendly Alternative Recommendations** (transparent material & price comparisons).

Built for **Vibeathon E2E 2026 — Online Shopping & Product Selling**.

---

## 1. Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide React, Recharts, Axios |
| Backend | Node.js (ESM), Express 4, Zod validation, Multer v2 (magic-byte verified uploads), bcryptjs, JWT, Helmet, CORS, express-rate-limit |
| Database | MySQL (`mysql2/promise` with parameterized queries & InnoDB foreign keys, 14 relational tables) |
| AI Shopping Assistant | Google Gemini REST API (`gemini-2.0-flash`) with **clearly labelled rule-based demo fallback** grounded strictly in live MySQL catalogue items |
| AI Virtual Try-On | Real provider integration layer supporting `fashn` (FASHN.ai), `fal` (fal.ai IDM-VTON / FASHN), `replicate` (IDM-VTON), or `custom` HTTP service — **no fake overlays** |
| Media | Editorial hero & sustainability lookbook assets in `frontend/src/assets/` + curated Unsplash demo product photography with SVG offline fallback |

---

## 2. Project Structure

```text
ecostyle-ai/
├── database/
│   ├── schema.sql          # 14 relational MySQL tables with FKs, indexes & constraints
│   └── seed.sql            # 5 categories, 24 products, images & transparent eco metadata
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/         # Environment & MySQL connection pool
│       ├── controllers/    # Auth, Addresses, Catalogue, Cart, Wishlist, Orders, AI, Admin
│       ├── middleware/     # JWT/RBAC, Zod validator, magic-byte upload validator, error handler
│       ├── routes/         # Modular REST API routers
│       ├── scripts/        # initDb.js & seed.js (bcrypt-hashed demo accounts via .env)
│       ├── services/       # Eco matcher, Virtual Try-On providers, Gemini/Rule-Based assistant
│       ├── tests/          # Node built-in unit tests
│       ├── utils/          # Helpers & AppError
│       ├── app.js
│       └── server.js
├── frontend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── assets/         # Editorial hero & sustainable banners
│       ├── components/     # Navbar, Footer, ProductCard, AIChatbot, ConfirmModal, FallbackImage
│       ├── context/        # AuthContext, ShopContext (Cart/Wishlist), ToastContext
│       ├── pages/          # 13 responsive routes including Virtual Try-On & Admin Dashboard
│       ├── services/       # Axios API client & formatters
│       └── types/          # Shared TypeScript interfaces
├── .env.example
├── .gitignore
└── README.md
```

---

## 3. Setup & Installation Instructions

### Prerequisites
- **Node.js** 18+ (tested with Node v26.14.0)
- **MySQL** 8.0+ (local MySQL Server, XAMPP/MariaDB, Docker MySQL, or hosted MySQL such as Railway/Aiven/TiDB)

### Step 1: Configure Environment Variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```
Edit `backend/.env` and set:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET` (long random string, 32+ chars in production)
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` (choose your own strong admin password; never commit it)
- `SEED_CUSTOMER_EMAIL` / `SEED_CUSTOMER_PASSWORD` (demo customer account created by seed script)

### Step 2: Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### Step 3: Initialize & Seed MySQL Database
```bash
cd backend
npm run db:init    # Creates ecostyle_ai database & all 14 tables
npm run db:seed    # Inserts 5 categories, 24 products, eco data, demo reviews/orders & bcrypt users
```

### Step 4: Run Backend & Frontend
Terminal 1 (Backend API on `http://localhost:5000`):
```bash
cd backend
npm run dev
```
Terminal 2 (Frontend Vite app on `http://localhost:5173`):
```bash
cd frontend
npm run dev
```

*(Windows PowerShell note: if `npm.ps1` is blocked by execution policy, use `npm.cmd`.)*

---

## 4. Configuring Real AI Features

### A. AI Virtual Try-On (No Fake Overlays)
When unconfigured (`TRYON_PROVIDER=none`), the app honestly displays a configuration banner and returns `HTTP 503` (`TRYON_NOT_CONFIGURED`) instead of overlaying an image. To enable real image-based garment try-on, configure one provider in `backend/.env`:

1. **FASHN.ai**:
   ```env
   TRYON_PROVIDER=fashn
   TRYON_API_KEY=your_fashn_api_key
   ```
2. **fal.ai (FASHN / IDM-VTON)**:
   ```env
   TRYON_PROVIDER=fal
   TRYON_API_KEY=your_fal_api_key
   # Optional override: TRYON_API_URL=https://fal.run/fal-ai/fashn/tryon
   ```
3. **Replicate (IDM-VTON)**:
   ```env
   TRYON_PROVIDER=replicate
   TRYON_API_KEY=your_replicate_token
   TRYON_MODEL_VERSION=your_idm_vton_model_version_hash
   ```
4. **Custom HTTP Microservice**:
   ```env
   TRYON_PROVIDER=custom
   TRYON_API_URL=https://your-tryon-service.example.com/predict
   TRYON_API_KEY=optional_bearer_token
   ```

**Privacy design:** Uploaded customer photographs are held strictly in RAM (`multer.memoryStorage()`), magic-byte validated (`FF D8 FF` / `89 50 4E 47`), processed only after explicit consent checkbox confirmation, and **discarded immediately**. Only the *generated result* is persisted if the logged-in user explicitly clicks **Save Result**.

### B. AI Shopping Assistant (Gemini LLM + Rule-Based Fallback)
To enable live Gemini responses, add to `backend/.env`:
```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.0-flash
```
If `GEMINI_API_KEY` is blank (or temporarily unreachable), the floating chatbot clearly labels itself **"Rule-Based Demo Assistant (No LLM API Key Configured)"** and still queries live MySQL products by category, budget, keywords, occasion, and eco-attributes. **It never fabricates products or prices.**

---

## 5. Database Schema (14 Relational Tables)
1. `users` (customers & admins with bcrypt hashes)
2. `addresses` (saved address book)
3. `categories`
4. `products`
5. `product_images`
6. `product_sustainability` (explicit `materials_verified`, `certification_verified`, nullable `%`)
7. `carts`
8. `cart_items`
9. `wishlists`
10. `orders` (unique `order_number`, `status_history` JSON)
11. `order_items` (price & sustainability snapshots)
12. `payments` (simulated sandbox records only — zero card numbers)
13. `reviews`
14. `virtual_tryon_history` (opt-in saved results only)

---

## 6. Key REST API Endpoints
- **Health**: `GET /api/health`
- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Addresses**: `GET/POST /api/addresses`, `PUT/DELETE /api/addresses/:id`, `PATCH /api/addresses/:id/default`
- **Catalogue**: `GET /api/categories`, `GET /api/products`, `GET /api/products/:slug`, `GET /api/products/:id/alternatives`, `POST /api/products/:id/reviews`, `GET /api/reviews/featured`
- **Cart & Wishlist**: `GET/DELETE /api/cart`, `POST /api/cart/items`, `PUT/DELETE /api/cart/items/:itemId`, `GET /api/wishlist`, `POST/DELETE /api/wishlist/:productId`
- **Orders**: `POST /api/orders/checkout`, `GET /api/orders`, `GET /api/orders/:orderNumber`, `PATCH /api/orders/:orderNumber/cancel`
- **AI**: `GET /api/tryon/status`, `POST /api/tryon/generate`, `POST /api/tryon/save`, `GET /api/tryon/history`, `DELETE /api/tryon/history/:id`, `GET /api/assistant/status`, `POST /api/assistant/chat`
- **Admin (RBAC protected)**: `GET /api/admin/analytics`, `GET /api/admin/analytics/export?type=orders|products`, `GET/POST /api/admin/products`, `PUT/DELETE /api/admin/products/:id`, `POST /api/admin/upload`, `POST/PUT/DELETE /api/admin/categories/:id?`, `GET /api/admin/orders`, `PATCH /api/admin/orders/:id/status`, `GET /api/admin/customers`

---

## 7. Security Checklist
- [x] Passwords hashed with `bcryptjs` (no plaintext passwords in DB or SQL).
- [x] Admin passwords are **never** hardcoded in source or documentation — supplied via `.env` (`SEED_ADMIN_PASSWORD`).
- [x] JWT authentication & strict `requireAdmin` RBAC on all `/api/admin/*` endpoints.
- [x] Server-side input validation using `zod`.
- [x] Parameterized MySQL queries (`?` placeholders) everywhere to prevent SQL injection.
- [x] Image upload validation checks both MIME/extension AND binary magic bytes (JPG/PNG only, configurable size limit).
- [x] Helmet headers, CORS origin restriction, and rate limiting on Auth, Checkout, and AI endpoints.
- [x] Simulated/sandbox checkout only — zero real card number inputs or storage.
- [x] `.env.example` committed only; real `.env` files ignored in `.gitignore`.

---

## 8. Vibeathon Acceptance Test Checklist
1. **Customer can search and add in-stock products to cart** → Tested on `/shop` + `/products/:slug` with live stock checks.
2. **Cart totals update when quantities change** → Verified via `/api/cart/items/:itemId` returning live server-recalculated subtotal, discounts, delivery fee (free ≥ ₹1,499), and total.
3. **Checkout creates one uniquely numbered order** → Transactional `POST /api/orders/checkout` creates `ECO-YYYYMMDD-XXXXXX`, decrements stock, clears cart.
4. **Payment is test/simulated only; never collect real card details** → Radio options only (`Simulated UPI`, `Simulated Net Banking`, `Simulated Card (Test Token)`, `Cash on Delivery (Demo)`) + demo failure toggle.
5. **Admin status updates appear in customer order tracking** → Admin updates order status dropdown on `/admin` → immediately visible in `/orders/:orderNumber` 6-step timeline.

---

## 9. Known Limitations & Transparency Disclosures
- **Sustainability metadata:** Seed catalogue material percentages and certification names (e.g. GOTS/RCS/GRS references) are **illustrative demo data** explicitly flagged with `materials_verified = 0` / `certification_verified = 0` and displayed as *"Unverified Demo Info"*.
- **Virtual Try-On:** Requires external API credentials (`TRYON_PROVIDER` + `TRYON_API_KEY`) to execute real diffusion garment try-on. Without credentials, the page truthfully guides setup rather than faking output.
- **Database requirement:** Backend uses live MySQL (`mysql2/promise`). Ensure MySQL is running before invoking `db:init`, `db:seed`, or catalogue endpoints.
- **AI Tool & Asset Disclosure:** Built with assistance from Google Antigravity AI coding tools, React/Express/Tailwind/Recharts open-source libraries, AI-generated editorial hero/sustainable banners (`frontend/src/assets/`), and Unsplash demo product photography URLs. All code is organized cleanly for student team review and customization.
