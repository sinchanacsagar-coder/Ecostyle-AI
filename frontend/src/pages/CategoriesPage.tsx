import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { api } from '../services/api';
import type { Category } from '../types';
import { FallbackImage } from '../components/FallbackImage';

export function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/categories')
      .then((res) => setCategories(res.data.categories || []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
        Departments
      </p>
      <h1 className="mt-1 font-display text-4xl font-semibold text-forest-900">
        Shop by Category
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-forest-700/80">
        Explore everyday essentials, footwear, accessories, and bags — each paired with transparent
        material information and greener alternative recommendations.
      </p>

      {loading ? (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-80 animate-pulse rounded-3xl bg-cream-200" />
          ))}
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shop?category=${cat.slug}`}
              className="group card-surface overflow-hidden transition hover:-translate-y-1 hover:shadow-soft"
            >
              <div className="relative h-64 overflow-hidden bg-cream-200">
                <FallbackImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-forest-900 backdrop-blur-sm">
                  {cat.productCount} products
                </span>
              </div>
              <div className="p-6">
                <h2 className="font-display text-2xl font-semibold text-forest-900">{cat.name}</h2>
                <p className="mt-2 text-sm text-forest-700/75">{cat.description}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest-700 group-hover:gap-2.5 transition-all">
                  Explore collection <ArrowRight className="h-4 w-4" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
