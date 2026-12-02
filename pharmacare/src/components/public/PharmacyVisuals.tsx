'use client';

import React from 'react';

export function MediLogo({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <div className="w-7 h-7 rounded-lg bg-[#0B5D4A] flex items-center justify-center flex-shrink-0">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
          <path
            d="M12 4v16M4 12h16"
            stroke="#D4F637"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span
        className={`text-base font-bold tracking-tight ${
          dark ? 'text-white' : 'text-[#0B5D4A]'
        }`}
      >
        PharmaCare
      </span>
    </div>
  );
}

export function CategoryBottleGraphic({ index }: { index: number }) {
  const palettes = [
    { cap: '#0B5D4A', body: '#FFFFFF', label: '#10B981', accent: '#DCFCE7' },
    { cap: '#1E293B', body: '#451A03', label: '#0B5D4A', accent: '#A7F3D0' },
    { cap: '#FFFFFF', body: '#1E3A8A', label: '#F97316', accent: '#FFEDD5' },
    { cap: '#0F172A', body: '#334155', label: '#22C55E', accent: '#D1FAE5' },
    { cap: '#E2E8F0', body: '#FFFFFF', label: '#2563EB', accent: '#DBEAFE' },
    { cap: '#0B5D4A', body: '#78350F', label: '#F59E0B', accent: '#FEF3C7' },
  ];
  const p = palettes[index % palettes.length];

  if (index === 3) {
    // Digital device graphic
    return (
      <svg viewBox="0 0 80 96" className="w-16 h-20 drop-shadow-sm" fill="none" aria-hidden="true">
        <rect x="22" y="14" width="36" height="68" rx="10" fill={p.body} />
        <rect x="28" y="24" width="24" height="24" rx="4" fill="#0F172A" />
        <text x="40" y="39" textAnchor="middle" fill="#4ADE80" fontSize="10" fontWeight="700" fontFamily="monospace">
          98.6
        </text>
        <circle cx="40" cy="62" r="5" fill="#94A3B8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 96" className="w-16 h-20 drop-shadow-sm" fill="none" aria-hidden="true">
      <rect x="27" y="10" width="26" height="12" rx="3" fill={p.cap} stroke="#CBD5E1" strokeWidth="1" />
      <rect x="19" y="22" width="42" height="64" rx="8" fill={p.body} stroke="#CBD5E1" strokeWidth="1.2" />
      <rect x="19" y="36" width="42" height="32" fill={p.accent} />
      <rect x="25" y="43" width="30" height="6" rx="3" fill={p.label} />
      <rect x="25" y="53" width="20" height="4" rx="2" fill="#64748B" fillOpacity="0.45" />
    </svg>
  );
}

export function ProductCardGraphic({ index }: { index: number }) {
  const variants = [
    { cap: '#0F172A', body: '#451A03', label: '#F59E0B', band: '#FEF3C7' },
    { cap: '#0B5D4A', body: '#FFFFFF', label: '#0B5D4A', band: '#E2E8F0' },
    { cap: '#1E293B', body: '#FFFFFF', label: '#10B981', band: '#DCFCE7' },
    { cap: '#7C3AED', body: '#FFFFFF', label: '#7C3AED', band: '#EDE9FE' },
    { cap: '#0F172A', body: '#FDE047', label: '#0F172A', band: '#FEF9C3' },
    { cap: '#2563EB', body: '#FFFFFF', label: '#2563EB', band: '#DBEAFE' },
    { cap: '#0284C7', body: '#FFFFFF', label: '#0284C7', band: '#E0F2FE' },
    { cap: '#EA580C', body: '#FFFFFF', label: '#EA580C', band: '#FFEDD5' },
  ];
  const v = variants[index % variants.length];

  return (
    <svg viewBox="0 0 110 120" className="w-24 h-28 drop-shadow-sm" fill="none" aria-hidden="true">
      <rect x="37" y="14" width="36" height="14" rx="4" fill={v.cap} />
      <rect x="26" y="28" width="58" height="78" rx="10" fill={v.body} stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="26" y="46" width="58" height="40" fill={v.band} />
      <rect x="35" y="54" width="40" height="8" rx="4" fill={v.label} />
      <rect x="35" y="67" width="28" height="5" rx="2.5" fill="#64748B" fillOpacity="0.5" />
      <rect x="35" y="76" width="34" height="4" rx="2" fill="#94A3B8" fillOpacity="0.4" />
    </svg>
  );
}

export function HeroPharmacistIllustration() {
  return (
    <svg
      viewBox="0 0 380 400"
      className="w-72 sm:w-80 lg:w-[400px] h-auto select-none pointer-events-none"
      fill="none"
      aria-hidden="true"
    >
      {/* Soft radial glow behind pharmacist */}
      <circle cx="195" cy="185" r="145" fill="#10735C" fillOpacity="0.55" />
      {/* Shoulders / White Lab Coat */}
      <path
        d="M85 400C85 305 128 258 195 258C262 258 305 305 305 400H85Z"
        fill="#FFFFFF"
      />
      {/* Inner Shirt */}
      <path d="M168 258L195 330L222 258H168Z" fill="#0B5D4A" />
      {/* Coat Lapels */}
      <path d="M168 258L150 325L195 330L168 258Z" fill="#E2E8F0" />
      <path d="M222 258L240 325L195 330L222 258Z" fill="#E2E8F0" />
      {/* Neck */}
      <rect x="177" y="218" width="36" height="48" rx="14" fill="#F4C7A5" />
      {/* Hair back */}
      <path
        d="M132 142C132 95 158 68 195 68C232 68 258 95 258 142V225C258 242 246 254 232 254H158C144 254 132 242 132 225V142Z"
        fill="#5C3A21"
      />
      {/* Face */}
      <ellipse cx="195" cy="160" rx="46" ry="56" fill="#F8D2B4" />
      {/* Smile & Eyes */}
      <circle cx="177" cy="154" r="4" fill="#1E293B" />
      <circle cx="213" cy="154" r="4" fill="#1E293B" />
      <path
        d="M180 180C186 190 204 190 210 180"
        stroke="#B45309"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {/* Hair bangs */}
      <path
        d="M148 136C158 100 205 92 240 124C225 104 178 102 148 136Z"
        fill="#4A2E1B"
      />
      {/* Stethoscope */}
      <path
        d="M156 262C150 302 162 342 195 342C228 342 240 302 234 262"
        stroke="#0284C7"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <circle cx="195" cy="346" r="11" fill="#CBD5E1" stroke="#475569" strokeWidth="3" />
      {/* Raised Hand Holding Amber Medicine Bottle */}
      <path d="M98 315L78 245L110 238L128 310Z" fill="#FFFFFF" />
      <circle cx="88" cy="232" r="18" fill="#F8D2B4" />
      <rect x="66" y="180" width="32" height="46" rx="6" fill="#D97706" />
      <rect x="72" y="170" width="20" height="10" rx="2" fill="#FFFFFF" />
      <rect x="66" y="194" width="32" height="20" fill="#FEF3C7" />
    </svg>
  );
}
