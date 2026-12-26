export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: 'customer' | 'admin';
  avatarUrl: string | null;
  createdAt?: string;
}

export interface Address {
  id: number;
  userId: number;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
}

export interface ProductImage {
  id: number;
  imageUrl: string;
  altText: string | null;
  colorVariant: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductSustainability {
  isSustainablePick: boolean;
  ecoTier: 'conventional' | 'better' | 'sustainable';
  materialComposition: string;
  attributes: string[];
  recycledMaterialPercent: number | null;
  organicMaterialPercent: number | null;
  materialsVerified: boolean;
  packagingInfo: string;
  durabilityInfo: string;
  certificationName: string | null;
  certificationVerified: boolean;
  brandSustainabilityInfo: string | null;
  verificationNotes: string;
}

export interface Product {
  id: number;
  categoryId: number;
  categoryName: string | null;
  categorySlug: string | null;
  name: string;
  slug: string;
  description: string;
  brand: string;
  sku: string;
  price: number;
  discountPercent: number;
  effectivePrice: number;
  sizes: string[];
  colors: string[];
  stockQuantity: number;
  ratingAvg: number;
  reviewCount: number;
  popularityScore: number;
  styleTags: string[];
  isFeatured: boolean;
  isTrending: boolean;
  tryonCompatible: boolean;
  tryonCategory: 'tops' | 'bottoms' | 'one-pieces' | 'outerwear' | 'footwear' | 'none';
  isActive: boolean;
  primaryImage: string | null;
  images: ProductImage[];
  sustainability: ProductSustainability;
  createdAt?: string;
}

export interface GreenerAlternative {
  product: Product;
  score: number;
  comparison: {
    priceDifference: number;
    priceDifferenceLabel: string;
    materialDifference: string;
    packagingDifference: string;
    durabilityDifference: string;
    ratingDifference: number;
    recommendationReasons: string[];
    sustainabilityBenefits: string[];
    verificationStatus: string;
  };
}

export interface Review {
  id: number;
  rating: number;
  title: string;
  comment: string;
  userName: string;
  productName?: string;
  productSlug?: string;
  createdAt: string;
}

export interface CartItem {
  id: number;
  productId: number;
  name: string;
  slug: string;
  brand: string;
  imageUrl: string | null;
  price: number;
  discountPercent: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  selectedSize: string;
  selectedColor: string;
  stockQuantity: number;
  inStock: boolean;
  isSustainablePick: boolean;
  ecoTier: string;
}

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  discountTotal: number;
  discountedSubtotal: number;
  deliveryCharge: number;
  freeDeliveryThreshold: number;
  totalAmount: number;
}

export interface OrderItem {
  id: number;
  productId: number;
  productName: string;
  productImage: string | null;
  brand: string;
  isSustainable: boolean;
  unitPrice: number;
  quantity: number;
  selectedSize: string;
  selectedColor: string;
  lineTotal: number;
}

export interface OrderStatusEvent {
  status: string;
  note: string;
  timestamp: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId?: number;
  shippingName: string;
  shippingPhone: string;
  shippingAddress: string;
  subtotal: number;
  discountTotal: number;
  deliveryCharge: number;
  totalAmount: number;
  status:
    | 'Order Placed'
    | 'Confirmed'
    | 'Packed'
    | 'Shipped'
    | 'Out for Delivery'
    | 'Delivered'
    | 'Cancelled';
  paymentStatus: 'Pending' | 'Simulated Paid' | 'Failed' | 'Refunded';
  paymentMethod: string;
  notes: string | null;
  statusHistory: OrderStatusEvent[];
  createdAt: string;
  updatedAt?: string;
  items: OrderItem[];
  payment?: {
    transactionRef: string;
    provider: string;
    method: string;
    amount: number;
    status: string;
    isSimulated: boolean;
    failureReason: string | null;
  } | null;
}

export interface TryonStatus {
  configured: boolean;
  provider: string;
  availableProviders: string[];
  supportedFormats: string[];
  maxFileSizeMb: number;
  message: string;
  setupGuide: string[];
}

export interface TryonHistoryItem {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  productImage: string | null;
  providerName: string;
  resultImageUrl: string;
  createdAt: string;
}

export interface AssistantStatus {
  mode: 'gemini_llm' | 'demo_rule_based';
  model: string;
  label: string;
}
