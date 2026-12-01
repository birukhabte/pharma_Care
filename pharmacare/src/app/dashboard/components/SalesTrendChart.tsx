'use client';

import React, { useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';

interface TrendPoint {
  day: string;
  revenue: number;
  transactions?: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  const { t } = useTranslation();
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-lg p-3 min-w-[150px]">
      <p className="text-xs font-semibold text-slate-600 mb-1.5">{label}</p>
      {payload.map((p, i) => (
        <div key={`tooltip-item-${i}`} className="flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500">{t('dashboard.salesTrend.revenueLabel')}</span>
          <span className="text-xs font-bold text-[#0066CC] font-mono tabular-nums">
            {Number(p.value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {t('common.currency')}
          </span>
        </div>
      ))}
    </div>
  );
}

export default function SalesTrendChart() {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [data, setData] = useState<TrendPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, locale } = useTranslation();

  useEffect(() => {
    loadSalesTrend();
  }, [range, locale]);

  const loadSalesTrend = async () => {
    setLoading(true);
    try {
      const days = range === '7d' ? 7 : 30;
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - (days - 1));

      const response = await api.getSalesAnalytics({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        groupBy: 'day',
      });

      const salesData = response?.salesData || [];
      const formatted: TrendPoint[] = salesData.map((d: { date: string; revenue: number; transactions?: number }) => {
        const dt = new Date(`${d.date.split('T')[0]}T12:00:00`);
        const label = dt.toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', {
          month: 'short',
          day: 'numeric',
        });
        return {
          day: label,
          revenue: Number(d.revenue) || 0,
          transactions: d.transactions || 0,
        };
      });
      setData(formatted);
    } catch {
      try {
        const fallback = await api.getSalesTrend();
        const trendData = fallback.trend || fallback || [];
        setData(trendData);
      } catch (err) {
        console.error('Failed to load revenue trend:', err);
        setData([]);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs h-full flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-[#1B4353]">{t('dashboard.salesTrend.title')}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {range === '7d' ? t('dashboard.salesTrend.last7Days') : t('dashboard.salesTrend.last30Days')}
          </p>
        </div>
        <div className="flex bg-[#E2EFF5] p-0.5 rounded-lg gap-0.5">
          {([
            { id: '7d', label: t('dashboard.salesTrend.weekly') },
            { id: '30d', label: t('dashboard.salesTrend.monthly') },
          ] as const).map((r) => (
            <button
              key={`range-${r.id}`}
              type="button"
              onClick={() => setRange(r.id)}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all duration-150 cursor-pointer ${
                range === r.id
                  ? 'bg-[#1B4353] text-white shadow-xs'
                  : 'text-[#1B4353] hover:bg-white/60'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-[220px] flex items-center justify-center text-xs text-slate-400">
          {t('dashboard.salesTrend.loading')}
        </div>
      ) : data.length === 0 ? (
        <div className="h-[220px] flex items-center justify-center text-xs text-slate-400">
          {t('dashboard.salesTrend.noData')}
        </div>
      ) : (
        <div className="flex-1 min-h-[220px]">
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueGradientSlate" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#587D8E" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#587D8E" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2EFF5" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                minTickGap={16}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
                width={52}
                tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`)}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#1B4353"
                strokeWidth={2.2}
                fill="url(#revenueGradientSlate)"
                dot={false}
                activeDot={{ r: 4, fill: '#1B4353', stroke: '#ffffff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
