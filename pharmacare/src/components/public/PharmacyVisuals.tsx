'use client';

import React from 'react';

export function PharmaCareLogo() {
  return (
    <div className="flex items-center gap-2 select-none">
      <svg viewBox="0 0 40 32" className="w-9 h-7 flex-shrink-0" fill="none" aria-hidden="true">
        <path
          d="M4 22C7 10 14 6 19 14C22 19 25 10 31 8C34 7 36 10 35 14"
          stroke="#22B8CF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M9 24C12 16 17 15 21 20C24 24 29 22 34 15"
          stroke="#162C3B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="31" cy="8" r="2.5" fill="#22B8CF" />
      </svg>
      <div className="leading-none">
        <span className="block text-[15px] font-bold tracking-tight text-[#162C3B]">
          PharmaCare
        </span>
        <span className="block text-[9px] font-medium tracking-wider uppercase text-[#22B8CF]">
          Management
        </span>
      </div>
    </div>
  );
}

export function HeroDecorations() {
  return (
    <>
      {/* Bottom-left soft translucent blister pack */}
      <svg
        viewBox="0 0 180 140"
        className="hidden sm:block absolute left-0 bottom-0 w-36 md:w-44 lg:w-52 opacity-35 pointer-events-none select-none"
        fill="none"
        aria-hidden="true"
      >
        <g transform="rotate(-18 90 70)">
          <rect x="10" y="20" width="150" height="95" rx="12" fill="#E0F7FE" stroke="#FFFFFF" strokeWidth="2" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1].map((row) => (
              <rect
                key={`${col}-${row}`}
                x={26 + col * 32}
                y={34 + row * 38}
                width="22"
                height="28"
                rx="11"
                fill="#FFFFFF"
                fillOpacity="0.85"
              />
            ))
          )}
        </g>
      </svg>

      {/* Top-right capsule blister pack */}
      <svg
        viewBox="0 0 190 150"
        className="hidden md:block absolute right-2 lg:right-6 -top-2 w-40 lg:w-52 drop-shadow-md pointer-events-none select-none"
        fill="none"
        aria-hidden="true"
      >
        <g transform="rotate(28 95 75)">
          <rect x="20" y="15" width="150" height="115" rx="12" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="26" y="21" width="138" height="103" rx="8" fill="#F1F5F9" />
          {[0, 1, 2, 3].map((col) =>
            [0, 1].map((row) => (
              <g key={`${col}-${row}`} transform={`translate(${38 + col * 31}, ${34 + row * 44})`}>
                <rect width="18" height="32" rx="9" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
                <path d="M0 9C0 4.02944 4.02944 0 9 0C13.9706 0 18 4.02944 18 9V16H0V9Z" fill="#0284C7" />
              </g>
            ))
          )}
        </g>
      </svg>

      {/* Mid-right translucent aqua vial */}
      <svg
        viewBox="0 0 140 80"
        className="hidden lg:block absolute right-2 top-1/2 -translate-y-4 w-32 drop-shadow-sm pointer-events-none select-none"
        fill="none"
        aria-hidden="true"
      >
        <g transform="rotate(-12 70 40)">
          <rect x="18" y="20" width="90" height="40" rx="10" fill="#0EA5E9" fillOpacity="0.45" stroke="#E0F2FE" strokeWidth="2" />
          <rect x="108" y="26" width="18" height="28" rx="4" fill="#38BDF8" fillOpacity="0.6" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="30" y="28" width="55" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.55" />
        </g>
      </svg>

      {/* Bottom-right amber bottle, tablets & stethoscope */}
      <svg
        viewBox="0 0 240 150"
        className="hidden md:block absolute right-4 bottom-0 w-48 lg:w-60 pointer-events-none select-none"
        fill="none"
        aria-hidden="true"
      >
        {/* Amber bottle */}
        <g transform="rotate(42 60 110)">
          <rect x="20" y="72" width="56" height="72" rx="8" fill="#78350F" />
          <rect x="28" y="58" width="40" height="16" rx="3" fill="#92400E" />
          <rect x="25" y="88" width="46" height="36" rx="3" fill="#FEF3C7" fillOpacity="0.9" />
        </g>
        {/* Spilled orange tablets */}
        <ellipse cx="96" cy="96" rx="9" ry="5" transform="rotate(-20 96 96)" fill="#FB923C" />
        <ellipse cx="114" cy="86" rx="8" ry="4.5" transform="rotate(15 114 86)" fill="#F97316" />
        <ellipse cx="118" cy="108" rx="8.5" ry="5" transform="rotate(35 118 108)" fill="#FDBA74" />
        {/* Stethoscope */}
        <circle cx="176" cy="84" r="32" fill="#334155" stroke="#CBD5E1" strokeWidth="5" />
        <circle cx="176" cy="84" r="18" fill="#E2E8F0" />
        <circle cx="176" cy="84" r="9" fill="#475569" />
        <path d="M202 104C216 118 226 132 234 146" stroke="#1E3A5F" strokeWidth="9" strokeLinecap="round" />
      </svg>
    </>
  );
}

