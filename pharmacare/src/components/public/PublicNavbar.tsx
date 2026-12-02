'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Search,
  MapPin,
  ShoppingBag,
  ChevronDown,
  ArrowUpRight,
  Menu,
  X,
} from 'lucide-react';
import { MediLogo } from './PharmacyVisuals';

interface PublicNavbarProps {
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  onSearchSubmit: () => void;
  cartCount?: number;
  onOpenCart?: () => void;
}

export default function PublicNavbar({
  searchInputRef,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onSearchSubmit,
  cartCount = 0,
  onOpenCart,
}: PublicNavbarProps) {
  const [location, setLocation] = useState('Addis Ababa');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <header className="w-full relative z-30">
      <div className="bg-white rounded-2xl md:rounded-full shadow-md px-3 sm:px-5 py-2 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Brand Logo */}
        <Link href="/" className="flex-shrink-0">
          <MediLogo />
        </Link>

        {/* Center: Category Dropdown + Search Input */}
        <form
          onSubmit={handleSubmit}
          className="hidden md:flex flex-1 max-w-md items-center bg-[#F4F6F5] rounded-full px-3 py-1.5 border border-slate-200/70 focus-within:border-[#0B5D4A] transition-colors"
        >
          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            aria-label="Select category"
            className="bg-transparent text-xs font-medium text-slate-700 pr-2 border-r border-slate-300 focus:outline-none cursor-pointer"
          >
            <option value="all">All Categories</option>
            <option value="Personal Care">Personal Care</option>
            <option value="Diabetic Care">Diabetic Care</option>
            <option value="Supplement">Supplement</option>
            <option value="Devices">Devices</option>
            <option value="Baby Care">Baby Care</option>
            <option value="Hair Care">Hair Care</option>
          </select>

          <div className="flex items-center flex-1 min-w-0 pl-2.5 gap-1.5">
            <Search size={14} className="text-slate-400 flex-shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search for medicines, health products"
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </form>

        {/* Right: Location + Cart + Employee Login */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Location Selector */}
          <div className="hidden xl:flex items-center gap-1.5 text-left pr-1">
            <MapPin size={15} className="text-[#0B5D4A] flex-shrink-0" />
            <div className="leading-tight">
              <span className="block text-[10px] text-slate-400">Select location</span>
              <div className="relative inline-flex items-center">
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  aria-label="Select delivery location"
                  className="appearance-none bg-transparent text-xs font-semibold text-slate-800 pr-4 focus:outline-none cursor-pointer"
                >
                  <option value="Addis Ababa">Addis Ababa</option>
                  <option value="Adama">Adama</option>
                  <option value="Bahir Dar">Bahir Dar</option>
                  <option value="Hawassa">Hawassa</option>
                </select>
                <ChevronDown size={11} className="text-slate-500 -ml-3 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Cart Button */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open pharmacy cart"
            className="relative p-2 rounded-full hover:bg-slate-100 text-slate-700 transition-colors"
          >
            <ShoppingBag size={18} />
            <span className="absolute top-0.5 right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0B5D4A] text-white text-[10px] font-bold flex items-center justify-center">
              {cartCount}
            </span>
          </button>

          {/* Employee Login Pill CTA with Lime Circle */}
          <Link
            href="/login"
            className="inline-flex items-center gap-2 pl-3.5 sm:pl-4 pr-1.5 py-1.5 rounded-full bg-[#0B5D4A] hover:bg-[#084738] text-white text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <span>Employee Login</span>
            <span className="w-6 h-6 rounded-full bg-[#D4F637] text-[#094538] flex items-center justify-center flex-shrink-0">
              <ArrowUpRight size={13} strokeWidth={2.5} />
            </span>
          </Link>

          {/* Mobile Search/Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle search and menu"
            className="md:hidden p-1.5 rounded-lg text-slate-700 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Search Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-2 bg-white rounded-2xl shadow-lg p-3 space-y-2.5">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 bg-[#F4F6F5] rounded-full px-3 py-2">
            <Search size={14} className="text-slate-400 flex-shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search medicines, health products..."
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </form>
          <div className="flex items-center justify-between gap-2 text-xs">
            <select
              value={selectedCategory}
              onChange={(e) => onCategoryChange(e.target.value)}
              className="flex-1 bg-[#F4F6F5] rounded-lg px-2.5 py-2 text-slate-700 font-medium focus:outline-none"
            >
              <option value="all">All Categories</option>
              <option value="Personal Care">Personal Care</option>
              <option value="Diabetic Care">Diabetic Care</option>
              <option value="Supplement">Supplement</option>
              <option value="Devices">Devices</option>
              <option value="Baby Care">Baby Care</option>
              <option value="Hair Care">Hair Care</option>
            </select>
            <a
              href="#deals"
              onClick={() => setMobileMenuOpen(false)}
              className="px-3 py-2 rounded-lg bg-[#0B5D4A] text-white font-semibold"
            >
              Deals
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
