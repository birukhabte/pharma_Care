'use client';

import React from 'react';
import {
  PackageCheck,
  Clock,
  ReceiptText,
  BarChart3,
  ArrowRight,
} from 'lucide-react';
import { PromoGraphic } from './PharmacyVisuals';

const topHighlights = [
  {
    title: 'Inventory Control',
    description: 'Track stock levels, batches, and SKU movements in real time.',
    icon: PackageCheck,
    iconBg: 'bg-rose-50 text-rose-500 ring-rose-100',
  },
  {
    title: 'Expiry Monitoring',
    description: 'Automated alerts prevent expired stock and reduce waste.',
    icon: Clock,
    iconBg: 'bg-emerald-50 text-emerald-500 ring-emerald-100',
  },
  {
    title: 'Sales & Billing',
    description: 'Fast counter POS, itemized receipts, and prescription billing.',
    icon: ReceiptText,
    iconBg: 'bg-indigo-50 text-indigo-500 ring-indigo-100',
  },
  {
    title: 'Reports & Analytics',
    description: 'Daily revenue trends, supplier metrics, and branch insights.',
    icon: BarChart3,
    iconBg: 'bg-amber-50 text-amber-500 ring-amber-100',
  },
];

const promoCards: Array<{
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  bg: string;
  variant: 'box' | 'bottle' | 'tubes' | 'jars';
  href: string;
}> = [
  {
    eyebrow: 'ALL-IN-ONE PLATFORM',
    titleLine1: 'Inventory at',
    titleLine2: 'One Place',
    bg: 'bg-[#D6E4ED]',
    variant: 'box',
    href: '#modules',
  },
  {
    eyebrow: 'UP TO 40% LESS WASTE',
    titleLine1: 'Expiry & Batch',
    titleLine2: 'Tracking',
    bg: 'bg-[#FCE7F3]',
    variant: 'bottle',
    href: '#capabilities',
  },
  {
    eyebrow: '3X FASTER CHECKOUT',
    titleLine1: 'Counter Sales',
    titleLine2: '& Billing',
    bg: 'bg-[#E2F4DC]',
    variant: 'tubes',
    href: '#capabilities',
  },
  {
    eyebrow: 'MULTI-BRANCH READY',
    titleLine1: 'Suppliers &',
    titleLine2: 'Analytics',
    bg: 'bg-[#FCF4C4]',
    variant: 'jars',
    href: '#branches',
  },
];

export default function PublicFeaturesAndPromos() {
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
            <a
              key={card.titleLine1}
              href={card.href}
              className={`${card.bg} rounded-md p-5 flex items-center justify-between gap-2 hover:shadow-md transition-shadow group overflow-hidden`}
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
                  <span>Explore Now</span>
                </div>
              </div>
              <PromoGraphic variant={card.variant} />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

