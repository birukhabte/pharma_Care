'use client';

import React from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import PublicNavbar from './PublicNavbar';
import { HeroPharmacistIllustration } from './PharmacyVisuals';

interface PublicHeroProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  onSearchSubmit: () => void;
  cartCount: number;
  onOpenCart: () => void;
  onHighlightQuickProduct: () => void;
}

export default function PublicHero({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSearchSubmit,
  cartCount,
  onOpenCart,
  onHighlightQuickProduct,
}: PublicHeroProps) {
  return (
    <section
      id="home"
      className="relative bg-gradient-to-br from-[#095847] via-[#0B5D4A] to-[#074436] text-white overflow-hidden"
    >
      {/* Subtle Giant PHARMACY Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute -bottom-6 left-4 sm:left-10 text-[72px] sm:text-[120px] lg:text-[156px] font-black tracking-wider text-white/[0.06] leading-none"
      >
        PHARMACY
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        {/* Floating White Navbar */}
        <PublicNavbar
          searchInputRef={searchInputRef}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          selectedCategory={selectedCategory}
          onCategoryChange={onCategoryChange}
          onSearchSubmit={onSearchSubmit}
          cartCount={cartCount}
          onOpenCart={onOpenCart}
        />

        {/* Hero 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end pt-10 sm:pt-12 pb-10 lg:pb-0">
          {/* Left Column */}
          <div className="lg:col-span-6 lg:pb-14 relative z-10">
            <h1 className="text-3xl sm:text-5xl font-bold leading-[1.12] tracking-tight text-white">
              Your Trusted
              <br />
              Online Pharmacy
              <br />
              for Every Need
            </h1>

            <p className="mt-4 text-xs sm:text-sm text-emerald-100/85 max-w-md leading-relaxed">
              Order genuine medicines, consult pharmacists online, and get doorstep delivery within 24 hours.
            </p>

            {/* CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#deals"
                className="px-6 py-2.5 rounded-full bg-[#D4F637] hover:bg-[#c5e828] text-[#094538] text-xs font-bold shadow-sm transition-colors"
              >
                Shop Now
              </a>
              <a
                href="#categories"
                className="px-6 py-2.5 rounded-full border border-white/45 hover:bg-white/10 text-white text-xs font-semibold transition-colors"
              >
                Explore More
              </a>
            </div>

            {/* Social Proof Row */}
            <div className="mt-8 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['AT', 'MH', 'SK'].map((initials, idx) => (
                  <div
                    key={initials}
                    className={`w-8 h-8 rounded-full border-2 border-[#095847] flex items-center justify-center text-[10px] font-bold ${
                      idx === 0
                        ? 'bg-amber-200 text-amber-900'
                        : idx === 1
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-sky-200 text-sky-900'
                    }`}
                  >
                    {initials}
                  </div>
                ))}
              </div>
              <div className="text-xs leading-snug">
                <div className="flex items-center gap-1 font-bold text-white">
                  <Star size={12} className="text-amber-400 fill-amber-400" />
                  <span>4.9/5</span>
                </div>
                <p className="text-[11px] text-emerald-100/80">Rated by 2,400+ families</p>
              </div>
            </div>
          </div>

          {/* Right Column: Pharmacist Portrait + Floating Product Highlight */}
          <div className="lg:col-span-6 relative flex justify-center lg:justify-end items-end pt-2 lg:pt-4">
            <div className="relative w-72 sm:w-80 lg:w-[400px] h-[300px] sm:h-[360px] lg:h-[390px] rounded-t-3xl overflow-hidden shadow-2xl border-t border-x border-white/15">
              <img
                src="/assets/images/pharmacist-hero.jpg"
                alt="PharmaCare licensed pharmacist"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#084738]/70 to-transparent pointer-events-none" />
            </div>

            {/* Floating Bottom-Right Product Card */}
            <button
              type="button"
              onClick={onHighlightQuickProduct}
              className="absolute bottom-5 right-2 sm:right-4 bg-white text-slate-900 rounded-xl p-2.5 shadow-xl flex items-center gap-3 hover:scale-[1.02] transition-transform text-left z-10"
            >
              <div className="w-12 h-12 rounded-lg bg-[#F4F6F5] overflow-hidden flex-shrink-0">
                <img
                  src="/assets/images/otc-capsules.jpg"
                  alt="Amoxicillin 500mg Capsules"
                  className="w-full h-full object-cover object-top scale-105"
                />
              </div>
              <div className="pr-2">
                <p className="text-xs font-bold text-slate-800 leading-tight">
                  Amoxicillin
                  <br />
                  500mg Capsules
                </p>
                <p className="text-[10px] text-[#0B5D4A] font-semibold mt-0.5">In Stock</p>
              </div>
              <span className="w-6 h-6 rounded-full bg-[#D4F637] text-[#094538] flex items-center justify-center self-start">
                <ArrowUpRight size={12} strokeWidth={2.5} />
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
