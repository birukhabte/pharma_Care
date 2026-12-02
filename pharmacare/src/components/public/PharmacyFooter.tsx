'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ShieldCheck,
  Clock,
  Phone,
  Mail,
  MapPin,
  ArrowUp,
  ArrowRight,
  Stethoscope,
  Pill,
  HeartPulse,
  Send,
} from 'lucide-react';

export default function PharmacyFooter() {
  const [email, setEmail] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      toast.error('Please enter a valid email address');
      return;
    }
    toast.success('Subscribed to PharmaCare health tips & deals!');
    setEmail('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="contact" className="bg-[#1C4353] text-white border-t border-white/10">
      {/* Trust & Newsletter Banner */}
      <div className="border-b border-white/10 bg-[#153542]/70">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Trust Pillars */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { icon: ShieldCheck, title: 'EFDA Licensed', sub: '100% Authentic Stock' },
              { icon: Stethoscope, title: 'Pharmacist Care', sub: 'Expert Consultation' },
              { icon: Pill, title: 'Wide Inventory', sub: 'Medicines & Wellness' },
              { icon: HeartPulse, title: '24/7 Support', sub: 'Urgent Care Desk' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#C4F14D]/15 text-[#C4F14D] flex items-center justify-center flex-shrink-0">
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-300 truncate">{item.sub}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-5 bg-white/5 border border-white/10 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-sm font-bold text-white">Health Alerts & Seasonal Offers</p>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#C4F14D] text-[#1C4353]">
                Free
              </span>
            </div>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-300 focus:outline-none focus:border-[#C4F14D]"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#C4F14D] hover:bg-[#b3e03d] text-[#1C4353] font-bold text-xs sm:text-sm inline-flex items-center gap-1.5 transition-colors flex-shrink-0 cursor-pointer"
              >
                <Send size={14} />
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
        {/* Brand & Staff Portal */}
        <div className="lg:col-span-4 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#C4F14D] text-[#1C4353] flex items-center justify-center font-black text-lg">
              P+
            </div>
            <div>
              <h3 className="text-lg font-bold tracking-tight">PharmaCare</h3>
              <p className="text-[11px] text-[#C4F14D] font-medium">Trusted Community Pharmacy</p>
            </div>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
            Delivering verified medicines, clinical guidance, and everyday wellness essentials
            with care, accuracy, and speed for families across Addis Ababa.
          </p>
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C4F14D] hover:bg-[#b3e03d] text-[#1C4353] text-xs font-bold transition-colors"
            >
              Staff & Admin Portal
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>

        {/* Navigation */}
        <div className="lg:col-span-2 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#C4F14D]">
            Explore
          </h4>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>
              <a href="#categories" className="hover:text-white transition-colors">
                Shop by Category
              </a>
            </li>
            <li>
              <a href="#deals" className="hover:text-white transition-colors">
                Today&apos;s Best Deals
              </a>
            </li>
            <li>
              <a href="#recent" className="hover:text-white transition-colors">
                Recent Products
              </a>
            </li>
            <li>
              <Link href="/login" className="hover:text-white transition-colors">
                Pharmacy Login
              </Link>
            </li>
          </ul>
        </div>

        {/* Opening Hours */}
        <div className="lg:col-span-3 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#C4F14D]">
            Opening Hours
          </h4>
          <div className="space-y-2.5 text-sm text-slate-300">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="inline-flex items-center gap-2">
                <Clock size={14} className="text-[#C4F14D]" />
                Mon – Sat
              </span>
              <span className="font-semibold text-white">8:00 AM – 9:00 PM</span>
            </div>
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="inline-flex items-center gap-2">
                <Clock size={14} className="text-[#C4F14D]" />
                Sunday
              </span>
              <span className="font-semibold text-white">9:00 AM – 6:00 PM</span>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/25 text-xs text-emerald-200">
              <span className="w-2 h-2 rounded-full bg-[#C4F14D] animate-pulse" />
              On-call pharmacist available for urgent prescriptions
            </div>
          </div>
        </div>

        {/* Contact Card */}
        <div className="lg:col-span-3 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#C4F14D]">
            Contact Us
          </h4>
          <div className="space-y-3 text-sm text-slate-300 bg-white/5 border border-white/10 rounded-2xl p-4">
            <div className="flex items-start gap-2.5">
              <MapPin size={16} className="text-[#C4F14D] flex-shrink-0 mt-0.5" />
              <span>Bole Medhanialem, Addis Ababa, Ethiopia</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone size={16} className="text-[#C4F14D] flex-shrink-0" />
              <a href="tel:+251116678899" className="hover:text-white transition-colors">
                +251 11 667 8899
              </a>
            </div>
            <div className="flex items-center gap-2.5">
              <Mail size={16} className="text-[#C4F14D] flex-shrink-0" />
              <a href="mailto:care@pharmacare.et" className="hover:text-white transition-colors">
                care@pharmacare.et
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-white/10 bg-[#153542]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
          <p>© {new Date().getFullYear()} PharmaCare Pharmacy Management System. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="#categories" className="hover:text-white transition-colors">
              Categories
            </a>
            <a href="#deals" className="hover:text-white transition-colors">
              Best Deals
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors cursor-pointer"
            >
              <ArrowUp size={13} />
              Back to Top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}

