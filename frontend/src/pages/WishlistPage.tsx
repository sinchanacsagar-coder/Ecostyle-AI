import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { ProductCard } from '../components/ProductCard';

export function WishlistPage() {
  const { user } = useAuth();
  const { wishlistItems } = useShop();

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Heart className="mx-auto h-12 w-12 text-sage-400" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-forest-900">
          Your Wishlist
        </h1>
        <p className="mt-2 text-sm text-forest-700/75">
          Sign in to save your favourite styles and greener picks for later.
        </p>
        <Link to="/login" className="btn-primary mt-6">
          Log In to Continue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cream-300 pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-forest-900 sm:text-4xl">
            Saved Wishlist
          </h1>
          <p className="mt-1 text-sm text-forest-700/75">
            {wishlistItems.length} item(s) saved
          </p>
        </div>
        <Link to="/shop" className="btn-secondary">
          <ShoppingBag className="h-4 w-4" /> Continue Shopping
        </Link>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="card-surface mt-8 p-14 text-center">
          <Heart className="mx-auto h-10 w-10 text-sage-400" />
          <h2 className="mt-3 font-display text-2xl font-semibold text-forest-900">
            Your wishlist is empty
          </h2>
          <p className="mt-2 text-sm text-forest-700/75">
            Tap the heart icon on any product to keep track of styles you love.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {wishlistItems.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
