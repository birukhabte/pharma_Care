'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import type { Product } from './PublicWebsite';

interface RecentProductsProps {
  products?: Product[];
  onToggleWishlist: (productId: string, productName: string) => void;
  wishlist: Set<string>;
}

const defaultProducts: Product[] = [
  {
    id: 'recent-1',
    name: 'Alcohol Fyncol Bottle Infusion 100 mg',
    description: 'Medical-grade antiseptic solution suitable for clinic and home care.',
    price: 149.0,
    originalPrice: 165.0,
    discount: 'Save 10%',
    image: '/assets/images/prod-bottle.jpg',
    quantity: '100 mg',
    inStock: true,
  },
  {
    id: 'recent-2',
    name: 'Omega-3 Daily Capsules',
    description: 'High-purity fish oil capsules supporting heart and joint health.',
    price: 1150.0,
    originalPrice: 1289.0,
    image: '/assets/images/capsules-blue.jpg',
    quantity: '100 mg',
    inStock: true,
  },
  {
    id: 'recent-3',
    name: 'Omega-2 Free Oil 100 ml',
    description: 'Cold-pressed essential fatty acid supplement for daily vitality.',
    price: 1098.0,
    image: '/assets/images/prod-supplement.jpg',
    quantity: '100 ml',
    inStock: true,
  },
  {
    id: 'recent-4',
    name: 'Vitamin D3 Chewable Tablets',
    description: 'Supports strong bones, teeth, and immune system function.',
    price: 1020.0,
    originalPrice: 1200.0,
    image: '/assets/images/prod-tablets.jpg',
    quantity: '100 mg',
    inStock: true,
  },
];

export default function RecentProducts({
  products,
  onToggleWishlist,
  wishlist,
}: RecentProductsProps) {
  const list = products !== undefined ? products : defaultProducts;

  return (
    <section id="recent" className="py-16 px-4 sm:px-8 bg-white">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-3xl font-bold text-gray-900">Recent products</h2>
          <Link
            href="#recent"
            className="text-sm font-semibold text-gray-900 hover:text-[#1C4353] flex items-center gap-1"
          >
            View all products
            <span>→</span>
          </Link>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {list.map((product) => (
            <div
              key={product.id}
              className="bg-white border border-gray-200 rounded-2xl p-4 hover:shadow-lg transition-shadow relative flex flex-col"
            >
              {/* Discount Badge */}
              {product.discount && (
                <div className="absolute top-6 left-6 bg-[#C4F14D] text-[#1C4353] text-xs font-bold px-3 py-1 rounded-full">
                  {product.discount}
                </div>
              )}

              {/* Wishlist Button */}
              <button
                onClick={() => onToggleWishlist(product.id, product.name)}
                className="absolute top-6 right-6 w-8 h-8 bg-white rounded-full shadow-md flex items-center justify-center hover:bg-gray-50"
              >
                <Heart
                  size={16}
                  className={
                    wishlist.has(product.id)
                      ? 'fill-red-500 text-red-500'
                      : 'text-gray-400'
                  }
                />
              </button>

              {/* Product Image */}
              <div className="w-full aspect-square bg-gray-100 rounded-xl mb-4 overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Product Info */}
              <h3 className="text-sm font-semibold text-gray-900 mb-1.5 line-clamp-2">
                {product.name}
              </h3>

              {/* Price */}
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg font-bold text-[#1C4353]">
                  ETB {product.price.toFixed(2)}
                </span>
                {product.originalPrice && (
                  <span className="text-sm text-gray-400 line-through">
                    ETB {product.originalPrice.toFixed(2)}
                  </span>
                )}
              </div>

              {/* Quantity */}
              {product.quantity && (
                <p className="text-xs text-gray-500 mb-2">{product.quantity}</p>
              )}

              {/* Admin Description */}
              {product.description && (
                <p className="text-xs text-gray-600 leading-relaxed line-clamp-3 mt-auto pt-2 border-t border-gray-100">
                  {product.description}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
