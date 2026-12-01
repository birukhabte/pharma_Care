'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Star, ArrowRight, X, CheckCircle2, LogIn } from 'lucide-react';
import { CapabilityCardGraphic } from './PharmacyVisuals';

interface CapabilityItem {
  id: string;
  category: string;
  filterKey: string;
  title: string;
  badge?: string;
  metricHighlight: string;
  metricSub?: string;
  highlightRed?: boolean;
  summary: string;
  bullets: string[];
}

const capabilities: CapabilityItem[] = [
  {
    id: 'inv-sync',
    category: 'Inventory, Stock & Batch Control',
    filterKey: 'Inventory',
    title: 'Real-Time Stock & SKU Tracking',
    metricHighlight: '99.9% Accuracy',
    summary:
      'Monitor every medicine, dosage form, and non-medicine product across shelves and branches with instant low-stock alerts.',
    bullets: [
      'Live SKU stock levels & category filtering',
      'Bulk CSV import & downloadable templates',
      'Automated reorder thresholds per item',
    ],
  },
  {
    id: 'exp-watch',
    category: 'Expiry Monitoring, FEFO & Alerts',
    filterKey: 'Expiry',
    title: 'Batch Expiry & Waste Prevention',
    badge: '-40% WASTE',
    metricHighlight: '30 / 60 / 90d Alerts',
    metricSub: 'Manual logs',
    highlightRed: true,
    summary:
      'Catch near-expiry medicine batches months in advance and prioritize First-Expired, First-Out dispensing.',
    bullets: [
      'Production & expiry date tracking per batch',
      'Color-coded critical & upcoming expiry lists',
      'Exportable expiry compliance reports',
    ],
  },
  {
    id: 'pos-billing',
    category: 'Sales, Prescriptions & Counter POS',
    filterKey: 'Sales',
    title: 'Fast POS Billing & Rx Dispensing',
    metricHighlight: '3x Faster Checkout',
    summary:
      'Prepare orders at the counter, verify prescriptions, accept cash, card, or mobile money, and print itemized receipts.',
    bullets: [
      'Role-based Pharmacist & Cashier workflows',
      'Instant invoice generation & receipt printing',
      'Customer purchase history & loyalty tracking',
    ],
  },
  {
    id: 'suppliers-analytics',
    category: 'Suppliers, Purchasing & Multi-Branch',
    filterKey: 'Analytics',
    title: 'Supplier Orders & Revenue Analytics',
    badge: 'MULTI-BRANCH',
    metricHighlight: 'Live Branch KPIs',
    metricSub: 'Spreadsheets',
    highlightRed: true,
    summary:
      'Manage vendor ratings, purchase orders, and branch-wide revenue trends from a single executive dashboard.',
    bullets: [
      'Daily & monthly revenue trend charts',
      'Supplier directory & order performance tracking',
      'Role-based staff access & audit visibility',
    ],
  },
];

interface PublicCapabilitiesGridProps {
  searchQuery: string;
  selectedCategory: string;
  onResetFilters: () => void;
}

