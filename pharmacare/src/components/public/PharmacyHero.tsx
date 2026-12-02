'use client';

import React from 'react';
import { Star } from 'lucide-react';
import Link from 'next/link';

export default function PharmacyHero() {
  return (
    <section className="relative bg-[#1C4353] text-white overflow-hidden">
      {/* Background Watermark */}
      <div className="absolute inset-0 flex items-end justify-start overflow-hidden pointer-events-none">
        <span className="text-[180px] lg:text-[240px] font-black text-white/5 leading-none tracking-tight">
          PHARMACY
        </span>
      </div>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 lg:py-16">
        <div className="grid lg:grid-cols-2 gap-12 items-center relative z-10">
          {/* Left Content */}
          <div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
              Your Trusted
              <br />
              Online Pharmacy
              <br />
              for Every Need
            </h1>
            
            <p className="text-lg text-white/90 mb-8 max-w-lg">
              Order medicines, consult doctors online, and get doorstep delivery within 24 hours.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-wrap gap-4 mb-10">
              <Link
                href="#deals"
                className="px-8 py-3.5 bg-[#C4F14D] hover:bg-[#b3e03d] text-[#1C4353] rounded-full font-semibold text-sm transition-colors"
              >
                Shop Now
              </Link>
              <Link
                href="#categories"
                className="px-8 py-3.5 border-2 border-white hover:bg-white/10 text-white rounded-full font-semibold text-sm transition-colors"
              >
                Explore More
              </Link>
            </div>

            {/* Social Proof */}
            <div className="flex items-center gap-4">
              {/* Avatar Group */}
              <div className="flex -space-x-3">
                {['#F59E0B', '#10B981', '#3B82F6'].map((color, idx) => (
                  <div
                    key={idx}
                    className="w-10 h-10 rounded-full border-2 border-[#1C4353] flex items-center justify-center text-white font-bold"
                    style={{ backgroundColor: color }}
                  >
                    {String.fromCharCode(65 + idx)}
                  </div>
                ))}
              </div>
              
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Star size={16} className="fill-[#FCD34D] text-[#FCD34D]" />
                  <span className="font-bold text-white">4.9/5</span>
                </div>
                <p className="text-sm text-white/80">
                  Rated by 2,400+ families
                </p>
              </div>
            </div>
          </div>

          {/* Right Content - Doctor Image */}
          <div className="relative">
            <div className="relative z-10">
              <img
                src="/assets/images/pharmacist-hero.jpg"
                alt="Healthcare Professional"
                className="w-full h-[500px] object-cover rounded-t-3xl"
              />
            </div>

            {/* Floating Product Card */}
            <div className="absolute bottom-8 right-4 bg-white text-gray-900 rounded-2xl p-4 shadow-2xl flex items-center gap-4 max-w-xs z-20">
              <div className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden flex-shrink-0">
                <img
                  src="/assets/images/otc-capsules.jpg"
                  alt="Oxytrax nutrition acid"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="font-bold text-sm mb-1">
                  Oxytrax
                  <br />
                  nutrition acid
                </h4>
                <p className="text-xs text-[#1C4353] font-semibold">In Stock</p>
              </div>
              <div className="w-8 h-8 bg-[#C4F14D] rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-[#1C4353] font-bold">→</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Employee Login Link - Bottom Right Corner */}
      <div className="absolute bottom-4 right-4 z-30">
        <Link
          href="/login"
          className="text-xs text-white/70 hover:text-white underline"
        >
          Employee Login
        </Link>
      </div>
    </section>
  );
}
