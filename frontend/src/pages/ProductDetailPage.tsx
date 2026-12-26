import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Heart,
  Leaf,
  Package,
  Scale,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  X
} from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import type { GreenerAlternative, Product, Review } from '../types';
import { FallbackImage } from '../components/FallbackImage';

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useShop();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [alternatives, setAlternatives] = useState<GreenerAlternative[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [compareOpen, setCompareOpen] = useState(false);

  // Review form
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  const fetchDetail = async () => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/products/${slug}`);
      setProduct(data.product);
      setReviews(data.reviews || []);
      setAlternatives(data.greenerAlternatives || []);
      setSelectedSize(data.product.sizes[0] || 'M');
      setSelectedColor(data.product.colors[0] || 'Standard');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Product not found.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [slug]);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!product) return;
    if (!user) {
      showToast('Please log in to write a review.', 'info');
      navigate('/login');
      return;
    }
    setSubmittingRev(true);
    try {
      await api.post(`/products/${product.id}/reviews`, {
        rating: revRating,
        title: revTitle,
        comment: revComment
      });
      showToast('Review submitted!', 'success');
      setRevTitle('');
      setRevComment('');
      setRevRating(5);
      await fetchDetail();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not submit review.'), 'error');
    } finally {
      setSubmittingRev(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="aspect-[4/5] animate-pulse rounded-3xl bg-cream-200" />
          <div className="space-y-4">
            <div className="h-6 w-1/3 animate-pulse rounded bg-cream-200" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-cream-200" />
            <div className="h-24 animate-pulse rounded bg-cream-200" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-terracotta-500" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-forest-900">
          {error || 'Product not found'}
        </h1>
        <Link to="/shop" className="btn-primary mt-6">
          <ArrowLeft className="h-4 w-4" /> Back to Shop
        </Link>
      </div>
    );
  }

  const isWished = wishlistIds.has(product.id);
  const outOfStock = product.stockQuantity <= 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-forest-700/70">
        <Link to="/" className="hover:text-forest-900">Home</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-forest-900">Shop</Link>
        {product.categorySlug && (
          <>
            <span>/</span>
            <Link to={`/shop?category=${product.categorySlug}`} className="hover:text-forest-900">
              {product.categoryName}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="truncate font-medium text-forest-900">{product.name}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-cream-300 bg-cream-200 shadow-card">
            <FallbackImage
              src={product.primaryImage}
              alt={product.name}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-sage-500">
              {product.brand}
            </span>
            {product.sustainability.isSustainablePick && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 px-2.5 py-1 text-[11px] font-semibold text-forest-800">
                <Leaf className="h-3 w-3" /> Sustainable Pick
              </span>
            )}
            <span className="rounded-full bg-cream-200 px-2.5 py-1 text-[11px] font-medium text-forest-800">
              SKU: {product.sku}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-forest-900 sm:text-4xl">
            {product.name}
          </h1>

          {/* Rating & Stock */}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-forest-900">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {product.ratingAvg.toFixed(1)}
              <span className="font-normal text-forest-700/70">
                ({product.reviewCount} reviews)
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                outOfStock
                  ? 'bg-red-50 text-red-700'
                  : product.stockQuantity <= 8
                    ? 'bg-amber-50 text-amber-800'
                    : 'bg-sage-100 text-forest-800'
              }`}
            >
              {outOfStock ? 'Out of stock' : `${product.stockQuantity} in stock`}
            </span>
          </div>

          {/* Price */}
          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-forest-900">
              {formatINR(product.effectivePrice)}
            </span>
            {product.discountPercent > 0 && (
              <>
                <span className="text-lg text-forest-700/50 line-through">
                  {formatINR(product.price)}
                </span>
                <span className="rounded-full bg-terracotta-500 px-2.5 py-0.5 text-xs font-semibold text-white">
                  Save {Math.round(product.discountPercent)}%
                </span>
              </>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-forest-800/80">{product.description}</p>

          {/* Colors */}
          <div className="mt-6">
            <label className="text-xs font-semibold uppercase tracking-wider text-forest-800">
              Color: <span className="font-normal text-forest-700">{selectedColor}</span>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSelectedColor(c)}
                  className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    selectedColor === c
                      ? 'border-forest-700 bg-forest-700 text-white'
                      : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div className="mt-5">
            <label className="text-xs font-semibold uppercase tracking-wider text-forest-800">
              Size: <span className="font-normal text-forest-700">{selectedSize}</span>
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSize(s)}
                  className={`min-w-[46px] rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    selectedSize === s
                      ? 'border-forest-700 bg-forest-700 text-white'
                      : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-cream-300 bg-white px-2 py-1">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full text-forest-900 hover:bg-cream-200"
              >
                -
              </button>
              <span className="w-8 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(product.stockQuantity || 1, q + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full text-forest-900 hover:bg-cream-200"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() =>
                addToCart(product.id, { quantity, selectedSize, selectedColor })
              }
              className="btn-primary flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              {outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-cream-300 bg-white text-forest-800 transition hover:border-terracotta-500"
            >
              <Heart className={`h-5 w-5 ${isWished ? 'fill-terracotta-500 text-terracotta-500' : ''}`} />
            </button>
          </div>

          {product.tryonCompatible && (
            <Link
              to={`/try-on?product=${product.slug}`}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-full border border-sage-300 bg-sage-50 px-5 py-3 text-sm font-semibold text-forest-800 transition hover:bg-sage-100"
            >
              <Sparkles className="h-4 w-4 text-forest-700" />
              Try This Item On Virtually
            </Link>
          )}

          {/* Sustainability Transparency Panel */}
          <div className="mt-8 rounded-2xl border border-sage-200 bg-sage-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-forest-900">
                <Leaf className="h-4 w-4 text-forest-700" />
                Material &amp; Sustainability Details
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  product.sustainability.materialsVerified
                    ? 'bg-forest-700 text-white'
                    : 'border border-amber-300 bg-amber-50 text-amber-900'
                }`}
              >
                {product.sustainability.materialsVerified ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Verified
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3 w-3" /> Unverified Demo Info
                  </>
                )}
              </span>
            </div>

            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-forest-700">Composition</dt>
                <dd className="mt-0.5 text-forest-900">{product.sustainability.materialComposition}</dd>
              </div>
              <div>
                <dt className="font-semibold text-forest-700">Eco Tier</dt>
                <dd className="mt-0.5 capitalize text-forest-900">{product.sustainability.ecoTier}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 font-semibold text-forest-700">
                  <Package className="h-3.5 w-3.5" /> Packaging
                </dt>
                <dd className="mt-0.5 text-forest-900">{product.sustainability.packagingInfo}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1 font-semibold text-forest-700">
                  <ShieldCheck className="h-3.5 w-3.5" /> Durability
                </dt>
                <dd className="mt-0.5 text-forest-900">{product.sustainability.durabilityInfo}</dd>
              </div>
              {product.sustainability.recycledMaterialPercent !== null && (
                <div>
                  <dt className="font-semibold text-forest-700">Recycled Material %</dt>
                  <dd className="mt-0.5 text-forest-900">
                    {product.sustainability.recycledMaterialPercent}%{' '}
                    {!product.sustainability.materialsVerified && '(unverified)'}
                  </dd>
                </div>
              )}
              {product.sustainability.organicMaterialPercent !== null && (
                <div>
                  <dt className="font-semibold text-forest-700">Organic Material %</dt>
                  <dd className="mt-0.5 text-forest-900">
                    {product.sustainability.organicMaterialPercent}%{' '}
                    {!product.sustainability.materialsVerified && '(unverified)'}
                  </dd>
                </div>
              )}
              {product.sustainability.certificationName && (
                <div className="sm:col-span-2">
                  <dt className="font-semibold text-forest-700">Certification</dt>
                  <dd className="mt-0.5 text-forest-900">
                    {product.sustainability.certificationName}{' '}
                    {!product.sustainability.certificationVerified && (
                      <span className="ml-1 text-amber-800">(Not independently verified)</span>
                    )}
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-3 border-t border-sage-200 pt-3 text-[11px] text-forest-800/70">
              {product.sustainability.verificationNotes}
            </p>
          </div>
        </div>
      </div>

      {/* GREENER ALTERNATIVES SECTION */}
      {alternatives.length > 0 && (
        <section className="mt-16 rounded-3xl border border-sage-200 bg-white p-6 shadow-soft sm:p-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-forest-800">
                <Leaf className="h-3.5 w-3.5" />
                Eco-Friendly Shopping Engine
              </span>
              <h2 className="mt-2 font-display text-3xl font-semibold text-forest-900">
                Looking for a greener alternative?
              </h2>
              <p className="mt-1 text-sm text-forest-700/80">
                Matched by category, style, price range, material profile, durability, and ratings.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="btn-secondary"
            >
              <Scale className="h-4 w-4" /> Compare Side by Side
            </button>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {alternatives.map(({ product: alt, comparison }) => (
              <div
                key={alt.id}
                className="flex flex-col rounded-2xl border border-sage-200/80 bg-cream-50 p-4 transition hover:border-sage-400 hover:shadow-card"
              >
                <div className="flex gap-4">
                  <Link to={`/products/${alt.slug}`} className="shrink-0">
                    <FallbackImage
                      src={alt.primaryImage}
                      alt={alt.name}
                      className="h-28 w-24 rounded-xl object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-sage-500">
                      {alt.brand}
                    </span>
                    <Link
                      to={`/products/${alt.slug}`}
                      className="mt-0.5 block text-sm font-semibold text-forest-900 hover:underline"
                    >
                      {alt.name}
                    </Link>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-forest-900">
                        {formatINR(alt.effectivePrice)}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          comparison.priceDifference <= 0
                            ? 'bg-sage-200 text-forest-900'
                            : 'bg-cream-200 text-forest-800'
                        }`}
                      >
                        {comparison.priceDifferenceLabel}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-cream-300 pt-3 text-xs text-forest-800/85">
                  <p>
                    <strong className="text-forest-900">Material:</strong>{' '}
                    {alt.sustainability.materialComposition}
                  </p>
                  <p>
                    <strong className="text-forest-900">Why recommended:</strong>{' '}
                    {comparison.recommendationReasons[0]}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {alt.sustainability.attributes.slice(0, 3).map((attr) => (
                      <span
                        key={attr}
                        className="rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-medium capitalize text-forest-800"
                      >
                        {attr}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-auto flex items-center gap-2 pt-4">
                  <Link to={`/products/${alt.slug}`} className="btn-secondary flex-1 py-2 text-xs">
                    View Item <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    disabled={alt.stockQuantity <= 0}
                    onClick={() =>
                      addToCart(alt.id, {
                        quantity: 1,
                        selectedSize: alt.sizes[0] || 'M',
                        selectedColor: alt.colors[0] || 'Standard'
                      })
                    }
                    className="btn-primary py-2 text-xs"
                  >
                    Add
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* CUSTOMER REVIEWS */}
      <section className="mt-16 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-2xl font-semibold text-forest-900">
            Customer Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <div className="card-surface mt-4 p-8 text-center text-sm text-forest-700/75">
              No reviews yet. Be the first to share how this piece fits and feels!
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {reviews.map((rev) => (
                <article key={rev.id} className="card-surface p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-cream-300'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs text-forest-700/60">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="mt-2 font-sans text-sm font-semibold text-forest-900">{rev.title}</h3>
                  <p className="mt-1 text-sm text-forest-800/80">{rev.comment}</p>
                  <p className="mt-2 text-xs font-medium text-forest-700/70">— {rev.userName}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <form onSubmit={handleReviewSubmit} className="card-surface p-6">
            <h3 className="font-display text-xl font-semibold text-forest-900">Write a Review</h3>
            <div className="mt-4">
              <label className="text-xs font-semibold text-forest-800">Rating</label>
              <div className="mt-1.5 flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="rounded-lg p-1"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-6 w-6 ${
                        star <= revRating ? 'fill-amber-400 text-amber-400' : 'text-cream-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <label className="text-xs font-semibold text-forest-800">Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={revTitle}
                onChange={(e) => setRevTitle(e.target.value)}
                placeholder="e.g. Breathable fabric and great fit"
                className="input-field mt-1"
              />
            </div>

            <div className="mt-4">
              <label className="text-xs font-semibold text-forest-800">Review</label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Share details about sizing, comfort, and durability..."
                className="input-field mt-1"
              />
            </div>

            <button type="submit" disabled={submittingRev} className="btn-primary mt-5 w-full">
              {submittingRev ? 'Submitting...' : user ? 'Submit Review' : 'Log In to Review'}
            </button>
          </form>
        </div>
      </section>

      {/* SIDE-BY-SIDE COMPARISON MODAL */}
      {compareOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-6 shadow-float sm:p-8">
            <div className="flex items-center justify-between border-b border-cream-200 pb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-forest-900">
                  Side-by-Side Comparison
                </h3>
                <p className="text-xs text-forest-700/75">
                  Illustrative demo attributes are clearly marked as unverified where applicable.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="rounded-full p-2 hover:bg-cream-200"
                aria-label="Close comparison"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-cream-300">
                    <th className="w-36 py-3 pr-4 font-semibold text-forest-700">Attribute</th>
                    <th className="rounded-t-xl bg-cream-100 p-3 font-semibold text-forest-900">
                      Original: {product.name}
                    </th>
                    {alternatives.map(({ product: alt }) => (
                      <th key={alt.id} className="rounded-t-xl bg-sage-50 p-3 font-semibold text-forest-900">
                        {alt.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Price</td>
                    <td className="bg-cream-100 p-3 font-bold">{formatINR(product.effectivePrice)}</td>
                    {alternatives.map(({ product: alt, comparison }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">
                        <span className="font-bold">{formatINR(alt.effectivePrice)}</span>
                        <span className="ml-1.5 text-[10px] text-forest-700">
                          ({comparison.priceDifferenceLabel})
                        </span>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Materials</td>
                    <td className="bg-cream-100 p-3">{product.sustainability.materialComposition}</td>
                    {alternatives.map(({ product: alt }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">{alt.sustainability.materialComposition}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Packaging</td>
                    <td className="bg-cream-100 p-3">{product.sustainability.packagingInfo}</td>
                    {alternatives.map(({ product: alt }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">{alt.sustainability.packagingInfo}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Durability</td>
                    <td className="bg-cream-100 p-3">{product.sustainability.durabilityInfo}</td>
                    {alternatives.map(({ product: alt }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">{alt.sustainability.durabilityInfo}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Rating</td>
                    <td className="bg-cream-100 p-3">{product.ratingAvg.toFixed(1)} ★</td>
                    {alternatives.map(({ product: alt }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">{alt.ratingAvg.toFixed(1)} ★</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-forest-700">Verification</td>
                    <td className="bg-cream-100 p-3">
                      {product.sustainability.materialsVerified ? 'Verified' : 'Unverified demo data'}
                    </td>
                    {alternatives.map(({ product: alt }) => (
                      <td key={alt.id} className="bg-sage-50 p-3">
                        {alt.sustainability.materialsVerified ? 'Verified' : 'Unverified demo data'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
