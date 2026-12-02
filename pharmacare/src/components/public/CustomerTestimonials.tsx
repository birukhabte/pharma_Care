'use client';

import React from 'react';
import { Star } from 'lucide-react';
import Link from 'next/link';

const testimonials = [
  {
    id: 1,
    name: 'Farizan T',
    role: 'Product Designer',
    rating: 5,
    text: 'The consultation was seamless and the medication arrived the next day. My go-to online pharmacy now!',
    avatar: 'FT',
    color: '#F59E0B',
  },
  {
    id: 2,
    name: 'Marukah',
    role: 'Product Manager',
    rating: 5,
    text: 'The online consultation was seamless and the medicines arrived the next day. My go-to online pharmacy now!',
    avatar: 'MK',
    color: '#10B981',
    productImage: '/assets/images/prod-supplement.jpg',
  },
];

export default function CustomerTestimonials() {
  return (
    <section className="py-20 px-4 sm:px-8 bg-[#1C4353] text-white">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-12">
          <h2 className="text-3xl font-bold">What our Customers say</h2>
          <Link
            href="#testimonials"
            className="text-sm font-semibold hover:underline flex items-center gap-1"
          >
            Next
            <span>→</span>
          </Link>
        </div>

        {/* Testimonials Grid */}
        <div className="grid lg:grid-cols-2 gap-6">
          {testimonials.map((testimonial) => (
            <div
              key={testimonial.id}
              className="bg-white/10 backdrop-blur-sm rounded-3xl p-8 relative"
            >
              {/* Rating Stars */}
              <div className="flex gap-1 mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star
                    key={i}
                    size={16}
                    className="fill-[#FCD34D] text-[#FCD34D]"
                  />
                ))}
              </div>

              {/* Quote Icon */}
              <div className="mb-4">
                <svg
                  width="40"
                  height="32"
                  viewBox="0 0 40 32"
                  fill="none"
                  className="text-white/20"
                >
                  <path
                    d="M0 32V16C0 7.2 4.8 0 16 0v8c-5.6 0-8 3.2-8 8h8v16H0zm24 0V16c0-8.8 4.8-16 16-16v8c-5.6 0-8 3.2-8 8h8v16H24z"
                    fill="currentColor"
                  />
                </svg>
              </div>

              {/* Testimonial Text */}
              <p className="text-white/90 text-lg mb-6 leading-relaxed">
                {testimonial.text}
              </p>

              {/* Customer Info */}
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ backgroundColor: testimonial.color }}
                >
                  {testimonial.avatar}
                </div>
                <div>
                  <h4 className="font-semibold text-white">
                    {testimonial.name}
                  </h4>
                  <p className="text-sm text-white/70">{testimonial.role}</p>
                </div>
              </div>

              {/* Product Image (if available) */}
              {testimonial.productImage && (
                <div className="absolute bottom-8 right-8 w-32 h-32 rounded-2xl overflow-hidden shadow-xl">
                  <img
                    src={testimonial.productImage}
                    alt="Product"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
