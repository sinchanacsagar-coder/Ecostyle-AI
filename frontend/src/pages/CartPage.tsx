import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Leaf, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { formatINR } from '../services/api';
import { FallbackImage } from '../components/FallbackImage';
import { ConfirmModal } from '../components/ConfirmModal';

export function CartPage() {
  const { user } = useAuth();
  const { cartItems, cartSummary, cartLoading, updateCartQty, removeCartItem } = useShop();
  const [itemToRemove, setItemToRemove] = useState<number | null>(null);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-12 w-12 text-sage-400" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-forest-900">
          Your Shopping Bag
        </h1>
        <p className="mt-2 text-sm text-forest-700/75">
          Sign in to manage your cart, verify live stock, and check out seamlessly.
        </p>
        <Link to="/login" className="btn-primary mt-6">
          Log In to View Cart
        </Link>
      </div>
    );
  }

  const remainingForFreeShip = Math.max(
    0,
    cartSummary.freeDeliveryThreshold - cartSummary.discountedSubtotal
  );
  const progressPct = Math.min(
    100,
    (cartSummary.discountedSubtotal / cartSummary.freeDeliveryThreshold) * 100
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-forest-900 sm:text-4xl">
        Shopping Cart ({cartSummary.itemCount})
      </h1>

      {cartLoading && cartItems.length === 0 ? (
        <div className="mt-8 h-48 animate-pulse rounded-3xl bg-cream-200" />
      ) : cartItems.length === 0 ? (
        <div className="card-surface mt-8 p-14 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-sage-400" />
          <h2 className="mt-3 font-display text-2xl font-semibold text-forest-900">
            Your bag is empty
          </h2>
          <p className="mt-2 text-sm text-forest-700/75">
            Discover timeless wardrobe pieces and eco-friendly picks to add to your order.
          </p>
          <Link to="/shop" className="btn-primary mt-6">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Items */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-2xl border border-sage-200 bg-sage-50 p-4">
              <p className="text-xs font-medium text-forest-900">
                {remainingForFreeShip > 0
                  ? `Add ${formatINR(remainingForFreeShip)} more to unlock free delivery!`
                  : 'You unlocked FREE standard delivery on this order!'}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-sage-200">
                <div
                  className="h-full rounded-full bg-forest-700 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {cartItems.map((item) => (
              <article key={item.id} className="card-surface flex gap-4 p-4 sm:gap-5">
                <Link to={`/products/${item.slug}`} className="shrink-0">
                  <FallbackImage
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-28 w-24 rounded-xl object-cover sm:h-32 sm:w-28"
                  />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-sage-500">
                        {item.brand}
                      </p>
                      <Link
                        to={`/products/${item.slug}`}
                        className="text-sm font-semibold text-forest-900 hover:underline sm:text-base"
                      >
                        {item.name}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-forest-700/75">
                        <span>Size: {item.selectedSize}</span>
                        <span>·</span>
                        <span>Color: {item.selectedColor}</span>
                        {item.isSustainablePick && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-semibold text-forest-800">
                            <Leaf className="h-2.5 w-2.5" /> Eco Pick
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setItemToRemove(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded-full p-2 text-forest-700/60 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                    <div className="flex items-center rounded-full border border-cream-300 bg-cream-50 px-1.5 py-0.5">
                      <button
                        type="button"
                        disabled={item.quantity <= 1}
                        onClick={() => updateCartQty(item.id, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream-200 disabled:opacity-35"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stockQuantity}
                        onClick={() => updateCartQty(item.id, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-cream-200 disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="text-base font-bold text-forest-900">
                        {formatINR(item.lineTotal)}
                      </p>
                      <p className="text-[11px] text-forest-700/60">
                        {formatINR(item.unitPrice)} each · {item.stockQuantity} in stock
                      </p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Summary */}
          <aside className="lg:col-span-4">
            <div className="card-surface sticky top-28 p-6">
              <h2 className="font-display text-xl font-semibold text-forest-900">Order Summary</h2>
              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between text-forest-800/80">
                  <dt>Subtotal</dt>
                  <dd>{formatINR(cartSummary.subtotal)}</dd>
                </div>
                {cartSummary.discountTotal > 0 && (
                  <div className="flex justify-between text-forest-700">
                    <dt>Discounts</dt>
                    <dd>-{formatINR(cartSummary.discountTotal)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-forest-800/80">
                  <dt>Delivery Charges</dt>
                  <dd>
                    {cartSummary.deliveryCharge === 0 ? (
                      <span className="font-semibold text-forest-700">FREE</span>
                    ) : (
                      formatINR(cartSummary.deliveryCharge)
                    )}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-cream-300 pt-3 text-base font-bold text-forest-900">
                  <dt>Total</dt>
                  <dd>{formatINR(cartSummary.totalAmount)}</dd>
                </div>
              </dl>

              <Link to="/checkout" className="btn-primary mt-6 w-full">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/shop" className="btn-ghost mt-2 w-full text-xs">
                Continue Shopping
              </Link>
            </div>
          </aside>
        </div>
      )}

      <ConfirmModal
        open={itemToRemove !== null}
        title="Remove item from cart?"
        message="This product will be removed from your shopping bag. You can always add it back later."
        confirmLabel="Remove"
        onConfirm={async () => {
          if (itemToRemove !== null) await removeCartItem(itemToRemove);
          setItemToRemove(null);
        }}
        onCancel={() => setItemToRemove(null)}
      />
    </div>
  );
}
