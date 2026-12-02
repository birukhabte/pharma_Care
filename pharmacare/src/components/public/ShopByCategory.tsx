'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicCategory } from './PublicWebsite';

const defaultCategories: PublicCategory[] = [
  {
    id: 'personal-care',
    name: 'Personal Care',
    description: 'Daily hygiene, skin care, and wellness essentials.',
    image: '/assets/images/prod-skincare.jpg',
  },
  {
    id: 'diabetic-care',
    name: 'Diabetic Care',
    description: 'Blood glucose monitors, test strips, and daily support.',
    image: '/assets/images/prod-drops.jpg',
  },
  {
    id: 'supplement',
    name: 'Supplement',
    description: 'Vitamins, minerals, and nutritional supplements.',
    image: '/assets/images/prod-supplement.jpg',
  },
  {
    id: 'devices',
    name: 'Devices',
    description: 'Thermometers, blood pressure monitors, and medical tools.',
    image: '/assets/images/prod-bottle.jpg',
  },
  {
    id: 'baby-care',
    name: 'Baby Care',
    description: 'Gentle skincare, formulas, and infant health essentials.',
    image: '/assets/images/prod-tablets.jpg',
  },
  {
    id: 'hair-care',
    name: 'Hair Care',
    description: 'Nourishing shampoos, serums, and scalp treatments.',
    image: '/assets/images/prod-skincare.jpg',
  },
];

export default function ShopByCategory({ categories }: { categories?: PublicCategory[] }) {
  const list = categories !== undefined ? categories : defaultCategories;

  return (
    <section id="categories" className="py-16 px-4 sm:px-8 bg-white">
      <div className="max-w-[1400px] mx-auto">
        {/* Section Header */}
        <div className="flex items-center justify-between mb-10">
          <h2 className="text-3xl font-bold text-gray-900">Shop by Category</h2>
          <Link
            href="#categories"
            className="text-sm font-semibold text-[#1C4353] hover:underline flex items-center gap-1"
          >
            View Category
            <span>→</span>
          </Link>
        </div>

        {/* Category Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          {list.map((category) => (
            <Link
              key={category.id}
              href={`#${category.id}`}
              className="group text-center"
            >
              <div className="w-full aspect-square bg-gray-100 rounded-2xl overflow-hidden mb-4 group-hover:shadow-lg transition-shadow">
                <img
                  src={category.image}
                  alt={category.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <h3 className="text-sm font-semibold text-gray-900 group-hover:text-[#1C4353] transition-colors">
                {category.name}
              </h3>
              {category.description && (
                <p className="mt-1 text-xs text-gray-500 line-clamp-2">
                  {category.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
