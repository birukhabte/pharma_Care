'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, ArrowUpRight } from 'lucide-react';
import { MediLogo } from './PharmacyVisuals';

export default function PublicFooter() {
  return (
    <footer id="contact" className="bg-[#073E31] text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <MediLogo dark />
          <p className="text-xs text-emerald-100/75 mt-3 leading-relaxed">
            Your trusted online &amp; neighborhood pharmacy for genuine medicines, daily wellness essentials, and 24-hour doorstep delivery.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4F637]">
            Shop Categories
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-emerald-100/80">
            <li><a href="#categories" className="hover:text-white">Personal Care</a></li>
            <li><a href="#categories" className="hover:text-white">Diabetic Care</a></li>
            <li><a href="#categories" className="hover:text-white">Supplements &amp; Vitamins</a></li>
            <li><a href="#deals" className="hover:text-white">Todays Best Deals</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4F637]">
            Contact
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-emerald-100/80">
            <li className="flex items-center gap-2">
              <Mail size={13} className="text-[#D4F637] flex-shrink-0" />
              <span>info@pharmacare.et</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={13} className="text-[#D4F637] flex-shrink-0" />
              <span>(+251) 911 234 567</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={13} className="text-[#D4F637] flex-shrink-0" />
              <span>Addis Ababa, Ethiopia</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4F637]">
            Staff Portal
          </h4>
          <p className="text-xs text-emerald-100/75 mt-3 leading-relaxed">
            Authorized pharmacy staff can sign in to manage inventory, prescriptions, and sales.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-2 pl-4 pr-2 py-1.5 rounded-full bg-[#D4F637] hover:bg-[#c5e828] text-[#094538] text-xs font-bold transition-colors"
          >
            <span>Employee Login</span>
            <span className="w-5 h-5 rounded-full bg-[#094538] text-white flex items-center justify-center">
              <ArrowUpRight size={12} />
            </span>
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-emerald-100/60">
          <span>&copy; {new Date().getFullYear()} PharmaCare. All rights reserved.</span>
          <span>Trusted Online Pharmacy &amp; Healthcare</span>
        </div>
      </div>
    </footer>
  );
}
