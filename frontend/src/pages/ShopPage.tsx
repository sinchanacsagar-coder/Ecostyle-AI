import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { api } from '../services/api';
import type { Category, Product } from '../types';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';

const SIZE_OPTIONS = ['all', 'XS', 'S', 'M', 'L', 'XL', '6', '7', '8', '9', '10', 'One Size'];
const COLOR_OPTIONS = ['all', 'White', 'Black', 'Sage', 'Cream', 'Olive', 'Forest', 'Navy', 'Sand', 'Indigo'];
const ECO_OPTIONS = [
  { key: 'organic', label: 'Organic' },
  { key: 'recycled', label: 'Recycled' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'low-packaging', label: 'Low Packaging' },
  { key: 'durable', label: 'Durable' }
];

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || 'all';
  const sort = searchParams.get('sort') || 'popular';
  const size = searchParams.get('size') || 'all';
  const color = searchParams.get('color') || 'all';
  const maxPrice = searchParams.get('maxPrice') || '';
  const ecoFilter = searchParams.get('ecoFilter') || '';
  const [searchInput, setSearchInput] = useState(search);

  useEffect(() => {
    api.get('/categories').then((r) => setCategories(r.data.categories || [])).catch(() => {});
  }, []);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (search) params.set('search', search);
        if (category && category !== 'all') params.set('category', category);
        if (sort) params.set('sort', sort);
        if (size && size !== 'all') params.set('size', size);
        if (color && color !== 'all') params.set('color', color);
        if (maxPrice) params.set('maxPrice', maxPrice);
        if (ecoFilter) params.set('ecoFilter', ecoFilter);
        params.set('limit', '48');

        const { data } = await api.get(`/products?${params.toString()}`);
        if (!active) return;
        setProducts(data.products || []);
      } catch {
        if (!active) return;
        setError('Unable to load products. Check that the backend server and MySQL database are running.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [search, category, sort, size, color, maxPrice, ecoFilter]);

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setSearchParams(next);
  };

  const toggleEco = (ecoKey: string) => {
    const current = ecoFilter ? ecoFilter.split(',').filter(Boolean) : [];
    const next = current.includes(ecoKey)
      ? current.filter((k) => k !== ecoKey)
      : [...current, ecoKey];
    updateParam('ecoFilter', next.join(','));
  };

  const resetFilters = () => {
    setSearchInput('');
    setSearchParams({});
  };

  const hasFilters = Boolean(search || (category !== 'all') || (size !== 'all') || (color !== 'all') || maxPrice || ecoFilter);
  const selectedEcoSet = new Set(ecoFilter ? ecoFilter.split(',').filter(Boolean) : []);

  const FilterControls = (
    <div className="space-y-6">
      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
          Category
        </h3>
        <div className="mt-2.5 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
              category === 'all' ? 'bg-forest-700 text-white' : 'text-forest-800 hover:bg-cream-200'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateParam('category', cat.slug)}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                category === cat.slug
                  ? 'bg-forest-700 text-white'
                  : 'text-forest-800 hover:bg-cream-200'
              }`}
            >
              <span>{cat.name}</span>
              <span className="text-xs opacity-70">{cat.productCount}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
          Max Price (₹)
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {['', '1000', '1500', '2000', '2500'].map((val) => (
            <button
              key={val || 'any'}
              type="button"
              onClick={() => updateParam('maxPrice', val)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                maxPrice === val
                  ? 'border-forest-700 bg-forest-700 text-white'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
              }`}
            >
              {val ? `Under ₹${val}` : 'Any'}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
          Size
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SIZE_OPTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => updateParam('size', s)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                size === s
                  ? 'border-forest-700 bg-forest-700 text-white'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
              }`}
            >
              {s === 'all' ? 'All' : s}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
          Color
        </h3>
        <select
          value={color}
          onChange={(e) => updateParam('color', e.target.value)}
          className="input-field mt-2 py-2"
        >
          {COLOR_OPTIONS.map((c) => (
            <option key={c} value={c}>
              {c === 'all' ? 'All Colors' : c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
          Sustainability Attributes
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {ECO_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => toggleEco(opt.key)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                selectedEcoSet.has(opt.key)
                  ? 'border-forest-700 bg-sage-200 text-forest-900'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {hasFilters && (
        <button type="button" onClick={resetFilters} className="btn-secondary w-full py-2 text-xs">
          <X className="h-3.5 w-3.5" /> Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-cream-300 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
            EcoStyle Catalogue
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-forest-900 sm:text-4xl">
            Shop All Fashion
          </h1>
          <p className="mt-1 text-sm text-forest-700/75">
            {loading ? 'Loading products...' : `${products.length} product(s) found`}
          </p>
        </div>

        {/* Search + Sort bar */}
        <div className="flex flex-wrap items-center gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateParam('search', searchInput.trim());
            }}
            className="relative flex-1 sm:w-64 sm:flex-none"
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest-700/50" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search shirts, dresses, shoes..."
              className="input-field rounded-full py-2 pl-10 pr-4"
            />
          </form>

          <select
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            aria-label="Sort products"
            className="input-field w-auto rounded-full py-2"
          >
            <option value="popular">Sort: Popularity</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest First</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="btn-secondary py-2 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="card-surface sticky top-28 p-5">
            <div className="mb-4 flex items-center gap-2 border-b border-cream-200 pb-3">
              <Filter className="h-4 w-4 text-forest-700" />
              <h2 className="font-sans text-sm font-semibold text-forest-900">Filter Products</h2>
            </div>
            {FilterControls}
          </div>
        </aside>

        {/* Mobile Filter Panel */}
        {mobileFiltersOpen && (
          <div className="card-surface p-5 lg:hidden">{FilterControls}</div>
        )}

        {/* Product Grid */}
        <section className="lg:col-span-9">
          {error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="card-surface flex flex-col items-center justify-center p-14 text-center">
              <Search className="h-10 w-10 text-sage-400" />
              <h3 className="mt-4 font-display text-2xl font-semibold text-forest-900">
                No matching products
              </h3>
              <p className="mt-2 max-w-md text-sm text-forest-700/75">
                Try loosening your search terms, price cap, or sustainability attributes.
              </p>
              <button type="button" onClick={resetFilters} className="btn-primary mt-5">
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
