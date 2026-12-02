'use client';

import React from 'react';
import Link from 'next/link';

export default function PromotionalBanners() {
  return (
    <section className="py-16 px-4 sm:px-8 bg-white">
      <div className="max-w-[1400px] mx-auto">
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Maternal Wellness Banner */}
          <div className="relative bg-[#FFF4E6] rounded-3xl overflow-hidden h-[280px]">
            <div className="absolute inset-0 flex items-center">
              <div className="w-1/2 pl-8 pr-4">
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Maternal wellness
                  <br />
                  and care
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  15% <span className="font-bold">Discount</span>
                </p>
                <Link
                  href="#maternal"
                  className="inline-flex items-center gap-2 bg-[#1C4353] hover:bg-[#153542] text-white px-6 py-2.5 rounded-full font-semibold text-sm transition-colors"
                >
                  Shop now
                  <span>→</span>
                </Link>
              </div>
              <div className="w-1/2 h-full">
                <img
                  src="/assets/images/promo-maternal.jpg"
                  alt="Maternal wellness"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          {/* Migraine Relief Banner */}
          <div className="relative bg-[#E8F5E9] rounded-3xl overflow-hidden h-[280px]">
            <div className="absolute inset-0 flex items-center">
              <div className="w-1/2 pl-8 pr-4">
                <h3 className="text-2xl font-bold text-gray-900 mb-3">
                  Migraine & head
                  <br />
                  pain relief
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  20% <span className="font-bold">Discount</span>
                </p>
                <Link
                  href="#migraine"
                  className="inline-flex items-center gap-2 bg-[#1C4353] hover:bg-[#153542] text-white px-6 py-2.5 rounded-full font-semibold text-sm transition-colors"
                >
                  Shop now
                  <span>→</span>
                </Link>
              </div>
              <div className="w-1/2 h-full">
                <img
                  src="/assets/images/promo-migraine.jpg"
                  alt="Migraine relief"
                  className="w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
