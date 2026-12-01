'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, MapPin, LogIn } from 'lucide-react';

export default function PublicFooter() {
  return (
    <footer id="contact" className="bg-[#162C3B] text-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <h4 className="text-sm font-bold tracking-wide">PharmaCare</h4>
          <p className="text-xs text-slate-300 mt-2 leading-relaxed">
            Complete pharmacy management software for inventory control, expiry monitoring, counter POS billing, suppliers, and multi-branch analytics.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#22B8CF]">
            Solutions
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li><a href="#solutions" className="hover:text-white">Inventory &amp; Stock</a></li>
            <li><a href="#modules" className="hover:text-white">Expiry Monitoring</a></li>
            <li><a href="#capabilities" className="hover:text-white">Sales &amp; Counter POS</a></li>
            <li><a href="#branches" className="hover:text-white">Multi-Branch Analytics</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#22B8CF]">
            Contact
          </h4>
          <ul className="mt-3 space-y-2 text-xs text-slate-300">
            <li className="flex items-center gap-2">
              <Mail size={13} className="text-[#22B8CF] flex-shrink-0" />
              <span>info@pharmacare.et</span>
            </li>
            <li className="flex items-center gap-2">
              <Phone size={13} className="text-[#22B8CF] flex-shrink-0" />
              <span>(+251) 911 234 567</span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={13} className="text-[#22B8CF] flex-shrink-0" />
              <span>Addis Ababa, Ethiopia</span>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#22B8CF]">
            Staff Portal
          </h4>
          <p className="text-xs text-slate-300 mt-3 leading-relaxed">
            Authorized pharmacy staff can sign in to manage daily operations.
          </p>
          <Link
            href="/login"
            className="mt-4 inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#22B8CF] hover:bg-[#1AA3B8] text-white text-xs font-semibold transition-colors"
          >
            <LogIn size={13} />
            <span>Employee Login</span>
          </Link>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>&copy; {new Date().getFullYear()} PharmaCare Management System. All rights reserved.</span>
          <span>Pharmacy Operations &amp; Inventory Platform</span>
        </div>
      </div>
    </footer>
  );
}

