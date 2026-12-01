'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Mail,
  Phone,
  ChevronDown,
  Search,
  Heart,
  Menu,
  X,
  LogIn,
  Globe,
  Share2,
  Building2,
  ShieldCheck,
  MessageCircle,
} from 'lucide-react';
import { PharmaCareLogo } from './PharmacyVisuals';

interface PublicNavbarProps {
  onFocusSearch?: () => void;
}

const navLinks = [
  { label: 'HOME', href: '#home', active: true, hasDropdown: true },
  { label: 'SOLUTIONS', href: '#solutions', active: false, hasDropdown: true },
  { label: 'MODULES', href: '#modules', active: false, hasDropdown: true },
  { label: 'CAPABILITIES', href: '#capabilities', active: false, hasDropdown: true },
  { label: 'BENEFITS', href: '#benefits', active: false, hasDropdown: true },
  { label: 'BRANCHES', href: '#branches', active: false, hasDropdown: true },
  { label: 'CONTACT', href: '#contact', active: false, hasDropdown: false },
];

export default function PublicNavbar({ onFocusSearch }: PublicNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="w-full sticky top-0 z-40 bg-white shadow-xs">
      {/* Top Dark Navy Utility Bar */}
      <div className="bg-[#162C3B] text-white text-[11px] sm:text-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <a
              href="mailto:info@pharmacare.et"
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
            >
              <Mail size={12} className="text-[#22B8CF]" />
              <span>info@pharmacare.et</span>
            </a>
            <span className="hidden sm:inline text-white/30">|</span>
            <a
              href="tel:+251911234567"
              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white transition-colors"
            >
              <Phone size={12} className="text-[#22B8CF]" />
              <span>(+251) 911 234 567</span>
            </a>
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            {[
              { icon: Globe, label: 'Website' },
              { icon: Share2, label: 'Share' },
              { icon: Building2, label: 'Branches' },
              { icon: ShieldCheck, label: 'Compliance' },
              { icon: MessageCircle, label: 'Support' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.label}
                  href="#contact"
                  aria-label={item.label}
                  className="w-5 h-5 rounded-full bg-white text-[#162C3B] flex items-center justify-center hover:bg-[#22B8CF] hover:text-white transition-colors"
                >
                  <Icon size={11} />
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main White Navigation Bar */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex-shrink-0">
            <PharmaCareLogo />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className={`inline-flex items-center gap-0.5 text-[11px] font-semibold tracking-wide transition-colors ${
                  item.active
                    ? 'text-[#22B8CF]'
                    : 'text-[#162C3B] hover:text-[#22B8CF]'
                }`}
              >
                <span>{item.label}</span>
                {item.hasDropdown && <ChevronDown size={11} className="opacity-70" />}
              </a>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <a
              href="#capabilities"
              aria-label="Saved Modules"
              className="hidden sm:inline-flex p-1.5 text-slate-600 hover:text-[#22B8CF] transition-colors"
            >
              <Heart size={16} />
            </a>
            <button
              type="button"
              onClick={onFocusSearch}
              aria-label="Search modules"
              className="hidden sm:inline-flex p-1.5 text-slate-600 hover:text-[#22B8CF] transition-colors"
            >
              <Search size={16} />
            </button>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-[#22B8CF] hover:bg-[#1AA3B8] text-white text-xs font-semibold shadow-xs transition-colors whitespace-nowrap"
            >
              <LogIn size={13} />
              <span>Employee Login</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-lg text-[#162C3B] hover:bg-slate-100 transition-colors"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-100 bg-white px-4 py-3 space-y-1">
            {navLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2 rounded-lg text-xs font-semibold tracking-wide ${
                  item.active
                    ? 'bg-[#E6F8FC] text-[#22B8CF]'
                    : 'text-[#162C3B] hover:bg-slate-50'
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </header>
  );
}