export function PromoGraphic({ variant }: { variant: 'box' | 'bottle' | 'tubes' | 'jars' }) {
  if (variant === 'box') {
    return (
      <svg viewBox="0 0 110 90" className="w-24 h-20 flex-shrink-0 drop-shadow-md" fill="none" aria-hidden="true">
        <g transform="rotate(-14 55 45)">
          <rect x="18" y="18" width="76" height="52" rx="6" fill="#0284C7" />
          <rect x="18" y="18" width="76" height="22" rx="6" fill="#38BDF8" />
          <rect x="26" y="25" width="38" height="7" rx="2" fill="#FFFFFF" />
          <rect x="26" y="47" width="48" height="5" rx="2" fill="#BAE6FD" />
          <circle cx="78" cy="54" r="8" fill="#FFFFFF" fillOpacity="0.9" />
          <path d="M78 50V58M74 54H82" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        </g>
      </svg>
    );
  }
  if (variant === 'bottle') {
    return (
      <svg viewBox="0 0 110 95" className="w-24 h-20 flex-shrink-0 drop-shadow-sm" fill="none" aria-hidden="true">
        <rect x="28" y="10" width="36" height="11" rx="3" fill="#CBD5E1" />
        <rect x="22" y="21" width="48" height="62" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="22" y="34" width="48" height="34" fill="#FFF7ED" />
        <circle cx="46" cy="51" r="10" fill="#FB923C" />
        <rect x="74" y="42" width="24" height="41" rx="5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
        <rect x="77" y="35" width="18" height="7" rx="2" fill="#CBD5E1" />
        <rect x="74" y="52" width="24" height="18" fill="#FEE2E2" />
      </svg>
    );
  }
  if (variant === 'tubes') {
    return (
      <svg viewBox="0 0 110 95" className="w-24 h-20 flex-shrink-0 drop-shadow-sm" fill="none" aria-hidden="true">
        <g transform="rotate(-12 38 48)">
          <rect x="22" y="14" width="28" height="56" rx="5" fill="#4ADE80" />
          <rect x="22" y="26" width="28" height="26" fill="#FFFFFF" />
          <rect x="29" y="70" width="14" height="10" rx="2" fill="#F8FAFC" />
        </g>
        <g transform="rotate(14 74 50)">
          <rect x="58" y="18" width="26" height="52" rx="5" fill="#86EFAC" />
          <rect x="58" y="28" width="26" height="24" fill="#FFFFFF" />
          <rect x="64" y="70" width="14" height="10" rx="2" fill="#F8FAFC" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 110 95" className="w-24 h-20 flex-shrink-0 drop-shadow-sm" fill="none" aria-hidden="true">
      <rect x="20" y="16" width="32" height="9" rx="2" fill="#94A3B8" />
      <rect x="16" y="25" width="40" height="54" rx="7" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="16" y="38" width="40" height="26" fill="#DCFCE7" />
      <rect x="58" y="22" width="32" height="9" rx="2" fill="#94A3B8" />
      <rect x="54" y="31" width="40" height="50" rx="7" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="54" y="43" width="40" height="24" fill="#DCFCE7" />
    </svg>
  );
}

export function ModuleCircleGraphic({ index }: { index: number }) {
  const configs = [
    { bg: '#22B8CF', accent: '#0284C7', label: 'SKU' },
    { bg: '#F97316', accent: '#FEF3C7', label: 'EXP' },
    { bg: '#10B981', accent: '#D1FAE5', label: 'POS' },
    { bg: '#3B82F6', accent: '#DBEAFE', label: 'RX' },
    { bg: '#8B5CF6', accent: '#EDE9FE', label: 'SUP' },
    { bg: '#0EA5E9', accent: '#E0F2FE', label: 'KPI' },
    { bg: '#14B8A6', accent: '#CCFBF1', label: 'HQ' },
  ];
  const cfg = configs[index % configs.length];

  return (
    <svg viewBox="0 0 64 64" className="w-12 h-12" fill="none" aria-hidden="true">
      <rect x="14" y="10" width="36" height="44" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <rect x="22" y="6" width="20" height="8" rx="3" fill={cfg.bg} />
      <rect x="20" y="22" width="24" height="16" rx="4" fill={cfg.accent} />
      <text
        x="32"
        y="33"
        textAnchor="middle"
        fill="#162C3B"
        fontSize="9"
        fontWeight="700"
        fontFamily="sans-serif"
      >
        {cfg.label}
      </text>
      <rect x="20" y="43" width="24" height="4" rx="2" fill="#CBD5E1" />
    </svg>
  );
}

export function CapabilityCardGraphic({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg viewBox="0 0 180 120" className="w-36 h-24" fill="none" aria-hidden="true">
        <rect x="24" y="24" width="132" height="76" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="36" y="36" width="48" height="52" rx="6" fill="#E0F2FE" />
        <rect x="48" y="46" width="24" height="32" rx="4" fill="#0284C7" />
        <rect x="96" y="40" width="48" height="8" rx="4" fill="#162C3B" />
        <rect x="96" y="55" width="36" height="6" rx="3" fill="#94A3B8" />
        <rect x="96" y="68" width="42" height="14" rx="7" fill="#22B8CF" />
      </svg>
    );
  }
  if (index === 1) {
    return (
      <svg viewBox="0 0 180 120" className="w-36 h-24" fill="none" aria-hidden="true">
        <rect x="30" y="22" width="120" height="78" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <circle cx="64" cy="61" r="22" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="2.5" />
        <path d="M64 49V61L72 65" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="96" y="42" width="42" height="7" rx="3.5" fill="#162C3B" />
        <rect x="96" y="56" width="34" height="6" rx="3" fill="#CBD5E1" />
        <rect x="96" y="70" width="38" height="12" rx="6" fill="#10B981" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <svg viewBox="0 0 180 120" className="w-36 h-24" fill="none" aria-hidden="true">
        <rect x="28" y="20" width="54" height="80" rx="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
        <rect x="36" y="32" width="38" height="6" rx="3" fill="#0284C7" />
        <rect x="36" y="44" width="38" height="4" rx="2" fill="#CBD5E1" />
        <rect x="36" y="54" width="28" height="4" rx="2" fill="#CBD5E1" />
        <rect x="36" y="74" width="38" height="14" rx="4" fill="#E0F2FE" />
        <rect x="94" y="30" width="58" height="64" rx="8" fill="#162C3B" />
        <rect x="104" y="42" width="38" height="16" rx="4" fill="#22B8CF" />
        <rect x="104" y="66" width="16" height="14" rx="3" fill="#334155" />
        <rect x="126" y="66" width="16" height="14" rx="3" fill="#10B981" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 180 120" className="w-36 h-24" fill="none" aria-hidden="true">
      <rect x="24" y="22" width="132" height="78" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
      <rect x="40" y="66" width="16" height="22" rx="3" fill="#93C5FD" />
      <rect x="64" y="52" width="16" height="36" rx="3" fill="#38BDF8" />
      <rect x="88" y="40" width="16" height="48" rx="3" fill="#22B8CF" />
      <rect x="112" y="32" width="16" height="56" rx="3" fill="#162C3B" />
      <circle cx="136" cy="36" r="10" fill="#10B981" />
      <path d="M132 36L135 39L141 33" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

