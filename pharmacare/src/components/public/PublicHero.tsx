'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { HeroDecorations } from './PharmacyVisuals';

interface PublicHeroProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  onSearchSubmit: () => void;
}

const slides = [
  {
    line1: 'Smart Pharmacy Stock and',
    line2: 'Medicine Control',
  },
  {
    line1: 'Automated Expiry Alerts and',
    line2: 'Batch Tracking',
  },
  {
    line1: 'Fast Counter Billing and',
    line2: 'Multi-Branch Analytics',
  },
];

export default function PublicHero({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSearchSubmit,
}: PublicHeroProps) {
  const [activeSlide, setActiveSlide] = useState(0);

  const handlePrev = () => {
    setActiveSlide((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveSlide((prev) => (prev === slides.length - 1 ? 0 : prev + 1));
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-r from-[#B8EDFB] via-[#89DCF4] to-[#B6ECFA] min-h-[380px] sm:min-h-[430px] flex items-center justify-center px-4 py-14 sm:py-16"
    >
      <HeroDecorations />

      {/* Left Carousel Arrow */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Previous slide"
        className="hidden sm:flex absolute left-4 lg:left-8 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/45 hover:bg-white/80 text-[#162C3B] items-center justify-center transition-colors z-10"
      >
        <ChevronLeft size={16} />
      </button>

      {/* Right Carousel Arrow */}
      <button
        type="button"
        onClick={handleNext}
        aria-label="Next slide"
        className="hidden sm:flex absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/45 hover:bg-white/80 text-[#162C3B] items-center justify-center transition-colors z-10"
      >
        <ChevronRight size={16} />
      </button>

      {/* Center Content */}
      <div className="relative z-10 w-full max-w-2xl mx-auto text-center">
        <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#162C3B] leading-tight tracking-tight">
          {slides[activeSlide].line1}
          <br />
          {slides[activeSlide].line2}
        </h1>

        {/* White Pill Search Bar */}
        <form
          onSubmit={handleFormSubmit}
          className="mt-6 sm:mt-7 mx-auto max-w-[520px] bg-white rounded-full shadow-md p-1.5 flex items-center gap-1"
        >
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Filter module category"
            className="bg-transparent text-xs font-medium text-[#162C3B] pl-3 sm:pl-4 pr-2 py-2 border-r border-slate-200 focus:outline-none cursor-pointer max-w-[125px] sm:max-w-none"
          >
            <option value="all">All modules</option>
            <option value="Inventory">Inventory</option>
            <option value="Expiry">Expiry Tracking</option>
            <option value="Sales">Sales &amp; Billing</option>
            <option value="Suppliers">Suppliers</option>
            <option value="Analytics">Analytics</option>
          </select>

          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search inventory, expiry alerts, billing..."
            className="flex-1 min-w-0 bg-transparent px-3 py-2 text-xs sm:text-sm text-[#162C3B] placeholder:text-slate-400 focus:outline-none"
          />

          <button
            type="submit"
            aria-label="Search system features"
            className="w-8 h-8 rounded-full text-slate-500 hover:text-[#162C3B] hover:bg-slate-100 flex items-center justify-center flex-shrink-0 transition-colors"
          >
            <Search size={15} />
          </button>
        </form>

        {/* Two Centered Pill Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#solutions"
            className="px-6 py-2.5 rounded-full bg-[#162C3B] hover:bg-[#0F1F2A] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            Explore Modules
          </a>
          <Link
            href="/login"
            className="px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 text-[#162C3B] text-xs font-semibold shadow-sm transition-colors"
          >
            Employee Login
          </Link>
        </div>
      </div>

      {/* Bottom Pagination Dots */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 z-10">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setActiveSlide(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`rounded-full transition-all ${
              activeSlide === idx
                ? 'w-2 h-2 bg-[#162C3B]'
                : 'w-2 h-2 border border-[#162C3B]/60 bg-transparent hover:bg-[#162C3B]/30'
            }`}
          />
        ))}
      </div>
    </section>
  );
}

