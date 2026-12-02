'use client';

import React, { useState } from 'react';
import { ArrowRight, Star, CheckCircle2 } from 'lucide-react';
import { ProductCardGraphic } from './PharmacyVisuals';

const testimonials = [
  {
    headline: 'Highly Recommend!',
    quote:
      'The pharmacist consultation was seamless and the support team was super helpful. My prescription was verified and ready right away.',
    author: 'Nadia P.',
    badge: 'Verified Purchase',
    ratingText: '4.9 (420) Trustpilot',
  },
  {
    headline: 'Fantastic Experience!',
    quote:
      'Fast delivery and top-quality products! The packaging was neat and every medicine matched my prescription.',
    author: 'Dawit M.',
    badge: 'Verified Purchase',
    ratingText: '4.9 (412) Trustpilot',
  },
];

export default function PublicTestimonials() {
  const [swapped, setSwapped] = useState(false);
  const first = swapped ? testimonials[1] : testimonials[0];
  const second = swapped ? testimonials[0] : testimonials[1];

  return (
    <section className="bg-[#0B5D4A] text-white py-12 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Row */}
        <div className="flex items-center justify-between gap-4 mb-7">
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            What our Customers say
          </h2>
          <button
            type="button"
            onClick={() => setSwapped((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-100 hover:text-white transition-colors"
          >
            <span>Next</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* 2-Column Testimonial Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Featured Review Card */}
          <div className="lg:col-span-7 bg-white text-slate-900 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 mb-3">
                {[0, 1, 2, 3, 4].map((s) => (
                  <span
                    key={s}
                    className="w-5 h-5 rounded-xs bg-[#00B67A] text-white flex items-center justify-center"
                  >
                    <Star size={11} className="fill-white" />
                  </span>
                ))}
                <span className="text-[11px] font-semibold text-slate-500 ml-2">
                  {first.ratingText}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900">{first.headline}</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                {first.quote}
              </p>

              <div className="mt-5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#0B5D4A] flex items-center justify-center text-xs font-bold">
                  {first.author.slice(0, 2)}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{first.author}</p>
                  <p className="text-[10px] text-emerald-700 inline-flex items-center gap-1">
                    <CheckCircle2 size={10} />
                    {first.badge}
                  </p>
                </div>
              </div>
            </div>

            <div className="w-32 h-36 rounded-xl bg-[#F5F6F7] overflow-hidden flex-shrink-0 p-2">
              <img
                src="/assets/images/prod-supplement.jpg"
                alt="Customer reviewed supplement"
                className="w-full h-full object-cover rounded-lg"
              />
            </div>
          </div>

          {/* Right Compact Review Card */}
          <div className="lg:col-span-5 bg-white text-slate-900 rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#F5F6F7] flex-shrink-0">
                  <img
                    src="/assets/images/testimonial-consult.jpg"
                    alt="Pharmacist consultation"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{second.headline}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{second.author}</p>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {second.quote}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((s) => (
                  <span
                    key={s}
                    className="w-4 h-4 rounded-xs bg-[#00B67A] text-white flex items-center justify-center"
                  >
                    <Star size={10} className="fill-white" />
                  </span>
                ))}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                {second.ratingText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

