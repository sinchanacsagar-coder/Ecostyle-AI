import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  Package,
  Plus,
  Sparkles,
  Trash2,
  User as UserIcon
} from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Address, Order, TryonHistoryItem } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'tryon' | 'settings'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [tryonHistory, setTryonHistory] = useState<TryonHistoryItem[]>([]);

  // Profile form
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState(user?.name || '');
  const [addrPhone, setAddrPhone] = useState(user?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [deleteAddrId, setDeleteAddrId] = useState<number | null>(null);

  const loadData = () => {
    if (!user) return;
    api.get('/orders').then((r) => setOrders(r.data.orders || [])).catch(() => {});
    api.get('/addresses').then((r) => setAddresses(r.data.addresses || [])).catch(() => {});
    api.get('/tryon/history').then((r) => setTryonHistory(r.data.history || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-display text-3xl font-semibold text-forest-900">Your Profile</h1>
        <Link to="/login" className="btn-primary mt-6">Log In</Link>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.put('/auth/profile', { name, phone: phone || null });
      await refreshUser();
      showToast('Profile updated.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/addresses', {
        label: addrLabel,
        recipientName: addrName,
        phone: addrPhone,
        street: addrStreet,
        city: addrCity,
        state: addrState,
        postalCode: addrPostal,
        country: 'India'
      });
      showToast('Address added.', 'success');
      setShowAddrForm(false);
      setAddrStreet('');
      setAddrCity('');
      setAddrState('');
      setAddrPostal('');
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await api.patch(`/addresses/${id}/default`);
      showToast('Default address updated.', 'success');
      loadData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-cream-300 pb-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-forest-700 text-xl font-bold text-white">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="font-display text-3xl font-semibold text-forest-900">{user.name}</h1>
            <p className="text-sm text-forest-700/75">
              {user.email} · <span className="capitalize">{user.role}</span>
            </p>
          </div>
        </div>
        {user.role === 'admin' && (
          <Link to="/admin" className="btn-primary">
            Open Admin Dashboard
          </Link>
        )}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { key: 'orders', label: 'Order History', icon: Package },
          { key: 'addresses', label: 'Address Book', icon: MapPin },
          { key: 'tryon', label: 'Saved Try-Ons', icon: Sparkles },
          { key: 'settings', label: 'Profile Info', icon: UserIcon }
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === key
                ? 'bg-forest-700 text-white'
                : 'border border-cream-300 bg-white text-forest-800 hover:bg-sage-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.length === 0 ? (
              <div className="card-surface p-12 text-center">
                <Package className="mx-auto h-10 w-10 text-sage-400" />
                <p className="mt-3 font-display text-xl text-forest-900">No orders yet</p>
                <Link to="/shop" className="btn-primary mt-5">Start Shopping</Link>
              </div>
            ) : (
              orders.map((order) => (
                <article
                  key={order.id}
                  className="card-surface flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="font-semibold text-forest-900">{order.orderNumber}</p>
                    <p className="mt-0.5 text-xs text-forest-700/75">
                      {new Date(order.createdAt).toLocaleDateString()} · {order.items.length} item(s) ·{' '}
                      {order.paymentStatus}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-forest-900">
                      {order.status}
                    </span>
                    <span className="text-sm font-bold text-forest-900">
                      {formatINR(order.totalAmount)}
                    </span>
                    <Link to={`/orders/${order.orderNumber}`} className="btn-secondary py-1.5 text-xs">
                      Track Order
                    </Link>
                  </div>
                </article>
              ))
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div className="space-y-4">
            <button
              type="button"
              onClick={() => setShowAddrForm((s) => !s)}
              className="btn-primary py-2.5 text-xs"
            >
              <Plus className="h-4 w-4" /> Add New Address
            </button>

            {showAddrForm && (
              <form onSubmit={handleAddAddress} className="card-surface grid gap-3 p-6 sm:grid-cols-2">
                <input
                  required
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home / Hostel / Office)"
                  className="input-field"
                />
                <input
                  required
                  value={addrName}
                  onChange={(e) => setAddrName(e.target.value)}
                  placeholder="Recipient name"
                  className="input-field"
                />
                <input
                  required
                  value={addrPhone}
                  onChange={(e) => setAddrPhone(e.target.value)}
                  placeholder="Phone number"
                  className="input-field"
                />
                <input
                  required
                  value={addrPostal}
                  onChange={(e) => setAddrPostal(e.target.value)}
                  placeholder="Postal code"
                  className="input-field"
                />
                <input
                  required
                  value={addrStreet}
                  onChange={(e) => setAddrStreet(e.target.value)}
                  placeholder="Street address"
                  className="input-field sm:col-span-2"
                />
                <input
                  required
                  value={addrCity}
                  onChange={(e) => setAddrCity(e.target.value)}
                  placeholder="City"
                  className="input-field"
                />
                <input
                  required
                  value={addrState}
                  onChange={(e) => setAddrState(e.target.value)}
                  placeholder="State"
                  className="input-field"
                />
                <div className="sm:col-span-2 flex gap-2">
                  <button type="submit" className="btn-primary py-2 text-xs">Save Address</button>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm(false)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((addr) => (
                <div key={addr.id} className="card-surface p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="font-semibold text-forest-900">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="ml-2 rounded-full bg-sage-100 px-2 py-0.5 text-[10px] font-semibold text-forest-800">
                          Default
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteAddrId(addr.id)}
                      className="text-red-600 hover:text-red-800"
                      aria-label="Delete address"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-forest-900">{addr.recipientName}</p>
                  <p className="text-xs text-forest-700/80">
                    {addr.street}, {addr.city}, {addr.state} {addr.postalCode}, {addr.country}
                  </p>
                  <p className="mt-1 text-xs text-forest-700/70">{addr.phone}</p>
                  {!addr.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr.id)}
                      className="mt-3 text-xs font-semibold text-forest-700 underline"
                    >
                      Set as default
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'tryon' && (
          <div>
            {tryonHistory.length === 0 ? (
              <div className="card-surface p-12 text-center">
                <Sparkles className="mx-auto h-10 w-10 text-sage-400" />
                <p className="mt-3 font-display text-xl text-forest-900">
                  No saved try-on results yet
                </p>
                <p className="mt-1 text-xs text-forest-700/75">
                  We never store uploaded photos automatically — only results you explicitly save appear here.
                </p>
                <Link to="/try-on" className="btn-primary mt-5">Open Virtual Try-On</Link>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {tryonHistory.map((item) => (
                  <div key={item.id} className="card-surface overflow-hidden">
                    <img
                      src={item.resultImageUrl}
                      alt={item.productName}
                      className="aspect-[4/5] w-full object-cover"
                    />
                    <div className="p-3">
                      <Link
                        to={`/products/${item.productSlug}`}
                        className="text-sm font-semibold text-forest-900 hover:underline"
                      >
                        {item.productName}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'settings' && (
          <form onSubmit={handleSaveProfile} className="card-surface max-w-lg space-y-4 p-6">
            <div>
              <label className="text-xs font-semibold text-forest-800">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-forest-800">Email</label>
              <input disabled value={user.email} className="input-field mt-1 bg-cream-100 opacity-75" />
            </div>
            <div>
              <label className="text-xs font-semibold text-forest-800">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="input-field mt-1"
              />
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        )}
      </div>

      <ConfirmModal
        open={deleteAddrId !== null}
        title="Delete saved address?"
        message="This delivery address will be removed from your address book."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteAddrId !== null) {
            await api.delete(`/addresses/${deleteAddrId}`);
            showToast('Address deleted.', 'info');
            loadData();
          }
          setDeleteAddrId(null);
        }}
        onCancel={() => setDeleteAddrId(null)}
      />
    </div>
  );
}
