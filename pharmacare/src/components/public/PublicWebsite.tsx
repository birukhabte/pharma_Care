'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { X, Plus, Minus, Trash2, ShoppingCart } from 'lucide-react';
import { api } from '@/lib/api';
import PharmacyNavbar from './PharmacyNavbar';
import PharmacyHero from './PharmacyHero';
import ShopByCategory from './ShopByCategory';
import TodaysBestDeals from './TodaysBestDeals';
import PromotionalBanners from './PromotionalBanners';
import RecentProducts from './RecentProducts';
import PharmacyFooter from './PharmacyFooter';

export interface PublicCategory {
  id: string;
  name: string;
  description?: string;
  image: string;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
  quantity?: string;
  inStock: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
}

export default function PublicWebsite() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<PublicCategory[] | undefined>(undefined);
  const [deals, setDeals] = useState<Product[] | undefined>(undefined);
  const [recentProducts, setRecentProducts] = useState<Product[] | undefined>(undefined);

  useEffect(() => {
    let active = true;
    api.getPublicContent()
      .then((res) => {
        if (!active) return;
        const mapCategory = (item: any): PublicCategory => ({
          id: item._id || item.id,
          name: item.name,
          description: item.description || '',
          image: item.image,
        });
        const mapProduct = (item: any): Product => ({
          id: item._id || item.id,
          name: item.name,
          description: item.description || '',
          price: Number(item.price) || 0,
          originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
          discount: item.discount || undefined,
          image: item.image,
          quantity: item.quantity || undefined,
          inStock: item.isActive !== false,
        });
        if (Array.isArray(res?.categories)) setCategories(res.categories.map(mapCategory));
        if (Array.isArray(res?.deals)) setDeals(res.deals.map(mapProduct));
        if (Array.isArray(res?.recent)) setRecentProducts(res.recent.map(mapProduct));
      })
      .catch(() => {
        // Keep component defaults if backend is unavailable
      });
    return () => { active = false; };
  }, []);

  const handleAddToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    toast.success(`${product.name} added to cart`);
  };

  const handleToggleWishlist = (productId: string, productName: string) => {
    setWishlist((prev) => {
      const updated = new Set(prev);
      if (updated.has(productId)) {
        updated.delete(productId);
        toast.info(`${productName} removed from wishlist`);
      } else {
        updated.add(productId);
        toast.success(`${productName} added to wishlist`);
      }
      return updated;
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );

  return (
    <div className="min-h-screen bg-white">
      <PharmacyNavbar
        cartCount={totalCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main>
        <PharmacyHero />
        <ShopByCategory categories={categories} />
        <TodaysBestDeals
          deals={deals}
          onToggleWishlist={handleToggleWishlist}
          wishlist={wishlist}
        />
        <PromotionalBanners />
        <RecentProducts
          products={recentProducts}
          onToggleWishlist={handleToggleWishlist}
          wishlist={wishlist}
        />
      </main>

      <PharmacyFooter />

      {/* Shopping Cart Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
          <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingCart size={20} className="text-[#1C4353]" />
                <h3 className="text-lg font-bold">Cart ({totalCount})</h3>
              </div>
              <button
                onClick={() => setCartOpen(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  Your cart is empty
                </div>
              ) : (
                cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-4 p-4 bg-gray-50 rounded-lg"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-16 h-16 object-cover rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm truncate">
                        {product.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        ${product.price.toFixed(2)} × {quantity}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <button
                          onClick={() => updateCartQty(product.id, -1)}
                          className="w-6 h-6 rounded bg-white border flex items-center justify-center"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="text-sm font-bold">{quantity}</span>
                        <button
                          onClick={() => updateCartQty(product.id, 1)}
                          className="w-6 h-6 rounded bg-white border flex items-center justify-center"
                        >
                          <Plus size={12} />
                        </button>
                        <button
                          onClick={() => updateCartQty(product.id, -quantity)}
                          className="ml-auto text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t space-y-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span>${totalAmount.toFixed(2)}</span>
                </div>
                <button
                  onClick={() => {
                    toast.success('Order placed successfully!');
                    setCart([]);
                    setCartOpen(false);
                  }}
                  className="w-full py-3 bg-[#1C4353] hover:bg-[#153542] text-white rounded-full font-semibold"
                >
                  Checkout
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