export default function PublicCapabilitiesGrid({
  searchQuery,
  selectedCategory,
  onResetFilters,
}: PublicCapabilitiesGridProps) {
  const [selectedItem, setSelectedItem] = useState<CapabilityItem | null>(null);

  const filtered = capabilities.filter((item) => {
    const matchesCategory =
      selectedCategory === 'all' ||
      item.filterKey.toLowerCase() === selectedCategory.toLowerCase() ||
      item.category.toLowerCase().includes(selectedCategory.toLowerCase());
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  const displayItems = filtered.length > 0 ? filtered : capabilities;

  return (
    <section id="capabilities" className="bg-[#F8FAFC] py-12 sm:py-16 border-t border-slate-100">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* Centered Header */}
        <div className="text-center mb-9">
          <p className="text-xs font-semibold text-[#22B8CF]">Built for Modern Pharmacies</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#162C3B] mt-1">
            +10,000 Pharmacy Products Managed Daily!
          </h2>
          {(selectedCategory !== 'all' || searchQuery.trim() !== '') && (
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-600">
              <span>
                Showing {filtered.length} matching module{filtered.length === 1 ? '' : 's'}
              </span>
              <button
                type="button"
                onClick={onResetFilters}
                className="text-[#22B8CF] font-semibold hover:underline"
              >
                Reset filter
              </button>
            </div>
          )}
        </div>

        {/* 4-Column Capability Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {displayItems.map((item, idx) => (
            <div
              key={item.id}
              className="bg-white rounded-md border border-slate-100 shadow-xs hover:shadow-md transition-shadow p-3.5 flex flex-col"
            >
              {/* Card Image Box */}
              <div className="relative bg-[#F7F9FB] rounded-sm h-48 flex items-center justify-center overflow-hidden">
                {item.badge && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-xs bg-[#84CC16] text-white text-[10px] font-bold tracking-wide">
                    {item.badge}
                  </span>
                )}
                <CapabilityCardGraphic index={idx % 4} />
              </div>

              {/* Card Body */}
              <div className="pt-3.5 flex-1 flex flex-col">
                <p className="text-[11px] text-slate-400 truncate">{item.category}</p>
                <h3 className="text-sm font-bold text-[#162C3B] mt-1 line-clamp-1">
                  {item.title}
                </h3>

                {/* 5 Gold Stars */}
                <div className="flex items-center gap-0.5 mt-1.5" aria-label="5 out of 5 rating">
                  {[0, 1, 2, 3, 4].map((star) => (
                    <Star
                      key={star}
                      size={11}
                      className="text-amber-400 fill-amber-400"
                    />
                  ))}
                </div>

                {/* Metric Line */}
                <div className="mt-2 flex items-baseline gap-2">
                  <span
                    className={`text-sm font-bold ${
                      item.highlightRed ? 'text-rose-500' : 'text-[#162C3B]'
                    }`}
                  >
                    {item.metricHighlight}
                  </span>
                  {item.metricSub && (
                    <span className="text-xs text-slate-400 line-through">
                      {item.metricSub}
                    </span>
                  )}
                </div>

                {/* Bottom Action */}
                <div className="mt-4 pt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-wide text-[#162C3B] hover:text-[#22B8CF] transition-colors"
                  >
                    <span className="w-8 h-8 rounded-full bg-[#22B8CF] text-white flex items-center justify-center shadow-xs">
                      <ArrowRight size={14} />
                    </span>
                    <span>Explore Module</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Business Benefits & Multi-Branch Banner Strip */}
        <div
          id="benefits"
          className="mt-10 bg-white rounded-md border border-slate-100 shadow-xs p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center"
        >
          <div id="branches" className="md:col-span-2 space-y-1.5">
            <p className="text-xs font-semibold text-[#22B8CF] uppercase tracking-wider">
              Multi-Branch &amp; Role-Based Pharmacy Operations
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-[#162C3B]">
              Connect Pharmacists, Cashiers, Inventory Managers &amp; Admins
            </h3>
            <p className="text-xs sm:text-sm text-slate-600">
              Centralize medicine catalogs, supplier purchasing, prescription verification, and daily branch analytics with secure role-based access.
            </p>
          </div>
          <div className="flex md:justify-end">
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-[#162C3B] hover:bg-[#22B8CF] text-white text-xs font-semibold transition-colors w-full sm:w-auto"
            >
              <LogIn size={14} />
              <span>Access Employee Portal</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Module Detail Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-xs font-semibold text-[#22B8CF]">{selectedItem.category}</p>
                <h3 className="text-lg font-bold text-[#162C3B] mt-0.5">{selectedItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close module details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <div className="py-4 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">{selectedItem.summary}</p>
              <ul className="space-y-2">
                {selectedItem.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2 text-sm text-[#162C3B]">
                    <CheckCircle2 size={16} className="text-[#22B8CF] mt-0.5 flex-shrink-0" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="px-4 py-2 rounded-full border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#22B8CF] hover:bg-[#1AA3B8] text-white text-xs font-semibold"
              >
                <LogIn size={13} />
                <span>Employee Login</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

