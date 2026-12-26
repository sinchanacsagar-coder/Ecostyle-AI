import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Loader2,
  Lock,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload
} from 'lucide-react';
import { api, formatINR, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useShop } from '../context/ShopContext';
import { useToast } from '../context/ToastContext';
import type { Product, TryonHistoryItem, TryonStatus } from '../types';
import { FallbackImage } from '../components/FallbackImage';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export function VirtualTryOnPage() {
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('product');
  const { user } = useAuth();
  const { addToCart } = useShop();
  const { showToast } = useToast();

  const [status, setStatus] = useState<TryonStatus | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [resultProvider, setResultProvider] = useState<string>('none');
  const [apiError, setApiError] = useState<string | null>(null);
  const [compareSplit, setCompareSplit] = useState(50);

  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<TryonHistoryItem[]>([]);

  useEffect(() => {
    api.get('/tryon/status').then((res) => setStatus(res.data)).catch(() => setStatus(null));
    api
      .get('/products?tryonOnly=true&limit=30')
      .then((res) => {
        const list: Product[] = res.data.products || [];
        setProducts(list);
        if (initialSlug) {
          const found = list.find((p) => p.slug === initialSlug);
          setSelectedProduct(found || list[0] || null);
        } else {
          setSelectedProduct(list[0] || null);
        }
      })
      .catch(() => {});
  }, [initialSlug]);

  const loadHistory = () => {
    if (!user) return;
    api
      .get('/tryon/history')
      .then((res) => setHistory(res.data.history || []))
      .catch(() => {});
  };

  useEffect(() => {
    loadHistory();
  }, [user]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setApiError(null);
    setResultImage(null);
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      showToast('Please select a JPG, JPEG, or PNG photo.', 'error');
      return;
    }
    const maxBytes = (status?.maxFileSizeMb || 5) * 1024 * 1024;
    if (file.size > maxBytes) {
      showToast(`Photo must be smaller than ${status?.maxFileSizeMb || 5} MB.`, 'error');
      return;
    }

    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleGenerate = async () => {
    if (!selectedProduct) {
      showToast('Select a clothing item first.', 'error');
      return;
    }
    if (!photoFile) {
      showToast('Upload your photograph (JPG/PNG) first.', 'error');
      return;
    }
    if (!consent) {
      showToast('Please confirm photo processing consent before continuing.', 'error');
      return;
    }

    setGenerating(true);
    setApiError(null);
    setResultImage(null);

    const formData = new FormData();
    formData.append('photo', photoFile);
    formData.append('productId', String(selectedProduct.id));
    formData.append('consent', 'true');

    try {
      const { data } = await api.post('/tryon/generate', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 90000
      });
      setResultImage(data.resultImageUrl);
      setResultProvider(data.provider);
      setCompareSplit(50);
      showToast('Virtual try-on generated!', 'success');
    } catch (err) {
      setApiError(getApiErrorMessage(err, 'Virtual try-on request failed.'));
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveResult = async () => {
    if (!user) {
      showToast('Please log in to save try-on results to your profile.', 'info');
      return;
    }
    if (!selectedProduct || !resultImage) return;
    setSaving(true);
    try {
      await api.post('/tryon/save', {
        productId: selectedProduct.id,
        providerName: resultProvider,
        resultImageUrl: resultImage,
        consentGiven: true
      });
      showToast('Result saved to your profile!', 'success');
      loadHistory();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not save result.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteHistory = async (id: number) => {
    try {
      await api.delete(`/tryon/history/${id}`);
      showToast('Saved look removed.', 'info');
      loadHistory();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not delete item.'), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-3xl">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-forest-800">
          <Sparkles className="h-3.5 w-3.5" />
          AI Virtual Try-On Studio
        </span>
        <h1 className="mt-3 font-display text-3xl font-semibold text-forest-900 sm:text-4xl">
          Try Before You Buy
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-forest-700/80">
          Select a garment, upload your photo with explicit consent, and send both to a real
          image-based virtual try-on AI model. Your photo is processed in memory and never stored
          unless you choose to save the generated result.
        </p>
      </div>

      {/* Honest Provider Status Banner */}
      {status && !status.configured && (
        <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div className="space-y-2 text-sm">
              <p className="font-semibold">
                Real AI Try-On Provider Not Configured Yet
              </p>
              <p className="text-amber-900/90">
                {status.message} Once configured, this studio calls the live provider API and
                displays the generated comparison below.
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-xs text-amber-900/85">
                {status.setupGuide.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}

      {status && status.configured && (
        <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-sage-200 bg-sage-50 px-4 py-3 text-sm text-forest-900">
          <CheckCircle2 className="h-5 w-5 text-forest-700" />
          <span>{status.message}</span>
        </div>
      )}

      {/* Main 3-Panel Workflow */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Step 1: Select Clothing */}
        <section className="card-surface p-5 lg:col-span-4">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-forest-900">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-700 text-xs text-white">
              1
            </span>
            Select Clothing Product
          </h2>

          <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
            {products.map((product) => {
              const active = selectedProduct?.id === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => {
                    setSelectedProduct(product);
                    setResultImage(null);
                  }}
                  className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                    active
                      ? 'border-forest-700 bg-sage-50 ring-1 ring-forest-700'
                      : 'border-cream-300 bg-white hover:border-sage-400'
                  }`}
                >
                  <FallbackImage
                    src={product.primaryImage}
                    alt={product.name}
                    className="h-16 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-forest-900">{product.name}</p>
                    <p className="text-[11px] capitalize text-forest-700/70">
                      {product.brand} · {product.tryonCategory}
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-forest-900">
                      {formatINR(product.effectivePrice)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Step 2–4: Upload, Validate, Consent & Trigger */}
        <section className="card-surface flex flex-col p-5 lg:col-span-4">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-forest-900">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-700 text-xs text-white">
              2
            </span>
            Upload Photo &amp; Consent
          </h2>

          <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sage-300 bg-cream-50 p-5 text-center transition hover:border-forest-700 hover:bg-sage-50/60">
            {photoPreview ? (
              <img
                src={photoPreview}
                alt="Uploaded preview"
                className="max-h-60 w-auto rounded-xl object-contain"
              />
            ) : (
              <>
                <Upload className="h-9 w-9 text-sage-500" />
                <p className="mt-3 text-sm font-semibold text-forest-900">
                  Click to upload your photo
                </p>
                <p className="mt-1 text-xs text-forest-700/70">
                  Supports JPG, JPEG, PNG (max {status?.maxFileSizeMb || 5} MB)
                </p>
              </>
            )}
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {photoFile && (
            <div className="mt-2 flex items-center justify-between text-xs text-forest-700">
              <span className="truncate">{photoFile.name}</span>
              <button
                type="button"
                onClick={() => {
                  setPhotoFile(null);
                  setPhotoPreview(null);
                  setResultImage(null);
                }}
                className="font-semibold text-red-700 hover:underline"
              >
                Remove
              </button>
            </div>
          )}

          {/* Privacy Consent Gate */}
          <label className="mt-4 flex items-start gap-2.5 rounded-xl border border-cream-300 bg-cream-50 p-3 text-xs leading-relaxed text-forest-800">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-sage-400 text-forest-700 focus:ring-forest-700"
            />
            <span>
              <strong className="inline-flex items-center gap-1 text-forest-900">
                <Lock className="h-3 w-3" /> Privacy consent:
              </strong>{' '}
              I consent to processing this photo ephemerally via the configured AI try-on API. It
              will not be permanently stored unless I explicitly save the result.
            </span>
          </label>

          <button
            type="button"
            disabled={generating || !selectedProduct || !photoFile || !consent}
            onClick={handleGenerate}
            className="btn-primary mt-5 w-full"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Generating Try-On...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" /> Try It On
              </>
            )}
          </button>

          {apiError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-relaxed text-red-800">
              {apiError}
            </div>
          )}
        </section>

        {/* Step 5–8: Result & Comparison Slider */}
        <section className="card-surface flex flex-col p-5 lg:col-span-4">
          <h2 className="flex items-center gap-2 font-sans text-sm font-semibold text-forest-900">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest-700 text-xs text-white">
              3
            </span>
            Result &amp; Comparison
          </h2>

          <div className="mt-4 flex flex-1 flex-col items-center justify-center">
            {generating ? (
              <div className="flex h-72 w-full flex-col items-center justify-center rounded-2xl bg-sage-50 p-6 text-center">
                <Loader2 className="h-10 w-10 animate-spin text-forest-700" />
                <p className="mt-4 text-sm font-semibold text-forest-900">
                  Rendering garment on your photo...
                </p>
                <p className="mt-1 text-xs text-forest-700/70">
                  Real diffusion-based try-on typically takes 10–30 seconds.
                </p>
              </div>
            ) : resultImage && photoPreview ? (
              <div className="w-full space-y-4">
                {/* Interactive Before/After Comparison Slider */}
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-cream-300 bg-cream-200">
                  <img
                    src={resultImage}
                    alt="Generated virtual try-on result"
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                  >
                    <img
                      src={photoPreview}
                      alt="Original uploaded photo"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
                    style={{ left: `${compareSplit}%` }}
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-forest-900/75 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    Original
                  </span>
                  <span className="absolute right-3 top-3 rounded-full bg-forest-700/90 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                    Try-On
                  </span>
                </div>

                <div>
                  <label className="text-[11px] font-medium text-forest-700">
                    Drag to compare Original vs Generated Result ({compareSplit}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={compareSplit}
                    onChange={(e) => setCompareSplit(Number(e.target.value))}
                    className="mt-1 w-full accent-forest-700"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSaveResult}
                    disabled={saving}
                    className="btn-secondary py-2 text-xs"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save Result'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultImage(null)}
                    className="btn-secondary py-2 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Try Another
                  </button>
                </div>

                {selectedProduct && (
                  <button
                    type="button"
                    onClick={() =>
                      addToCart(selectedProduct.id, {
                        quantity: 1,
                        selectedSize: selectedProduct.sizes[0] || 'M',
                        selectedColor: selectedProduct.colors[0] || 'Standard'
                      })
                    }
                    className="btn-primary w-full py-2.5 text-xs"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Add {selectedProduct.name} to Cart
                  </button>
                )}
              </div>
            ) : (
              <div className="flex h-72 w-full flex-col items-center justify-center rounded-2xl border border-dashed border-cream-300 bg-cream-50 p-6 text-center">
                <Sparkles className="h-9 w-9 text-sage-400" />
                <p className="mt-3 text-sm font-semibold text-forest-900">
                  Your try-on result will appear here
                </p>
                <p className="mt-1 text-xs text-forest-700/70">
                  {selectedProduct
                    ? `Selected: ${selectedProduct.name}`
                    : 'Choose a clothing product to begin.'}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Saved Results Gallery */}
      {user && history.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-forest-900">
            Your Saved Try-On Looks
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {history.map((item) => (
              <div key={item.id} className="card-surface overflow-hidden">
                <img
                  src={item.resultImageUrl}
                  alt={`Saved look for ${item.productName}`}
                  className="aspect-[4/5] w-full object-cover"
                />
                <div className="flex items-center justify-between gap-2 p-3">
                  <Link
                    to={`/products/${item.productSlug}`}
                    className="truncate text-xs font-semibold text-forest-900 hover:underline"
                  >
                    {item.productName}
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDeleteHistory(item.id)}
                    aria-label="Delete saved look"
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
