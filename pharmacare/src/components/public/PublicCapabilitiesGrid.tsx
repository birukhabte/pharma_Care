'use client';

import React, { useEffect, useState } from 'react';
import { ArrowRight, Heart, SearchX, ShoppingCart } from 'lucide-react';
import { api } from '@/lib/api';
import { ProductCardGraphic } from './PharmacyVisuals';

export interface StorefrontProduct {
  id: string;
  category: string;
  filterKey: string;
  name: string;
  discountBadge?: string;
  price: number;
  inStock: boolean;
  stockQty: number;
  unit: string;
  imageUrl?: string;
  isDeal?: boolean;
}

const defaultCatalog: StorefrontProduct[] = [
  // Todays best deals (4 items)
  {
    id: 'deal-1',
    category: 'Supplement',
    filterKey: 'Supplement',
    name: 'Alvedon Forte Bottle Tablets 500 mg',
    price: 130.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-bottle.jpg',
    isDeal: true,
  },
  {
    id: 'deal-2',
    category: 'Diabetic Care',
    filterKey: 'Diabetic Care',
    name: 'GlucoLeader Enhance Blood Test Strip',
    discountBadge: 'Save Br 50',
    price: 155.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-drops.jpg',
    isDeal: true,
  },
  {
    id: 'deal-3',
    category: 'Supplement',
    filterKey: 'Supplement',
    name: 'Advanced Daily Support Immunity Supplement',
    price: 180.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-supplement.jpg',
    isDeal: true,
  },
  {
    id: 'deal-4',
    category: 'Baby Care',
    filterKey: 'Baby Care',
    name: 'Prenatal Vitamins & Baby Care Essentials',
    discountBadge: 'Save Br 40',
    price: 170.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-vitamin.jpg',
    isDeal: true,
  },
  // Recent products (8 items)
  {
    id: 'rec-1',
    category: 'Personal Care',
    filterKey: 'Personal Care',
    name: 'Amoxicillin 500mg Capsules Pack',
    discountBadge: 'Save Br 30',
    price: 120.0,
    inStock: true,
    stockQty: 140,
    unit: 'pack',
    imageUrl: '/assets/images/otc-capsules.jpg',
  },
  {
    id: 'rec-2',
    category: 'Personal Care',
    filterKey: 'Personal Care',
    name: 'CeraVe Hydrating Skin Care Lotion',
    price: 150.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-skincare.jpg',
  },
  {
    id: 'rec-3',
    category: 'Supplement',
    filterKey: 'Supplement',
    name: 'Omega-3 Fish Oil 1000 mg Softgels',
    discountBadge: 'Save Br 35',
    price: 170.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-tablets.jpg',
  },
  {
    id: 'rec-4',
    category: 'Hair Care',
    filterKey: 'Hair Care',
    name: 'Biotin & Keratin Hair Growth Serum',
    price: 160.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-drops.jpg',
  },
  {
    id: 'rec-5',
    category: 'Devices',
    filterKey: 'Devices',
    name: 'Digital Infrared Thermometer Pro',
    discountBadge: 'Save Br 80',
    price: 380.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-device.jpg',
  },
  {
    id: 'rec-6',
    category: 'Personal Care',
    filterKey: 'Personal Care',
    name: 'Siro Lorastad Cough & Cold Syrup',
    price: 110.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-bottle.jpg',
  },
  {
    id: 'rec-7',
    category: 'Diabetic Care',
    filterKey: 'Diabetic Care',
    name: 'Loratadine 10mg Allergy Relief Tablets',
    discountBadge: 'Save Br 25',
    price: 130.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-vitamin.jpg',
  },
  {
    id: 'rec-8',
    category: 'Supplement',
    filterKey: 'Supplement',
    name: 'Multivitamin & Zinc Daily Complex',
    price: 125.0,
    inStock: true,
    stockQty: 25,
    unit: 'pieces',
    imageUrl: '/assets/images/prod-supplement.jpg',
  },
];

