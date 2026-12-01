'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ModuleCircleGraphic } from './PharmacyVisuals';

interface PublicModulesCarouselProps {
  activeModule: string;
  onSelectModule: (category: string) => void;
}

const modules = [
  { name: 'Inventory', filter: 'Inventory' },
  { name: 'Expiry Alerts', filter: 'Expiry' },
  { name: 'POS Billing', filter: 'Sales' },
  { name: 'Prescriptions', filter: 'Sales' },
  { name: 'Suppliers', filter: 'Suppliers' },
  { name: 'Analytics', filter: 'Analytics' },
  { name: 'Multi-Branch', filter: 'all' },
];

export default function PublicModulesCarousel({
  activeModule,
  onSelectModule,
}: PublicModulesCarouselProps) {
  const [offset, setOffset] = useState(0);

  const rotated = [
    ...modules.slice(offset),
    ...modules.slice(0, offset),
  ];

  const handlePrev = () => {
    setOffset((prev) => (prev === 0 ? modules.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setOffset((prev) => (prev + 1) % modules.length);
  };

  return (
    <section id="modules" className="bg-white py-12 sm:py-14">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Centered Header */}
        <div className="text-center mb-8 sm:mb-10">
          <p className="text-xs font-semibold text-[#22B8CF]">Our Platform</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#162C3B] mt-1">
            Core Pharmacy Modules
          </h2>
        </div>

        {/* 7-Circle Row with Left/Right Arrows */}
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous modules"
            className="hidden md:flex w-8 h-8 rounded-full bg-slate-100 hover:bg-[#22B8CF] text-slate-600 hover:text-white items-center justify-center flex-shrink-0 transition-colors mr-2"
          >
            <ChevronLeft size={15} />
          </button>

          <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4 sm:gap-5 justify-items-center">
            {rotated.map((mod, idx) => {
              const isSelected = activeModule !== 'all' && activeModule === mod.filter;
              return (
                <button
                  key={mod.name}
                  type="button"
                  onClick={() => onSelectModule(mod.filter)}
                  className="group flex flex-col items-center text-center focus:outline-none"
                >
                  <div
                    className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#F8F5EE] border flex items-center justify-center shadow-xs transition-all group-hover:scale-105 group-hover:border-[#22B8CF] ${
                      isSelected ? 'border-[#22B8CF] ring-2 ring-[#22B8CF]/30' : 'border-slate-100'
                    }`}
                  >
                    <ModuleCircleGraphic index={(idx + offset) % modules.length} />
                  </div>
                  <span className="mt-3 text-xs font-bold text-[#162C3B] group-hover:text-[#22B8CF] transition-colors">
                    {mod.name}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next modules"
            className="hidden md:flex w-8 h-8 rounded-full bg-slate-100 hover:bg-[#22B8CF] text-slate-600 hover:text-white items-center justify-center flex-shrink-0 transition-colors ml-2"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </section>
  );
}

