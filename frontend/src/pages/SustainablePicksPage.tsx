import { useEffect, useState } from 'react';
import { CheckCircle2, Info, Leaf } from 'lucide-react';
import sustainableBanner from '../assets/sustainable-banner.jpg';
import { api } from '../services/api';
import type { Product } from '../types';
import { ProductCard, ProductCardSkeleton } from '../components/ProductCard';

const ECO_FILTERS = [
  { key: 'all', label: 'All Eco Picks' },
  { key: 'organic', label: 'Organic Materials' },
  { key: 'recycled', label: 'Recycled Materials' },
  { key: 'vegan', label: 'Vegan Materials' },
  { key: 'low-packaging', label: 'Low-Packaging' },
  { key: 'durable', label: 'Durable Products' }
];

export function SustainablePicksPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({ sustainableOnly: 'true', limit: '48' });
    if (selectedFilter !== 'all') params.set('ecoFilter', selectedFilter);
    if (verifiedOnly) params.set('verifiedOnly', 'true');

    api
      .get(`/products?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.data.products || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedFilter, verifiedOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-forest-900 shadow-soft">
        <img
          src={sustainableBanner}
          alt="Organic cotton, linen, and natural hemp swatches"
          className="h-64 w-full object-cover opacity-55 sm:h-72"
        />
        <div className="absolute inset-0 flex flex-col justify-center p-8 text-white sm:p-12">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <Leaf className="h-3.5 w-3.5 text-sage-200" />
            EcoStyle Sustainability Hub
          </span>
          <h1 className="mt-3 max-w-2xl font-display text-3xl font-semibold sm:text-4xl">
            Sustainable Picks, Transparently Labelled
          </h1>
          <p className="mt-2 max-w-xl text-sm text-cream-100/90">
            Browse lower-impact materials including organic cotton, recycled fibres, hemp blends,
            and durable everyday silhouettes.
          </p>
        </div>
      </div>

      {/* Honesty Disclaimer */}
      <div className="mt-6 flex items-start gap-3 rounded-2xl border border-sage-200 bg-sage-50 p-4 text-xs leading-relaxed text-forest-800">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-forest-700" />
        <p>
          <strong>Zero greenwashing promise:</strong> EcoStyle AI never invents carbon savings or
          unverified certifications. Attributes in the demo seed catalogue are labelled as{' '}
          <em>Unverified Demo Info</em> until audited documentation is uploaded by an administrator.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-cream-300 pb-5">
        <div className="flex flex-wrap gap-2">
          {ECO_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setSelectedFilter(f.key)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition ${
                selectedFilter === f.key
                  ? 'border-forest-700 bg-forest-700 text-white'
                  : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-cream-300 bg-white px-4 py-2 text-xs font-medium text-forest-900">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
            className="rounded border-sage-400 text-forest-700 focus:ring-forest-700"
          />
          <CheckCircle2 className="h-3.5 w-3.5 text-forest-700" />
          Independently Verified Only
        </label>
      </div>

      {/* Products */}
      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <Leaf className="mx-auto h-10 w-10 text-sage-400" />
            <h3 className="mt-3 font-display text-2xl font-semibold text-forest-900">
              No matching sustainable items
            </h3>
            <p className="mt-2 text-sm text-forest-700/75">
              {verifiedOnly
                ? 'Demo seed items are honestly marked unverified. Uncheck "Independently Verified Only" to browse demo eco picks.'
                : 'Try choosing another eco material filter.'}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedFilter('all');
                setVerifiedOnly(false);
              }}
              className="btn-primary mt-5"
            >
              Show All Eco Picks
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
