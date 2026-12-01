'use client';

import React, { useState, useRef } from 'react';
import PublicNavbar from './PublicNavbar';
import PublicHero from './PublicHero';
import PublicFeaturesAndPromos from './PublicFeaturesAndPromos';
import PublicModulesCarousel from './PublicModulesCarousel';
import PublicCapabilitiesGrid from './PublicCapabilitiesGrid';
import PublicFooter from './PublicFooter';

export default function PublicWebsite() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const scrollToCapabilities = () => {
    const el = document.getElementById('capabilities');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleFocusSearch = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 300);
  };

  const handleSelectModule = (category: string) => {
    setSelectedCategory(category);
    scrollToCapabilities();
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#162C3B] overflow-x-clip">
      <PublicNavbar onFocusSearch={handleFocusSearch} />
      <main className="flex-1">
        <PublicHero
          searchInputRef={searchInputRef}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          onSearchSubmit={scrollToCapabilities}
        />
        <PublicFeaturesAndPromos />
        <PublicModulesCarousel
          activeModule={selectedCategory}
          onSelectModule={handleSelectModule}
        />
        <PublicCapabilitiesGrid
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
          onResetFilters={handleResetFilters}
        />
      </main>
      <PublicFooter />
    </div>
  );
}

