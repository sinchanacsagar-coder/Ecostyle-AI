import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import type { Address } from '../types';

const PAYMENT_METHODS = [
  'Simulated UPI',
  'Simulated Net Banking',
  'Simulated Card (Test Token)',
  'Cash on Delivery (Demo)'
] as const;

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { cartItems, cartSummary, refreshCart } = useShop();
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);

  const [shippingName, setShippingName] = useState(user?.name || '');
  const [shippingPhone, setShippingPhone] = useState(user?.phone || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]>('Simulated UPI');
  const [simulateFailure, setSimulateFailure] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    api
      .get('/addresses')
      .then((res) => {
        const list: Address[] = res.data.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def.id);
          setShippingName(def.recipientName);
          setShippingPhone(def.phone);
          setStreet(def.street);
          setCity(def.city);
          setState(def.state);
          setPostalCode(def.postalCode);
          setCountry(def.country);
        }
      })
      .catch(() => {});
  }, [user]);

  const applySavedAddress = (addr: Address) => {
    setSelectedAddressId(addr.id);
    setShippingName(addr.recipientName);
    setShippingPhone(addr.phone);
    setStreet(addr.street);
    setCity(addr.city);
    setState(addr.state);
    setPostalCode(addr.postalCode);
    setCountry(addr.country);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setSubmitting(true);
    try {
      const { data } = await api.post('/orders/checkout', {
        addressId: selectedAddressId,
        shippingName,
        shippingPhone,
        street,
        city,
        state,
        postalCode,
        country,
        paymentMethod,
        simulatePaymentFailure: simulateFailure,
        notes: notes || null
      });
      await refreshCart();
      showToast(data.message || 'Order placed!', 'success');
      navigate(`/orders/${data.order.orderNumber}`, { state: { justPlaced: true } });
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Checkout failed. Please check your details.');
      setCheckoutError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-forest-900">Sign in to checkout</h1>
        <Link to="/login" className="btn-primary mt-6">
          Log In
        </Link>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-forest-900">Your cart is empty</h1>
        <p className="mt-2 text-sm text-forest-700/75">Add products before proceeding to checkout.</p>
        <Link to="/shop" className="btn-primary mt-6">
          Browse Catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-semibold text-forest-900 sm:text-4xl">Checkout</h1>

      {/* Sandbox Security Notice */}
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-sage-300 bg-sage-50 p-4 text-xs leading-relaxed text-forest-900">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-forest-700" />
        <div>
          <strong>Simulated / Test Payment Sandbox Only:</strong> Never enter real credit/debit card
          numbers, CVV, or bank credentials. This checkout creates a uniquely numbered order record
          in MySQL and simulates payment status safely.
        </div>
      </div>

      {checkoutError && (
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{checkoutError}</span>
        </div>
      )}

      <form onSubmit={handleCheckout} className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Saved addresses */}
          {addresses.length > 0 && (
            <section className="card-surface p-6">
              <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-forest-900">
                <MapPin className="h-4 w-4 text-forest-700" /> Saved Addresses
              </h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr)}
                    className={`rounded-2xl border p-3.5 text-left text-xs transition ${
                      selectedAddressId === addr.id
                        ? 'border-forest-700 bg-sage-50 ring-1 ring-forest-700'
                        : 'border-cream-300 bg-white hover:border-sage-400'
                    }`}
                  >
                    <p className="font-semibold text-forest-900">
                      {addr.label} {addr.isDefault && <span className="text-sage-500">(Default)</span>}
                    </p>
                    <p className="mt-1 text-forest-800">{addr.recipientName}</p>
                    <p className="text-forest-700/75">
                      {addr.street}, {addr.city}, {addr.state} {addr.postalCode}
                    </p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Delivery Details */}
          <section className="card-surface p-6">
            <h2 className="font-display text-xl font-semibold text-forest-900">Delivery Details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-semibold text-forest-800">Full Name *</label>
                <input
                  required
                  value={shippingName}
                  onChange={(e) => setShippingName(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-800">Phone Number *</label>
                <input
                  required
                  value={shippingPhone}
                  onChange={(e) => setShippingPhone(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-forest-800">Street Address *</label>
                <input
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="House/flat number, street, landmark"
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-800">City *</label>
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-800">State *</label>
                <input
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-800">Postal Code *</label>
                <input
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-forest-800">Country *</label>
                <input
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="input-field mt-1"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-forest-800">Order Notes (Optional)</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Leave at reception, plastic-free packaging preferred"
                  className="input-field mt-1"
                />
              </div>
            </div>
          </section>

          {/* Simulated Payment */}
          <section className="card-surface p-6">
            <h2 className="font-display text-xl font-semibold text-forest-900">
              Payment Method (Sandbox)
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {PAYMENT_METHODS.map((method) => (
                <label
                  key={method}
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-sm transition ${
                    paymentMethod === method
                      ? 'border-forest-700 bg-sage-50 font-semibold text-forest-900'
                      : 'border-cream-300 bg-white text-forest-800 hover:border-sage-400'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                    className="text-forest-700 focus:ring-forest-700"
                  />
                  <span>{method}</span>
                </label>
              ))}
            </div>

            <label className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <input
                type="checkbox"
                checked={simulateFailure}
                onChange={(e) => setSimulateFailure(e.target.checked)}
              />
              <span>Demo toggle: Simulate payment failure (preserves cart &amp; stock)</span>
            </label>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="card-surface sticky top-28 p-6">
            <h2 className="font-display text-xl font-semibold text-forest-900">Order Summary</h2>
            <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto divide-y divide-cream-200">
              {cartItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 pt-3 first:pt-0 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-forest-900">{item.name}</p>
                    <p className="text-xs text-forest-700/70">
                      Qty {item.quantity} · {item.selectedSize} · {item.selectedColor}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-forest-900">
                    {formatINR(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-5 space-y-2 border-t border-cream-300 pt-4 text-sm">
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
                <dt>Delivery</dt>
                <dd>
                  {cartSummary.deliveryCharge === 0 ? 'FREE' : formatINR(cartSummary.deliveryCharge)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-cream-300 pt-3 text-lg font-bold text-forest-900">
                <dt>Final Total</dt>
                <dd>{formatINR(cartSummary.totalAmount)}</dd>
              </div>
            </dl>

            <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full py-3.5">
              {submitting ? (
                'Placing Order...'
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {simulateFailure ? 'Test Failed Payment' : `Place Order (${formatINR(cartSummary.totalAmount)})`}
                </>
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-forest-700/70">
              <CheckCircle2 className="h-3.5 w-3.5 text-forest-700" />
              Unique order number generated instantaneously
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}
