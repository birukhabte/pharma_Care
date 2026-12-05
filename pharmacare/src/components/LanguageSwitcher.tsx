'use client';

import React from 'react';
import { Languages } from 'lucide-react';
import { useTranslation, Locale } from '@/i18n';

interface LanguageSwitcherProps {
  variant?: 'topbar' | 'light';
  className?: string;
}

export default function LanguageSwitcher({
  variant = 'light',
  className = '',
}: LanguageSwitcherProps) {
  const { locale, setLocale, t } = useTranslation();

  const options: Array<{ code: Locale; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'am', label: 'አማርኛ' },
  ];

  if (variant === 'topbar') {
    return (
      <div
        className={`inline-flex items-center gap-1 bg-white/15 border border-white/20 rounded-lg p-0.5 ${className}`}
        role="group"
        aria-label={t('language.switchTo')}
      >
        <Languages size={14} className="text-white/90 ml-1.5 mr-0.5 hidden sm:block flex-shrink-0" />
        {options.map((opt) => {
          const active = locale === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code)}
              className={`px-2 py-1 rounded-md text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-white text-[#0066CC] shadow-sm font-semibold'
                  : 'text-white/90 hover:bg-white/15'
              }`}
              aria-pressed={active}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg p-0.5 shadow-xs ${className}`}
      role="group"
      aria-label={t('language.switchTo')}
    >
      <Languages size={14} className="text-slate-500 dark:text-slate-400 ml-1.5 mr-0.5 hidden sm:block flex-shrink-0" />
      {options.map((opt) => {
        const active = locale === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => setLocale(opt.code)}
            className={`px-2 sm:px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
              active
                ? 'bg-[#0066CC] text-white shadow-xs font-semibold'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            aria-pressed={active}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

