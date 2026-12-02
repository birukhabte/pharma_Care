'use client';

import React from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import type { Product } from './PublicWebsite';

interface TodaysBestDealsProps {
  deals?: Product[];
  onToggleWishlist: (productId: string, productName: string) => void;
  wishlist: Set<string>;
}

const defaultDeals: Product[] = [
  {
    id: 'deal-1',
    name: 'Alcohol Fyncol Bottle Infusion 100 mg',
    description: 'Antiseptic topical solution for fast wound cleansing and first aid.',
    price: 149.0,
    originalPrice: 165.0,
    discount: 'Save 10%',
    image: '/assets/images/prod-bottle.jpg',
    quantity: '100 mg',
    inStock: true,
  },
  {
    id: 'deal-2',
    name: 'Oxyski Defence Blue Tube 50ml',
    description: 'Soothing dermatological gel formulated for daily skin protection.',
    price: 89.0,
    image: '/assets/images/prod-drops.jpg',
    quantity: '50 ml',
    inStock: true,
  },
  {
    id: 'deal-3',
    name: 'Nynopride Halfix Fertility Supplement',
    description: 'Balanced micronutrient formula supporting reproductive wellness.',
    price: 1098.0,
    image: '/assets/images/prod-supplement.jpg',
    quantity: '60 capsules',
    inStock: true,
  },
  {
    id: 'deal-4',
    name: 'Prenatal Vitamin Support 100ml',
    description: 'Essential prenatal vitamins and folic acid for maternal health.',
    price: 1020.0,
    originalPrice: 1200.0,
    discount: 'Save 15%',
    image: '/assets/images/prod-tablets.jpg',
    quantity: '100 ml',
    inStock: true,
  },
];

export default function TodaysBestDeals({
  deals,
  onToggleWishlist,
  wishlist,
}: TodaysBestDealsProps) {
  const list = deals !== undefined ? deals : defaultDeals;

  return (
    <section id="deals" className="py-16 px-4 sm:px-8 bg-white">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-3xl font-bold text-gray-900">Todays best deals</h2>
          <Link
            href="#deals"
            className="text-sm font-semibold text-gray-900 hover:text-[#1C4353] flex items-center gap-1"
          >
            View all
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
