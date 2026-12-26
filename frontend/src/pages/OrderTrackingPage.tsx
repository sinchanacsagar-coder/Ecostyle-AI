import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Home,
  Leaf,
  Package,
  Truck,
  XCircle
} from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Order } from '../types';
import { FallbackImage } from '../components/FallbackImage';
import { ConfirmModal } from '../components/ConfirmModal';

const STEPS = [
  { key: 'Order Placed', icon: ClipboardCheck },
  { key: 'Confirmed', icon: CheckCircle2 },
  { key: 'Packed', icon: Package },
  { key: 'Shipped', icon: Truck },
  { key: 'Out for Delivery', icon: Truck },
  { key: 'Delivered', icon: Home }
];

export function OrderTrackingPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { showToast } = useToast();
  const justPlaced = Boolean((location.state as { justPlaced?: boolean } | null)?.justPlaced);

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = async () => {
    if (!orderNumber) return;
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/orders/${orderNumber}`);
      setOrder(data.order);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not load order details.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [orderNumber]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await api.patch(`/orders/${order.orderNumber}/cancel`);
      showToast('Order cancelled and stock restored.', 'info');
      setCancelOpen(false);
      await fetchOrder();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not cancel order.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-3xl bg-cream-200" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-red-600" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-forest-900">
          {error || 'Order not found'}
        </h1>
        <Link to="/profile" className="btn-primary mt-6">
          View Order History
        </Link>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.status);
  const isCancelled = order.status === 'Cancelled';
  const canCancel = ['Order Placed', 'Confirmed'].includes(order.status);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {justPlaced && !isCancelled && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-sage-300 bg-forest-800 p-5 text-white shadow-soft">
          <CheckCircle2 className="h-7 w-7 shrink-0 text-sage-200" />
          <div>
            <h2 className="font-sans text-base font-semibold">Thank you! Order Confirmed.</h2>
            <p className="text-xs text-cream-200">
              Your unique tracking ID is <strong>{order.orderNumber}</strong>.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cream-300 pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
            Order Tracking
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-forest-900">
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-forest-700/75">
            Placed on {new Date(order.createdAt).toLocaleString()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              isCancelled
                ? 'bg-red-100 text-red-800'
                : order.status === 'Delivered'
                  ? 'bg-forest-700 text-white'
                  : 'bg-sage-100 text-forest-900'
            }`}
          >
            Status: {order.status}
          </span>
          <span className="rounded-full bg-cream-200 px-3.5 py-1.5 text-xs font-semibold text-forest-800">
            Payment: {order.paymentStatus}
          </span>
          {canCancel && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="rounded-full border border-red-200 bg-white px-4 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>

      {/* Visual Progress Tracker */}
      <section className="card-surface mt-8 p-6 sm:p-8">
        {isCancelled ? (
          <div className="flex items-center gap-3 text-red-700">
            <XCircle className="h-8 w-8 shrink-0" />
            <div>
              <h2 className="font-sans text-base font-semibold">This order was cancelled.</h2>
              <p className="text-xs text-red-700/80">
                Any reserved stock has been restored automatically.
              </p>
            </div>
          </div>
        ) : (
          <ol className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const completed = idx <= currentIdx;
              const isCurrent = idx === currentIdx;
              return (
                <li key={step.key} className="flex flex-col items-center text-center">
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-2 transition ${
                      completed
                        ? 'border-forest-700 bg-forest-700 text-white'
                        : 'border-cream-300 bg-cream-50 text-forest-700/40'
                    } ${isCurrent ? 'ring-4 ring-sage-200' : ''}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span
                    className={`mt-2 text-xs font-semibold ${
                      completed ? 'text-forest-900' : 'text-forest-700/50'
                    }`}
                  >
                    {step.key}
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {/* History Timeline */}
        {order.statusHistory.length > 0 && (
          <div className="mt-8 border-t border-cream-200 pt-5">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
              Tracking Updates
            </h3>
            <ul className="mt-3 space-y-2.5">
              {[...order.statusHistory].reverse().map((ev, idx) => (
                <li key={idx} className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <span>
                    <strong className="text-forest-900">{ev.status}</strong> —{' '}
                    <span className="text-forest-700/80">{ev.note}</span>
                  </span>
                  <span className="text-forest-700/60">
                    {new Date(ev.timestamp).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Details Grid */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="card-surface p-6 lg:col-span-7">
          <h2 className="font-display text-xl font-semibold text-forest-900">Ordered Items</h2>
          <ul className="mt-4 divide-y divide-cream-200">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-4 py-3 first:pt-0">
                <FallbackImage
                  src={item.productImage}
                  alt={item.productName}
                  className="h-16 w-14 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-forest-900">{item.productName}</p>
                  <p className="text-xs text-forest-700/70">
                    {item.brand} · Size {item.selectedSize} · {item.selectedColor} · Qty {item.quantity}
                  </p>
                  {item.isSustainable && (
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-semibold text-forest-800">
                      <Leaf className="h-2.5 w-2.5" /> Sustainable Pick
                    </span>
                  )}
                </div>
                <span className="text-sm font-bold text-forest-900">{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card-surface space-y-5 p-6 lg:col-span-5">
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
              Delivery Address
            </h3>
            <p className="mt-1.5 text-sm font-semibold text-forest-900">{order.shippingName}</p>
            <p className="text-xs text-forest-800/80">{order.shippingAddress}</p>
            <p className="mt-1 text-xs text-forest-700/75">{order.shippingPhone}</p>
          </div>

          <div className="border-t border-cream-200 pt-4">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-forest-700">
              Payment Summary
            </h3>
            <dl className="mt-2.5 space-y-1.5 text-sm">
              <div className="flex justify-between text-forest-800/80">
                <dt>Subtotal</dt>
                <dd>{formatINR(order.subtotal)}</dd>
              </div>
              {order.discountTotal > 0 && (
                <div className="flex justify-between text-forest-700">
                  <dt>Discounts</dt>
                  <dd>-{formatINR(order.discountTotal)}</dd>
                </div>
              )}
              <div className="flex justify-between text-forest-800/80">
                <dt>Delivery</dt>
                <dd>{order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}</dd>
              </div>
              <div className="flex justify-between border-t border-cream-200 pt-2 font-bold text-forest-900">
                <dt>Total</dt>
                <dd>{formatINR(order.totalAmount)}</dd>
              </div>
            </dl>
            <p className="mt-2 text-[11px] text-forest-700/65">
              Method: {order.paymentMethod}
              {order.payment?.transactionRef ? ` · Ref: ${order.payment.transactionRef}` : ''}
            </p>
          </div>
        </section>
      </div>

      <ConfirmModal
        open={cancelOpen}
        title="Cancel this order?"
        message="This will cancel your order and restore product stock. This action cannot be undone."
        confirmLabel="Yes, Cancel Order"
        loading={cancelling}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
