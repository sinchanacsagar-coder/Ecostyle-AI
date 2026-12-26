import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Download,
  Leaf,
  Package,
  Pencil,
  Plus,
  ShoppingCart,
  Tags,
  Trash2,
  Upload,
  Users,
  X
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { api, API_BASE_URL, formatINR, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Category, Product } from '../types';
import { FallbackImage } from '../components/FallbackImage';
import { ConfirmModal } from '../components/ConfirmModal';

const ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Packed',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
];

const ECO_ATTRS = ['organic', 'recycled', 'vegan', 'low-packaging', 'durable'];

interface AnalyticsData {
  summary: {
    totalSales: number;
    totalOrders: number;
    deliveredOrders: number;
    activeOrders: number;
    totalCustomers: number;
    lowStockCount: number;
    sustainableRevenue: number;
    conventionalRevenue: number;
    sustainableSharePercent: number;
    sustainableUnits: number;
    totalUnits: number;
  };
  bestSellers: { id: number; name: string; brand: string; stockQuantity: number; unitsSold: number; revenue: number }[];
  lowStock: { id: number; name: string; sku: string; stockQuantity: number; categoryName: string }[];
  categorySales: { category: string; revenue: number; units: number }[];
  salesTrend: { date: string; sales: number; orders: number }[];
}

interface AdminOrderRow {
  id: number;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  createdAt: string;
  items: { id: number; productName: string; quantity: number; unitPrice: number; selectedSize: string; selectedColor: string }[];
}

const EMPTY_FORM = {
  categoryId: 1,
  name: '',
  description: '',
  brand: '',
  sku: '',
  price: 999,
  discountPercent: 0,
  sizes: 'S, M, L, XL',
  colors: 'Cream, Sage, Black',
  stockQuantity: 20,
  styleTags: 'casual, everyday',
  isFeatured: false,
  isTrending: false,
  tryonCompatible: true,
  tryonCategory: 'tops' as Product['tryonCategory'],
  isActive: true,
  imageUrl: '',
  isSustainablePick: true,
  ecoTier: 'sustainable' as 'conventional' | 'better' | 'sustainable',
  materialComposition: '100% Organic Cotton',
  attributes: ['organic', 'low-packaging'] as string[],
  recycledMaterialPercent: '' as string,
  organicMaterialPercent: '' as string,
  materialsVerified: false,
  packagingInfo: 'Recycled kraft mailer',
  durabilityInfo: 'Reinforced seams for repeat wear',
  certificationName: '',
  certificationVerified: false,
  verificationNotes: 'Demo product metadata — verification pending.'
};

