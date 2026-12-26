import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  Leaf,
  ShieldCheck,
  Sparkles,
  Star,
  Truck
} from 'lucide-react';
import heroBanner from '../assets/hero-banner.jpg';
import sustainableBanner from '../assets/sustainable-banner.jpg';
import { api } from '../services/api';
import type { Category, Product, Review } from '../types';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';
import { FallbackImage } from '../components/FallbackImage';

export function HomePage() {
  const [featured, setFeatured] = useState<Product[]>([]);
  const [trending, setTrending] = useState<Product[]>([]);
  const [sustainable, setSustainable] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [featRes, trendRes, sustRes, catRes, revRes] = await Promise.all([
          api.get('/products?featured=true&limit=4'),
          api.get('/products?trending=true&limit=4'),
          api.get('/products?sustainableOnly=true&limit=4'),
          api.get('/categories'),
          api.get('/reviews/featured')
        ]);
        if (!active) return;
        setFeatured(featRes.data.products || []);
        setTrending(trendRes.data.products || []);
        setSustainable(sustRes.data.products || []);
        setCategories(catRes.data.categories || []);
        setReviews(revRes.data.reviews || []);
      } catch {
        if (!active) return;
        setError('Could not load catalogue data. Please ensure the backend API and MySQL database are running.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-cream-200">
        <div className="relative mx-auto max-w-[1440px]">
          <img
            src={heroBanner}
            alt="EcoStyle AI editorial fashion collection in cream linen and sage cotton"
            className="h-[520px] w-full object-cover object-center sm:h-[600px] lg:h-[640px]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-900/75 via-forest-900/45 to-transparent" />

          <div className="absolute inset-0 mx-auto flex max-w-7xl items-center px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-cream-50 backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-sage-200" />
                AI-Powered Sustainable Fashion
              </span>

              <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Style Yourself. Shop Sustainably.
              </h1>

              <p className="mt-4 text-base leading-relaxed text-cream-100/90 sm:text-lg">
                Preview outfits with real AI virtual try-on integrations, compare lower-impact
                fabric alternatives side by side, and discover pieces curated around your budget.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/shop"
                  className="inline-flex items-center gap-2 rounded-full bg-cream-50 px-7 py-3.5 text-sm font-semibold text-forest-900 shadow-soft transition hover:bg-white"
                >
                  Shop Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/try-on"
                  className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-forest-800/50 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-forest-800/80"
                >
                  <Sparkles className="h-4 w-4 text-sage-200" />
                  Try Before You Buy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VALUE STRIP */}
      <section className="border-b border-cream-300 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { icon: Sparkles, title: 'Virtual Try-On Ready', desc: 'Honest AI provider integration' },
            { icon: Leaf, title: 'Greener Alternatives', desc: 'Compare materials & prices side by side' },
            { icon: ShieldCheck, title: 'Verified Transparency', desc: 'Unverified claims labelled clearly' },
            { icon: Truck, title: 'Free Delivery ₹1,499+', desc: 'Tracked 6-step order timeline' }
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-100 text-forest-700">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-sans text-sm font-semibold text-forest-900">{title}</h3>
                <p className="mt-0.5 text-xs text-forest-700/70">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            {error}
          </div>
        </div>
      )}

      {/* SHOP BY CATEGORY */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
                Curated Departments
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-forest-900">
                Explore by Category
              </h2>
            </div>
            <Link to="/categories" className="btn-ghost text-forest-700">
              View All Categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/shop?category=${cat.slug}`}
                className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-cream-200 shadow-card"
              >
                <FallbackImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-900/75 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <p className="font-display text-lg font-semibold leading-tight">{cat.name}</p>
                  <p className="mt-0.5 text-xs text-cream-200">{cat.productCount} styles</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
              Editor's Edit
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-forest-900">
              Featured Products
            </h2>
          </div>
          <Link to="/shop" className="btn-ghost text-forest-700">
            Browse Catalogue <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featured.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* SUSTAINABLE FASHION COLLECTION BANNER */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-soft">
          <div className="grid items-center lg:grid-cols-2">
            <div className="relative h-72 lg:h-full">
              <img
                src={sustainableBanner}
                alt="Natural linen, organic cotton, hemp swatches and woven tote flat-lay"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="p-8 sm:p-12">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-forest-800">
                <Leaf className="h-3.5 w-3.5" />
                Eco-Friendly Shopping
              </span>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight text-forest-900 sm:text-4xl">
                Every conventional pick shows 3 greener alternatives.
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-forest-800/80 sm:text-base">
                Viewing a regular cotton tee? We automatically match organic cotton, recycled
                cotton, and hemp-blend options in a similar price band — complete with honest
                material, durability, packaging, and verification labels.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to="/sustainable" className="btn-primary">
                  Explore Sustainable Picks
                </Link>
                <Link to="/products/classic-cotton-crew-tshirt" className="btn-secondary">
                  See Live Comparison Demo
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUSTAINABLE PICKS GRID */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
              Conscious Materials
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-forest-900">
              Sustainable Fashion Collection
            </h2>
          </div>
          <Link to="/sustainable" className="btn-ghost text-forest-700">
            Filter Eco Picks <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : sustainable.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* TRENDING COLLECTIONS */}
      <section className="bg-cream-200/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
                Most Loved Right Now
              </p>
              <h2 className="mt-1 font-display text-3xl font-semibold text-forest-900">
                Trending Collections
              </h2>
            </div>
            <Link to="/shop?sort=popular" className="btn-ghost text-forest-700">
              See All Trending <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : trending.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      {/* AI SHOPPING ASSISTANT HIGHLIGHT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-8 rounded-3xl bg-forest-800 p-8 text-white shadow-soft sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sage-200">
              <Bot className="h-3.5 w-3.5" />
              AI Shopping Assistant
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Ask for outfits, budgets, or pairings — grounded strictly in live stock.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-cream-200/85 sm:text-base">
              Open the floating <strong>EcoStyle AI Stylist</strong> chatbot in the bottom-right
              corner anytime. It queries our real MySQL catalogue so it never invents fictional
              items or prices.
            </p>
          </div>

          <div className="space-y-2.5 lg:col-span-5">
            {[
              '"Suggest a party outfit under ₹2000."',
              '"Show me sustainable cotton dresses."',
              '"Which shoes go with blue jeans?"',
              '"Suggest an outfit for college."'
            ].map((q) => (
              <div
                key={q}
                className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-cream-100 backdrop-blur-sm"
              >
                {q}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CUSTOMER REVIEWS */}
      {reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
              Community Voices
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-forest-900">
              Customer Reviews
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((rev) => (
              <article key={rev.id} className="card-surface flex flex-col p-6">
                <div className="flex items-center gap-1 text-amber-400">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${i < rev.rating ? 'fill-amber-400' : 'text-cream-300'}`}
                    />
                  ))}
                </div>
                <h3 className="mt-3 font-sans text-base font-semibold text-forest-900">
                  {rev.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-forest-800/75">
                  “{rev.comment}”
                </p>
                <div className="mt-4 border-t border-cream-200 pt-3 text-xs text-forest-700/70">
                  <span className="font-semibold text-forest-900">{rev.userName}</span>
                  {rev.productName && rev.productSlug && (
                    <>
                      {' · '}
                      <Link
                        to={`/products/${rev.productSlug}`}
                        className="underline decoration-sage-300 underline-offset-2 hover:text-forest-900"
                      >
                        {rev.productName}
                      </Link>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
