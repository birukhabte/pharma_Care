'use client';

import React from 'react';
import {
  Pill,
  HeartPulse,
  Stethoscope,
  ShieldPlus,
  ArrowRight,
} from 'lucide-react';
import { PromoGraphic } from './PharmacyVisuals';

interface PublicFeaturesAndPromosProps {
  onSelectCategory?: (category: string) => void;
}

const topHighlights = [
  {
    title: 'Medicine',
    description: 'Genuine tablets, syrups, and daily prescription essentials.',
    icon: Pill,
    iconBg: 'bg-rose-50 text-rose-500 ring-rose-100',
  },
  {
    title: 'Wellness',
    description: 'Vitamins, supplements, and natural immunity support.',
    icon: HeartPulse,
    iconBg: 'bg-emerald-50 text-emerald-500 ring-emerald-100',
  },
  {
    title: 'Diagnostic',
    description: 'Home health monitors, thermometers, and test kits.',
    icon: Stethoscope,
    iconBg: 'bg-indigo-50 text-indigo-500 ring-indigo-100',
  },
  {
    title: 'Health Corner',
    description: 'Trusted pharmacist guidance and safe dosage care.',
    icon: ShieldPlus,
    iconBg: 'bg-amber-50 text-amber-500 ring-amber-100',
  },
];

const promoCards: Array<{
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  bg: string;
  variant: 'box' | 'bottle' | 'tubes' | 'jars';
  category: string;
}> = [
  {
    eyebrow: 'GET ALL YOUR',
    titleLine1: 'Medication at',
    titleLine2: 'One Place',
    bg: 'bg-[#D6E4ED]',
    variant: 'box',
    category: 'OTC Meds',
  },
  {
    eyebrow: 'UP TO 20% OFF',
    titleLine1: 'Naturally',
    titleLine2: 'Good',
    bg: 'bg-[#FCE7F3]',
    variant: 'bottle',
    category: 'Wellness',
  },
  {
    eyebrow: 'UP TO 30% OFF',
    titleLine1: 'Medlife',
    titleLine2: 'Products',
    bg: 'bg-[#E2F4DC]',
    variant: 'tubes',
    category: 'Personal Care',
  },
  {
    eyebrow: 'UP TO 50% OFF',
    titleLine1: 'Medicines',
    titleLine2: 'Popularly',
    bg: 'bg-[#FCF4C4]',
    variant: 'jars',
    category: 'Vitamins',
  },
];

export default function PublicFeaturesAndPromos({
  onSelectCategory,
}: PublicFeaturesAndPromosProps) {
  return (
    <section id="solutions" className="bg-white py-10 sm:py-12 border-b border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* 4-Column Feature Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {topHighlights.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-full ring-1 flex items-center justify-center flex-shrink-0 shadow-xs ${item.iconBg}`}
                >
                  <Icon size={20} strokeWidth={1.8} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[#162C3B]">{item.title}</h3>
                  <p className="text-[11px] leading-relaxed text-slate-500 mt-1">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* 4-Column Pastel Promo Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-9">
          {promoCards.map((card) => (
            <button
              key={card.titleLine1}
              type="button"
              onClick={() => onSelectCategory?.(card.category)}
              className={`${card.bg} rounded-md p-5 flex items-center justify-between gap-2 hover:shadow-md transition-shadow group overflow-hidden text-left w-full`}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                  {card.eyebrow}
                </p>
                <h4 className="text-base font-bold text-[#162C3B] leading-snug mt-1">
                  {card.titleLine1}
                  <br />
                  {card.titleLine2}
                </h4>
                <div className="mt-4 inline-flex items-center gap-2 text-[11px] font-semibold text-[#162C3B]">
                  <span className="w-6 h-6 rounded-full bg-[#162C3B] text-white flex items-center justify-center group-hover:bg-[#22B8CF] transition-colors">
                    <ArrowRight size={12} />
                  </span>
                  <span>Shop Now</span>
                </div>
              </div>
              <PromoGraphic variant={card.variant} />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
