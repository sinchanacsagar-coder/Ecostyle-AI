import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import type { CartItem, CartSummary, Product } from '../types';

const EMPTY_SUMMARY: CartSummary = {
  itemCount: 0,
  subtotal: 0,
  discountTotal: 0,
  discountedSubtotal: 0,
  deliveryCharge: 0,
  freeDeliveryThreshold: 1499,
  totalAmount: 0
};

interface ShopContextValue {
  cartItems: CartItem[];
  cartSummary: CartSummary;
  cartLoading: boolean;
  wishlistItems: Product[];
  wishlistIds: Set<number>;
  refreshCart: () => Promise<void>;
  refreshWishlist: () => Promise<void>;
  addToCart: (productId: number, opts?: { quantity?: number; selectedSize?: string; selectedColor?: string }) => Promise<boolean>;
  updateCartQty: (itemId: number, quantity: number) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  toggleWishlist: (productId: number) => Promise<boolean>;
}

const ShopContext = createContext<ShopContextValue | undefined>(undefined);

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [cartSummary, setCartSummary] = useState<CartSummary>(EMPTY_SUMMARY);
  const [cartLoading, setCartLoading] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<Product[]>([]);
  const [wishlistIds, setWishlistIds] = useState<Set<number>>(new Set());

  const refreshCart = useCallback(async () => {
    if (!user) {
      setCartItems([]);
      setCartSummary(EMPTY_SUMMARY);
      return;
    }
    setCartLoading(true);
    try {
      const { data } = await api.get('/cart');
      setCartItems(data.items || []);
      setCartSummary(data.summary || EMPTY_SUMMARY);
    } catch {
      // Keep UI resilient
    } finally {
      setCartLoading(false);
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) {
      setWishlistItems([]);
      setWishlistIds(new Set());
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setWishlistItems(data.items || []);
      setWishlistIds(new Set(data.productIds || []));
    } catch {
      // Ignore silently on load
    }
  }, [user]);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [refreshCart, refreshWishlist]);

  const addToCart = async (
    productId: number,
    opts?: { quantity?: number; selectedSize?: string; selectedColor?: string }
  ) => {
    if (!user) {
      showToast('Please log in to add items to your cart.', 'info');
      return false;
    }
    try {
      const { data } = await api.post('/cart/items', {
        productId,
        quantity: opts?.quantity ?? 1,
        selectedSize: opts?.selectedSize ?? 'M',
        selectedColor: opts?.selectedColor ?? 'Standard'
      });
      setCartItems(data.items || []);
      setCartSummary(data.summary || EMPTY_SUMMARY);
      showToast(data.message || 'Added to cart.', 'success');
      return true;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not add item to cart.'), 'error');
      return false;
    }
  };

  const updateCartQty = async (itemId: number, quantity: number) => {
    try {
      const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
      setCartItems(data.items || []);
      setCartSummary(data.summary || EMPTY_SUMMARY);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update quantity.'), 'error');
    }
  };

  const removeCartItem = async (itemId: number) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}`);
      setCartItems(data.items || []);
      setCartSummary(data.summary || EMPTY_SUMMARY);
      showToast('Item removed from cart.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not remove item.'), 'error');
    }
  };

  const toggleWishlist = async (productId: number) => {
    if (!user) {
      showToast('Please log in to save items to your wishlist.', 'info');
      return false;
    }
    const isSaved = wishlistIds.has(productId);
    try {
      if (isSaved) {
        await api.delete(`/wishlist/${productId}`);
        showToast('Removed from wishlist.', 'info');
      } else {
        await api.post(`/wishlist/${productId}`);
        showToast('Saved to wishlist.', 'success');
      }
      await refreshWishlist();
      return !isSaved;
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not update wishlist.'), 'error');
      return isSaved;
    }
  };

  return (
    <ShopContext.Provider
      value={{
        cartItems,
        cartSummary,
        cartLoading,
        wishlistItems,
        wishlistIds,
        refreshCart,
        refreshWishlist,
        addToCart,
        updateCartQty,
        removeCartItem,
        toggleWishlist
      }}
    >
      {children}
    </ShopContext.Provider>
  );
}

export function useShop() {
  const ctx = useContext(ShopContext);
  if (!ctx) throw new Error('useShop must be used within ShopProvider');
  return ctx;
}
