'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Search, MapPin, ShoppingCart, ChevronDown, Upload, X, Pill, Package } from 'lucide-react';
import { api } from '@/lib/api';

interface PharmacyNavbarProps {
  cartCount: number;
  onOpenCart: () => void;
}

interface CatalogSearchResult {
  id: string;
  type: 'medicine' | 'product';
  name: string;
  subtitle: string;
  category: string;
  price: number;
  stock: number;
  inStock: boolean;
}

export default function PharmacyNavbar({
  cartCount,
  onOpenCart,
}: PharmacyNavbarProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [categories, setCategories] = useState<string[]>([]);
  const [results, setResults] = useState<CatalogSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Load database categories on mount
  useEffect(() => {
    let active = true;
    api.searchPublicCatalog('', 'all')
      .then((res) => {
        if (!active) return;
        if (Array.isArray(res?.categories)) {
          setCategories(res.categories);
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Debounced live database search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed && selectedCategory === 'all') {
      setResults([]);
      return;
    }

    let active = true;
    setSearching(true);
    const timer = setTimeout(() => {
      api.searchPublicCatalog(trimmed, selectedCategory)
        .then((res) => {
          if (!active) return;
          setResults(Array.isArray(res?.results) ? res.results : []);
          setDropdownOpen(true);
        })
        .catch(() => {
          if (active) setResults([]);
        })
        .finally(() => {
          if (active) setSearching(false);
        });
    }, 220);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, selectedCategory]);

  return (
    <nav className="bg-[#1C4353] px-4 sm:px-8 py-3 relative z-40">
      <div className="max-w-[1400px] mx-auto">
        <div className="bg-white rounded-full px-6 py-3 flex items-center justify-between gap-4 shadow-lg">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 flex-shrink-0">
            <div className="w-8 h-8 bg-[#1C4353] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">+</span>
            </div>
            <span className="font-bold text-lg text-gray-900">MediHeal</span>
          </Link>

          {/* Category Dropdown + Search Bar */}
          <div ref={searchContainerRef} className="hidden lg:block flex-1 max-w-2xl relative">
            <div className="flex items-center gap-0 bg-gray-100 rounded-full overflow-hidden border border-transparent focus-within:border-[#1C4353]/30 focus-within:bg-white transition-colors">
              {/* Category Dropdown */}
              <div className="flex items-center gap-1 px-4 py-2.5 border-r border-gray-300">
                <select
                  value={selectedCategory}
                  onChange={(e) => {
                    setSelectedCategory(e.target.value);
                    if (e.target.value !== 'all' || query.trim()) {
                      setDropdownOpen(true);
                    }
                  }}
                  className="bg-transparent text-sm font-medium text-gray-700 outline-none cursor-pointer max-w-[150px]"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="text-gray-500 pointer-events-none" />
              </div>

              {/* Search Input */}
              <div className="flex-1 flex items-center gap-2 px-4">
                <Search size={18} className="text-gray-400 flex-shrink-0" />
                <input
                  type="text"
                  value={query}
                  onFocus={() => {
                    if (query.trim() || selectedCategory !== 'all') setDropdownOpen(true);
                  }}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setDropdownOpen(true);
                  }}
                  placeholder="Search for medicines, health products"
                  className="w-full bg-transparent text-sm text-gray-700 placeholder-gray-400 outline-none"
                />
                {(query || selectedCategory !== 'all') && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSelectedCategory('all');
                      setResults([]);
                      setDropdownOpen(false);
                    }}
                    className="p-1 text-gray-400 hover:text-gray-600 rounded-full"
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {/* Live Search Results Dropdown */}
            {dropdownOpen && (query.trim() || selectedCategory !== 'all') && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 max-h-[420px] overflow-y-auto">
                {searching ? (
                  <div className="p-5 text-center text-sm text-slate-500">
                    Searching medicines &amp; products...
                  </div>
                ) : results.length === 0 ? (
                  <div className="p-5 text-center text-sm text-slate-500">
                    No medicines or products found matching &ldquo;{query.trim() || selectedCategory}&rdquo;.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    <div className="px-4 py-2 bg-slate-50 text-xs font-semibold text-slate-500 flex items-center justify-between">
                      <span>Found {results.length} item{results.length === 1 ? '' : 's'} in pharmacy</span>
                      <button
                        type="button"
                        onClick={() => setDropdownOpen(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        Close
                      </button>
                    </div>
                    {results.map((item) => (
                      <div
                        key={`${item.type}-${item.id}`}
                        className="px-4 py-3 hover:bg-slate-50 transition-colors flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                              item.type === 'medicine'
                                ? 'bg-[#E2EFF5] text-[#1C4353]'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {item.type === 'medicine' ? <Pill size={17} /> : <Package size={17} />}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {item.name}
                              </p>
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 flex-shrink-0">
                                {item.category}
                              </span>
                            </div>
                            {item.subtitle && (
                              <p className="text-xs text-slate-500 truncate mt-0.5">
                                {item.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0">
                          <p className="text-sm font-bold text-[#1C4353] tabular-nums">
                            ETB {item.price.toFixed(2)}
                          </p>
                          <span
                            className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-0.5 ${
                              item.inStock
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {item.inStock ? `In Stock (${item.stock})` : 'Out of Stock'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Section */}
          <div className="flex items-center gap-4">
            {/* Location Selector */}
            <div className="hidden xl:flex items-center gap-2">
              <MapPin size={18} className="text-[#1C4353]" />
              <div>
                <div className="text-xs text-gray-500">Deliver location</div>
                <div className="flex items-center gap-1">
                  <span className="text-sm font-semibold text-gray-900">
                    Dhaka City
                  </span>
                  <ChevronDown size={14} className="text-gray-500" />
                </div>
              </div>
            </div>

            {/* Cart */}
            <button
              onClick={onOpenCart}
              className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ShoppingCart size={22} className="text-gray-700" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#1C4353] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Upload Prescription Button */}
            <button className="hidden md:flex items-center gap-2 bg-[#1C4353] hover:bg-[#153542] text-white px-5 py-2.5 rounded-full font-medium text-sm transition-colors">
              <Upload size={18} />
              <span>Upload Prescription</span>
              <div className="w-6 h-6 bg-[#C4F14D] rounded-full flex items-center justify-center">
                <span className="text-[#1C4353] text-lg font-bold">→</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
