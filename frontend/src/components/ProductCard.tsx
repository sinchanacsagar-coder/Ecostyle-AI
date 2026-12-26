import { Heart, Leaf, ShoppingBag, Sparkles, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { formatINR } from '../services/api';
import { useShop } from '../context/ShopContext';
import { FallbackImage } from './FallbackImage';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { wishlistIds, toggleWishlist, addToCart } = useShop();
  const isWished = wishlistIds.has(product.id);
  const outOfStock = product.stockQuantity <= 0;

  return (
    <article className="group card-surface flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-soft">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-cream-200">
        <Link to={`/products/${product.slug}`} className="block h-full w-full">
          <FallbackImage
            src={product.primaryImage}
            alt={product.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top badges */}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col gap-1.5">
          {product.sustainability.isSustainablePick && (
            <span className="inline-flex items-center gap-1 rounded-full bg-forest-800/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-cream-50 backdrop-blur-sm">
              <Leaf className="h-3 w-3 text-sage-200" />
              Eco Pick
            </span>
          )}
          {product.discountPercent > 0 && (
            <span className="inline-flex w-fit items-center rounded-full bg-terracotta-500 px-2.5 py-1 text-[11px] font-semibold text-white">
              -{Math.round(product.discountPercent)}%
            </span>
          )}
          {outOfStock && (
            <span className="inline-flex w-fit items-center rounded-full bg-forest-900/80 px-2.5 py-1 text-[11px] font-semibold text-white">
              Out of stock
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWished ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-forest-800 shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-white"
        >
          <Heart className={`h-4 w-4 ${isWished ? 'fill-terracotta-500 text-terracotta-500' : ''}`} />
        </button>

        {/* Try-on badge */}
        {product.tryonCompatible && (
          <Link
            to={`/try-on?product=${product.slug}`}
            className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-forest-800 shadow-sm backdrop-blur-sm transition hover:bg-sage-100"
          >
            <Sparkles className="h-3 w-3 text-forest-700" />
            Try On
          </Link>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-forest-700/70">
          <span className="truncate font-medium uppercase tracking-wider">{product.brand}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-forest-800">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {product.ratingAvg.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/products/${product.slug}`}
          className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-forest-900 transition-colors hover:text-forest-600"
        >
          {product.name}
        </Link>

        <p className="mt-1 line-clamp-1 text-xs text-forest-700/65">
          {product.sustainability.materialComposition}
        </p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-3">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-base font-bold text-forest-900">
                {formatINR(product.effectivePrice)}
              </span>
              {product.discountPercent > 0 && (
                <span className="text-xs text-forest-700/50 line-through">
                  {formatINR(product.price)}
                </span>
              )}
            </div>
            {product.stockQuantity > 0 && product.stockQuantity <= 8 && (
              <p className="text-[11px] font-medium text-terracotta-600">
                Only {product.stockQuantity} left
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={() =>
              addToCart(product.id, {
                quantity: 1,
                selectedSize: product.sizes[0] || 'M',
                selectedColor: product.colors[0] || 'Standard'
              })
            }
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-700 text-white transition hover:bg-forest-800 disabled:cursor-not-allowed disabled:bg-cream-300 disabled:text-forest-700/50"
          >
            <ShoppingBag className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="card-surface overflow-hidden">
      <div className="aspect-[4/5] animate-pulse bg-cream-200" />
      <div className="space-y-2.5 p-4">
        <div className="h-3 w-1/3 animate-pulse rounded bg-cream-200" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-cream-200" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-cream-200" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-16 animate-pulse rounded bg-cream-200" />
          <div className="h-9 w-9 animate-pulse rounded-full bg-cream-200" />
        </div>
      </div>
    </div>
  );
}