export function AdminDashboardPage() {
  const { user, token } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'analytics' | 'products' | 'orders' | 'categories'>('analytics');
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Product modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [deleteProdId, setDeleteProdId] = useState<number | null>(null);

  // Category form
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [deleteCatId, setDeleteCatId] = useState<number | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [anRes, pRes, oRes, cRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/products'),
        api.get('/admin/orders'),
        api.get('/categories')
      ]);
      setAnalytics(anRes.data);
      setProducts(pRes.data.products || []);
      setOrders(oRes.data.orders || []);
      setCategories(cRes.data.categories || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load admin dashboard.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-terracotta-500" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-forest-900">
          Administrator Access Required
        </h1>
        <p className="mt-2 text-sm text-forest-700/75">
          Sign in with an administrator account to manage inventory, orders, and sales reports.
        </p>
        <Link to="/login" className="btn-primary mt-6">Log In</Link>
      </div>
    );
  }

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, categoryId: categories[0]?.id || 1 });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingId(p.id);
    setForm({
      categoryId: p.categoryId,
      name: p.name,
      description: p.description,
      brand: p.brand,
      sku: p.sku,
      price: p.price,
      discountPercent: p.discountPercent,
      sizes: p.sizes.join(', '),
      colors: p.colors.join(', '),
      stockQuantity: p.stockQuantity,
      styleTags: p.styleTags.join(', '),
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      tryonCompatible: p.tryonCompatible,
      tryonCategory: p.tryonCategory,
      isActive: p.isActive,
      imageUrl: p.primaryImage || '',
      isSustainablePick: p.sustainability.isSustainablePick,
      ecoTier: p.sustainability.ecoTier,
      materialComposition: p.sustainability.materialComposition,
      attributes: p.sustainability.attributes || [],
      recycledMaterialPercent:
        p.sustainability.recycledMaterialPercent !== null
          ? String(p.sustainability.recycledMaterialPercent)
          : '',
      organicMaterialPercent:
        p.sustainability.organicMaterialPercent !== null
          ? String(p.sustainability.organicMaterialPercent)
          : '',
      materialsVerified: p.sustainability.materialsVerified,
      packagingInfo: p.sustainability.packagingInfo,
      durabilityInfo: p.sustainability.durabilityInfo,
      certificationName: p.sustainability.certificationName || '',
      certificationVerified: p.sustainability.certificationVerified,
      verificationNotes: p.sustainability.verificationNotes || ''
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    const fd = new FormData();
    fd.append('image', file);
    try {
      const { data } = await api.post('/admin/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      showToast('Product image uploaded!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Image upload failed.'), 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProduct(true);
    const payload = {
      categoryId: Number(form.categoryId),
      name: form.name,
      description: form.description,
      brand: form.brand,
      sku: form.sku,
      price: Number(form.price),
      discountPercent: Number(form.discountPercent),
      sizes: form.sizes.split(',').map((s) => s.trim()).filter(Boolean),
      colors: form.colors.split(',').map((c) => c.trim()).filter(Boolean),
      stockQuantity: Number(form.stockQuantity),
      styleTags: form.styleTags.split(',').map((t) => t.trim()).filter(Boolean),
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
      tryonCompatible: form.tryonCompatible,
      tryonCategory: form.tryonCategory,
      isActive: form.isActive,
      imageUrl: form.imageUrl,
      sustainability: {
        isSustainablePick: form.isSustainablePick,
        ecoTier: form.ecoTier,
        materialComposition: form.materialComposition,
        attributes: form.attributes,
        recycledMaterialPercent:
          form.recycledMaterialPercent !== '' ? Number(form.recycledMaterialPercent) : null,
        organicMaterialPercent:
          form.organicMaterialPercent !== '' ? Number(form.organicMaterialPercent) : null,
        materialsVerified: form.materialsVerified,
        packagingInfo: form.packagingInfo,
        durabilityInfo: form.durabilityInfo,
        certificationName: form.certificationName || null,
        certificationVerified: form.certificationVerified,
        verificationNotes: form.verificationNotes || null
      }
    };

    try {
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        showToast('Product updated.', 'success');
      } else {
        await api.post('/admin/products', payload);
        showToast('Product created.', 'success');
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save product.'), 'error');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleOrderStatus = async (orderId: number, status: string) => {
    try {
      const { data } = await api.patch(`/admin/orders/${orderId}/status`, { status });
      showToast(data.message || 'Status updated.', 'success');
      await loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleExportCsv = async (type: 'orders' | 'products') => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/analytics/export?type=${type}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ecostyle-${type}-report.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported ${type} CSV report.`, 'success');
    } catch {
      showToast('Could not export CSV.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', { name: newCatName, description: newCatDesc || null });
      showToast('Category added.', 'success');
      setNewCatName('');
      setNewCatDesc('');
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const sustPieData = analytics
    ? [
        { name: 'Sustainable Picks', value: analytics.summary.sustainableRevenue, color: '#234236' },
        { name: 'Conventional', value: analytics.summary.conventionalRevenue, color: '#C8DACD' }
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-cream-300 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-500">
            Store Operations
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-forest-900 sm:text-4xl">
            Admin Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExportCsv('orders')}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export Orders CSV
          </button>
          <button
            type="button"
            onClick={() => handleExportCsv('products')}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export Inventory CSV
          </button>
          <button type="button" onClick={openCreateModal} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> Add Product
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[
          { key: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
          { key: 'products', label: `Products (${products.length})`, icon: Package },
          { key: 'orders', label: `Orders (${orders.length})`, icon: ShoppingCart },
          { key: 'categories', label: `Categories (${categories.length})`, icon: Tags }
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

      {loading && !analytics ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-cream-200" />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          {/* ANALYTICS TAB */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Total Sales', value: formatINR(analytics.summary.totalSales), icon: BarChart3, hint: `${analytics.summary.activeOrders} active orders` },
                  { label: 'Total Orders', value: String(analytics.summary.totalOrders), icon: ShoppingCart, hint: `${analytics.summary.deliveredOrders} delivered` },
                  { label: 'Total Customers', value: String(analytics.summary.totalCustomers), icon: Users, hint: 'Registered shoppers' },
                  { label: 'Sustainable Sales Share', value: `${analytics.summary.sustainableSharePercent}%`, icon: Leaf, hint: formatINR(analytics.summary.sustainableRevenue) }
                ].map(({ label, value, icon: Icon, hint }) => (
                  <div key={label} className="card-surface p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-forest-700/75">
                        {label}
                      </span>
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-sage-100 text-forest-700">
                        <Icon className="h-4 w-4" />
                      </span>
                    </div>
                    <p className="mt-3 font-display text-3xl font-semibold text-forest-900">{value}</p>
                    <p className="mt-1 text-xs text-forest-700/70">{hint}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-12">
                {/* Category Sales Bar Chart */}
                <div className="card-surface p-6 lg:col-span-7">
                  <h2 className="font-display text-xl font-semibold text-forest-900">
                    Revenue by Category
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.categorySales}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E0D2" />
                        <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#234236' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#234236' }} />
                        <Tooltip formatter={(val: number) => formatINR(val)} />
                        <Bar dataKey="revenue" fill="#234236" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Sustainable vs Conventional Pie Chart */}
                <div className="card-surface p-6 lg:col-span-5">
                  <h2 className="font-display text-xl font-semibold text-forest-900">
                    Sustainable vs Conventional
                  </h2>
                  <div className="mt-4 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={sustPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={90}
                          paddingAngle={3}
                        >
                          {sustPieData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(val: number) => formatINR(val)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex justify-center gap-5 text-xs">
                    {sustPieData.map((d) => (
                      <span key={d.name} className="inline-flex items-center gap-1.5">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: d.color }} />
                        {d.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Best Sellers */}
                <div className="card-surface p-6">
                  <h2 className="font-display text-xl font-semibold text-forest-900">Best Sellers</h2>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-cream-300 text-forest-700">
                        <tr>
                          <th className="py-2">Product</th>
                          <th className="py-2 text-right">Units</th>
                          <th className="py-2 text-right">Revenue</th>
                          <th className="py-2 text-right">Stock</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {analytics.bestSellers.map((b) => (
                          <tr key={b.id}>
                            <td className="py-2.5 font-semibold text-forest-900">{b.name}</td>
                            <td className="py-2.5 text-right">{b.unitsSold}</td>
                            <td className="py-2.5 text-right">{formatINR(b.revenue)}</td>
                            <td className="py-2.5 text-right">{b.stockQuantity}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Low Stock Alerts */}
                <div className="card-surface p-6">
                  <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-forest-900">
                    <AlertTriangle className="h-5 w-5 text-terracotta-500" /> Low-Stock Alerts (≤ 10)
                  </h2>
                  {analytics.lowStock.length === 0 ? (
                    <p className="mt-4 text-sm text-forest-700/75">All active products are well stocked.</p>
                  ) : (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-cream-300 text-forest-700">
                          <tr>
                            <th className="py-2">Product</th>
                            <th className="py-2">SKU</th>
                            <th className="py-2 text-right">Left</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-cream-200">
                          {analytics.lowStock.map((l) => (
                            <tr key={l.id}>
                              <td className="py-2.5 font-semibold text-forest-900">{l.name}</td>
                              <td className="py-2.5 text-forest-700/75">{l.sku}</td>
                              <td className="py-2.5 text-right font-bold text-terracotta-600">
                                {l.stockQuantity}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PRODUCTS TAB */}
          {tab === 'products' && (
            <div className="card-surface overflow-x-auto p-4">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-cream-300 text-forest-700">
                  <tr>
                    <th className="p-3">Product</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Eco Tier</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-cream-50">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <FallbackImage
                            src={p.primaryImage}
                            alt={p.name}
                            className="h-12 w-10 rounded-lg object-cover"
                          />
                          <div>
                            <p className="font-semibold text-forest-900">{p.name}</p>
                            <p className="text-[11px] text-forest-700/65">{p.brand} · {p.sku}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">{p.categoryName}</td>
                      <td className="p-3 font-semibold">{formatINR(p.effectivePrice)}</td>
                      <td className="p-3">
                        <span className={p.stockQuantity <= 10 ? 'font-bold text-terracotta-600' : ''}>
                          {p.stockQuantity}
                        </span>
                      </td>
                      <td className="p-3 capitalize">{p.sustainability.ecoTier}</td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p.isActive ? 'bg-sage-100 text-forest-800' : 'bg-cream-200 text-forest-700'}`}>
                          {p.isActive ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(p)}
                            className="rounded-lg border border-cream-300 p-1.5 text-forest-800 hover:bg-sage-100"
                            aria-label={`Edit ${p.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteProdId(p.id)}
                            className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ORDERS TAB */}
          {tab === 'orders' && (
            <div className="space-y-4">
              {orders.map((ord) => (
                <article key={ord.id} className="card-surface p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold text-forest-900">{ord.orderNumber}</p>
                      <p className="text-xs text-forest-700/80">
                        {ord.customerName} ({ord.customerEmail}) · {ord.customerPhone}
                      </p>
                      <p className="mt-0.5 text-xs text-forest-700/65">{ord.shippingAddress}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full bg-cream-200 px-3 py-1 text-xs font-semibold text-forest-800">
                        {ord.paymentStatus} · {ord.paymentMethod}
                      </span>
                      <span className="text-sm font-bold text-forest-900">
                        {formatINR(ord.totalAmount)}
                      </span>
                      <select
                        value={ord.status}
                        onChange={(e) => handleOrderStatus(ord.id, e.target.value)}
                        aria-label={`Update status for ${ord.orderNumber}`}
                        className="input-field w-auto rounded-full py-1.5 text-xs font-semibold"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 border-t border-cream-200 pt-3 text-xs text-forest-800">
                    {ord.items.map((item) => (
                      <span key={item.id} className="rounded-full bg-cream-100 px-2.5 py-1">
                        {item.productName} × {item.quantity} ({item.selectedSize})
                      </span>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* CATEGORIES TAB */}
          {tab === 'categories' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form onSubmit={handleAddCategory} className="card-surface space-y-3 p-6 lg:col-span-4">
                <h2 className="font-display text-xl font-semibold text-forest-900">Add Category</h2>
                <input
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Category name"
                  className="input-field"
                />
                <textarea
                  rows={3}
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Short description"
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full py-2.5 text-xs">
                  Create Category
                </button>
              </form>

              <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
                {categories.map((cat) => (
                  <div key={cat.id} className="card-surface flex items-start justify-between gap-3 p-5">
                    <div>
                      <h3 className="font-display text-xl font-semibold text-forest-900">{cat.name}</h3>
                      <p className="mt-1 text-xs text-forest-700/75">{cat.description}</p>
                      <p className="mt-2 text-xs font-semibold text-sage-500">
                        {cat.productCount} products
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeleteCatId(cat.id)}
                      className="text-red-600 hover:text-red-800"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest-900/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProduct}
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-float sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-cream-200 pb-4">
              <h2 className="font-display text-2xl font-semibold text-forest-900">
                {editingId ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-full p-2 hover:bg-cream-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <input required placeholder="Product name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-field" />
              <input required placeholder="Brand" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} className="input-field" />
              <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: Number(e.target.value) })} className="input-field">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input required placeholder="SKU (unique)" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input-field" />
              <input required type="number" min={0} step="0.01" placeholder="Price ₹" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="input-field" />
              <input type="number" min={0} max={90} placeholder="Discount %" value={form.discountPercent} onChange={(e) => setForm({ ...form, discountPercent: Number(e.target.value) })} className="input-field" />
              <input required type="number" min={0} placeholder="Stock qty" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })} className="input-field" />
              <select value={form.tryonCategory} onChange={(e) => setForm({ ...form, tryonCategory: e.target.value as Product['tryonCategory'] })} className="input-field">
                <option value="tops">Try-On: Tops</option>
                <option value="bottoms">Try-On: Bottoms</option>
                <option value="one-pieces">Try-On: One-Pieces</option>
                <option value="outerwear">Try-On: Outerwear</option>
                <option value="footwear">Try-On: Footwear</option>
                <option value="none">Not Try-On Garment</option>
              </select>
              <input required placeholder="Sizes (comma-separated)" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="input-field" />
              <input required placeholder="Colors (comma-separated)" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="input-field" />
              <textarea required rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-field sm:col-span-2" />

              {/* Image URL + Upload */}
              <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
                <input
                  required
                  placeholder="Product image URL or upload file"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="input-field flex-1"
                />
                <label className="btn-secondary cursor-pointer py-2 text-xs">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingImg ? 'Uploading...' : 'Upload JPG/PNG'}
                  <input type="file" accept="image/jpeg,image/png" onChange={handleImageUpload} className="sr-only" />
                </label>
              </div>

              <div className="sm:col-span-2 flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isTrending} onChange={(e) => setForm({ ...form, isTrending: e.target.checked })} /> Trending</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.tryonCompatible} onChange={(e) => setForm({ ...form, tryonCompatible: e.target.checked })} /> Try-On Compatible</label>
                <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active</label>
              </div>

              {/* Sustainability Metadata */}
              <div className="sm:col-span-2 rounded-2xl border border-sage-200 bg-sage-50 p-4 space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-forest-800">
                  Sustainability Information
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input required placeholder="Material composition" value={form.materialComposition} onChange={(e) => setForm({ ...form, materialComposition: e.target.value })} className="input-field" />
                  <select value={form.ecoTier} onChange={(e) => setForm({ ...form, ecoTier: e.target.value as 'conventional' | 'better' | 'sustainable' })} className="input-field">
                    <option value="conventional">Conventional</option>
                    <option value="better">Better</option>
                    <option value="sustainable">Sustainable</option>
                  </select>
                  <input required placeholder="Packaging info" value={form.packagingInfo} onChange={(e) => setForm({ ...form, packagingInfo: e.target.value })} className="input-field" />
                  <input required placeholder="Durability info" value={form.durabilityInfo} onChange={(e) => setForm({ ...form, durabilityInfo: e.target.value })} className="input-field" />
                  <input type="number" min={0} max={100} placeholder="Recycled % (optional)" value={form.recycledMaterialPercent} onChange={(e) => setForm({ ...form, recycledMaterialPercent: e.target.value })} className="input-field" />
                  <input type="number" min={0} max={100} placeholder="Organic % (optional)" value={form.organicMaterialPercent} onChange={(e) => setForm({ ...form, organicMaterialPercent: e.target.value })} className="input-field" />
                </div>
                <div className="flex flex-wrap gap-2">
                  {ECO_ATTRS.map((attr) => {
                    const active = form.attributes.includes(attr);
                    return (
                      <button
                        key={attr}
                        type="button"
                        onClick={() =>
                          setForm({
                            ...form,
                            attributes: active
                              ? form.attributes.filter((a) => a !== attr)
                              : [...form.attributes, attr]
                          })
                        }
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize ${active ? 'border-forest-700 bg-forest-700 text-white' : 'border-cream-300 bg-white'}`}
                      >
                        {attr}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.isSustainablePick} onChange={(e) => setForm({ ...form, isSustainablePick: e.target.checked })} /> Sustainable Pick</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.materialsVerified} onChange={(e) => setForm({ ...form, materialsVerified: e.target.checked })} /> Materials Verified</label>
                  <label className="flex items-center gap-1.5"><input type="checkbox" checked={form.certificationVerified} onChange={(e) => setForm({ ...form, certificationVerified: e.target.checked })} /> Certification Verified</label>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary py-2">
                Cancel
              </button>
              <button type="submit" disabled={savingProduct} className="btn-primary py-2">
                {savingProduct ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={deleteProdId !== null}
        title="Delete this product?"
        message="Products with historical orders are archived to preserve order records; otherwise they are permanently deleted."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteProdId !== null) {
            try {
              const { data } = await api.delete(`/admin/products/${deleteProdId}`);
              showToast(data.message || 'Product removed.', 'info');
              loadAll();
            } catch (err) {
              showToast(getApiErrorMessage(err), 'error');
            }
          }
          setDeleteProdId(null);
        }}
        onCancel={() => setDeleteProdId(null)}
      />

      <ConfirmModal
        open={deleteCatId !== null}
        title="Delete category?"
        message="Categories can only be deleted when they contain no products."
        confirmLabel="Delete"
        onConfirm={async () => {
          if (deleteCatId !== null) {
            try {
              await api.delete(`/admin/categories/${deleteCatId}`);
              showToast('Category deleted.', 'info');
              loadAll();
            } catch (err) {
              showToast(getApiErrorMessage(err), 'error');
            }
          }
          setDeleteCatId(null);
        }}
        onCancel={() => setDeleteCatId(null)}
      />
    </div>
  );
}