interface PublicCapabilitiesGridProps {
  searchQuery: string;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  onResetFilters: () => void;
  onAddToCart: (product: StorefrontProduct) => void;
}

export default function PublicCapabilitiesGrid({
  searchQuery,
  selectedCategory,
  onSelectCategory,
  onResetFilters,
  onAddToCart,
}: PublicCapabilitiesGridProps) {
  const [catalog, setCatalog] = useState<StorefrontProduct[]>(defaultCatalog);
  const [wishlist, setWishlist] = useState<Record<string, boolean>>({});

  // Enrich from live API if a staff/browser session token exists
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const token = localStorage.getItem('token');
    if (!token) return;

    let active = true;
    Promise.allSettled([api.getMedicines(), api.getProducts()]).then(([medRes, prodRes]) => {
      if (!active) return;
      const liveItems: StorefrontProduct[] = [];

      if (medRes.status === 'fulfilled') {
        const meds = medRes.value?.medicines || medRes.value || [];
        for (const m of meds.slice(0, 6)) {
          const qty = Number(m.stockQty ?? 0);
          if (qty > 0) {
            liveItems.push({
              id: `med-${m._id || m.id}`,
              category: m.category || 'Supplement',
              filterKey: m.category || 'Supplement',
              name: m.name,
              price: Number(m.unitPrice ?? 0),
              inStock: true,
              stockQty: qty,
              unit: m.dosageForm || 'pieces',
              isDeal: liveItems.length < 4,
            });
          }
        }
      }

      if (prodRes.status === 'fulfilled') {
        const prods = prodRes.value?.products || prodRes.value || [];
        for (const p of prods.slice(0, 6)) {
          const qty = Number(p.currentStock ?? 0);
          if (qty > 0) {
            liveItems.push({
              id: `prod-${p._id || p.id}`,
              category: p.category || 'Personal Care',
              filterKey: p.category || 'Personal Care',
              name: p.name,
              price: Number(p.unitPrice ?? 0),
              inStock: true,
              stockQty: qty,
              unit: p.unit || 'pieces',
              isDeal: liveItems.length < 4,
            });
          }
        }
      }

      if (liveItems.length >= 4) {
        setCatalog(liveItems);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const toggleWishlist = (id: string) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const q = searchQuery.trim().toLowerCase();
  const isFiltering = selectedCategory !== 'all' || q !== '';

  const filteredAll = catalog.filter((item) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      item.filterKey.toLowerCase().includes(selectedCategory.toLowerCase()) ||
      item.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const matchesQuery =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const deals = catalog.filter((c) => c.isDeal).slice(0, 4);
  const recentProducts = isFiltering ? filteredAll : catalog.filter((c) => !c.isDeal).slice(0, 8);

  const renderProductCard = (item: StorefrontProduct, idx: number) => {
    const liked = !!wishlist[item.id];
    return (
      <div
        key={item.id}
        className="bg-white rounded-2xl border border-slate-200/80 p-3 flex flex-col hover:shadow-md transition-shadow"
      >
        {/* Image Box */}
        <div className="relative bg-[#F5F6F7] rounded-xl h-44 flex items-center justify-center overflow-hidden p-3">
          {item.discountBadge && (
            <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-md bg-[#D4F637] text-[#094538] text-[10px] font-bold">
              {item.discountBadge}
            </span>
          )}
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover object-top scale-105 rounded-lg"
            />
          ) : (
            <ProductCardGraphic index={idx} />
          )}
        </div>

        {/* Details */}
        <div className="pt-3 flex-1 flex flex-col">
          <h3 className="text-xs font-semibold text-slate-800 line-clamp-2 min-h-[32px]">
            {item.name}
          </h3>

          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900 tabular-nums">
              Br {item.price.toFixed(2)}
            </span>
            <span className="text-[11px] text-slate-400">
              {item.stockQty} {item.unit}
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAddToCart(item)}
              className="flex-1 py-2 px-3 rounded-full bg-[#0B5D4A] hover:bg-[#084738] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ShoppingCart size={12} />
              <span>Add to Cart</span>
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(item.id)}
              aria-label="Save to favorites"
              className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 transition-colors ${
                liked
                  ? 'border-rose-200 bg-rose-50 text-rose-500'
                  : 'border-slate-200 text-slate-400 hover:text-rose-500'
              }`}
            >
              <Heart size={13} className={liked ? 'fill-rose-500' : ''} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white">
      {/* Todays best deals */}
      {!isFiltering && (
        <section id="deals" className="py-8 sm:py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Todays best deals
              </h2>
              <a
                href="#products"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0B5D4A] transition-colors"
              >
                <span>View all</span>
                <ArrowRight size={14} />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {deals.map((item, idx) => renderProductCard(item, idx))}
            </div>
          </div>
        </section>
      )}

      {/* 2-Column Promotional Cashback Banners */}
      {!isFiltering && (
        <section className="py-4 sm:py-6">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Banner */}
            <div className="bg-[#EEF6E5] rounded-2xl flex items-stretch justify-between gap-4 overflow-hidden">
              <div className="p-6 flex flex-col justify-between min-h-[180px]">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    Maternal wellness
                    <br />
                    &amp; care
                  </h3>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('Baby Care')}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0B5D4A] hover:bg-[#084738] text-white text-[11px] font-semibold transition-colors"
                  >
                    <span>Shop now</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
                <div className="mt-6">
                  <p className="text-xl font-extrabold text-slate-900 leading-none">15%</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Cashback</p>
                </div>
              </div>

              <div className="w-36 sm:w-52 flex-shrink-0">
                <img
                  src="/assets/images/promo-maternal.jpg"
                  alt="Maternal wellness and care"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Right Banner */}
            <div className="bg-[#E5F0EE] rounded-2xl flex items-stretch justify-between gap-4 overflow-hidden">
              <div className="p-6 flex flex-col justify-between min-h-[180px]">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                    Migraine &amp; head
                    <br />
                    pain relief
                  </h3>
                  <button
                    type="button"
                    onClick={() => onSelectCategory('Personal Care')}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0B5D4A] hover:bg-[#084738] text-white text-[11px] font-semibold transition-colors"
                  >
                    <span>Shop now</span>
                    <ArrowRight size={12} />
                  </button>
                </div>
                <div className="mt-6">
                  <p className="text-xl font-extrabold text-slate-900 leading-none">20%</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">Cashback</p>
                </div>
              </div>

              <div className="w-36 sm:w-52 flex-shrink-0">
                <img
                  src="/assets/images/promo-migraine.jpg"
                  alt="Migraine and head pain relief"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Recent Products / Search Results */}
      <section id="products" className="py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                {isFiltering ? 'Available Medicines & Products' : 'Recent products'}
              </h2>
              {isFiltering && (
                <p className="text-xs text-slate-500 mt-1">
                  Showing {recentProducts.length} result{recentProducts.length === 1 ? '' : 's'}
                  {selectedCategory !== 'all' ? ` in ${selectedCategory}` : ''}
                  {q ? ` for "${searchQuery}"` : ''}
                </p>
              )}
            </div>
            {isFiltering ? (
              <button
                type="button"
                onClick={onResetFilters}
                className="text-xs font-semibold text-[#0B5D4A] hover:underline"
              >
                Clear filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0B5D4A] transition-colors"
              >
                <span>View all products</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {recentProducts.length === 0 ? (
            <div className="bg-[#F7F8FA] rounded-2xl border border-slate-200 p-10 text-center max-w-md mx-auto">
              <SearchX size={36} className="mx-auto text-slate-400 mb-3" />
              <h3 className="text-base font-bold text-slate-800">No matching medicines found</h3>
              <p className="text-xs text-slate-500 mt-1">
                Try another medicine name or reset your category filter.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 px-5 py-2 rounded-full bg-[#0B5D4A] text-white text-xs font-semibold"
              >
                Show All Products
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {recentProducts.map((item, idx) => renderProductCard(item, idx + 4))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
