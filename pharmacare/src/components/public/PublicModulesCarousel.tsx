'use client';

import React from 'react';
import { ArrowRight } from 'lucide-react';

interface PublicModulesCarouselProps {
  activeModule: string;
  onSelectModule: (category: string) => void;
}

const categories = [
  { name: 'Personal Care', filter: 'Personal Care', image: '/assets/images/prod-skincare.jpg' },
  { name: 'Diabetic Care', filter: 'Diabetic Care', image: '/assets/images/prod-bottle.jpg' },
  { name: 'Supplement', filter: 'Supplement', image: '/assets/images/prod-vitamin.jpg' },
  { name: 'Devices', filter: 'Devices', image: '/assets/images/prod-device.jpg' },
  { name: 'Baby Care', filter: 'Baby Care', image: '/assets/images/prod-drops.jpg' },
  { name: 'Hair Care', filter: 'Hair Care', image: '/assets/images/prod-supplement.jpg' },
];

export default function PublicModulesCarousel({
  activeModule,
  onSelectModule,
}: PublicModulesCarouselProps) {
  return (
    <section id="categories" className="bg-white py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={() => onSelectModule('all')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#0B5D4A] transition-colors"
          >
            <span>View Category</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* 6-Column Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat) => {
            const isSelected = activeModule === cat.filter;
            return (
              <button
                key={cat.name}
                type="button"
                onClick={() => onSelectModule(cat.filter)}
                className="group text-center focus:outline-none"
              >
                <div
                  className={`bg-[#F5F6F7] rounded-xl h-32 sm:h-36 overflow-hidden p-2.5 transition-all group-hover:bg-[#E9F5F1] ${
                    isSelected ? 'ring-2 ring-[#0B5D4A] bg-[#E9F5F1]' : ''
                  }`}
                >
                  <img
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover rounded-lg group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <p className="mt-2.5 text-xs font-semibold text-slate-800 group-hover:text-[#0B5D4A] transition-colors">
                  {cat.name}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
