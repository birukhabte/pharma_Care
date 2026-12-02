'use client';

import React, { useState, useEffect, useMemo } from 'react';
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

export default function SalesTrendChart({
  initialSalesData,
  externalLoading,
}: {
  initialSalesData?: Array<{ date: string; revenue: number; transactions?: number }> | null;
  externalLoading?: boolean;
}) {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [rawSalesData, setRawSalesData] = useState<Array<{ date: string; revenue: number; transactions?: number }>>(
    initialSalesData ?? []
  );
  const [loading, setLoading] = useState(externalLoading ?? !initialSalesData);
  const { t, locale } = useTranslation();

  const isControlled = initialSalesData !== undefined || externalLoading !== undefined;

  useEffect(() => {
    if (isControlled) {
      if (initialSalesData) {
        setRawSalesData(initialSalesData);
      }
      if (externalLoading !== undefined) {
        setLoading(externalLoading);
      }
      return;
    }
    loadSalesTrend();
  }, [isControlled, initialSalesData, externalLoading]);

  const loadSalesTrend = async () => {
    setLoading(true);
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 29);

      const response = await api.getSalesAnalytics({
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        groupBy: 'day',
      });

      setRawSalesData(response?.salesData || []);
    } catch {
      try {
        const fallback = await api.getSalesTrend();
        const trendData = fallback.trend || fallback || [];
        setRawSalesData(trendData);
      } catch (err) {
        console.error('Failed to load revenue trend:', err);
        setRawSalesData([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const monthlyPoints = useMemo<TrendPoint[]>(() => {
    return rawSalesData.map((d: any) => {
      if (d.day && !d.date) {
        return { day: d.day, revenue: Number(d.revenue) || 0, transactions: d.transactions || 0 };
      }
      const dt = new Date(`${String(d.date).split('T')[0]}T12:00:00`);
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
  }, [rawSalesData, locale]);

  const weeklyPoints = useMemo(() => monthlyPoints.slice(-7), [monthlyPoints]);
  const data = range === '7d' ? weeklyPoints : monthlyPoints;
  const { weeklyTotal, weeklyTxns } = useMemo(
    () => ({
      weeklyTotal: weeklyPoints.reduce((sum, p) => sum + p.revenue, 0),
      weeklyTxns: weeklyPoints.reduce((sum, p) => sum + (p.transactions || 0), 0),
    }),
    [weeklyPoints]
  );
  const { monthlyTotal, monthlyTxns } = useMemo(
    () => ({
      monthlyTotal: monthlyPoints.reduce((sum, p) => sum + p.revenue, 0),
      monthlyTxns: monthlyPoints.reduce((sum, p) => sum + (p.transactions || 0), 0),
    }),
    [monthlyPoints]
  );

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

      {/* Weekly & Monthly Summary Cards */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          type="button"
          onClick={() => setRange('7d')}
          className={`text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
            range === '7d'
              ? 'border-[#1B4353]/40 bg-[#F2F8FA]'
              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">{t('dashboard.salesTrend.weekly')} (7d)</span>
            <span className="text-[11px] text-slate-400 tabular-nums">{weeklyTxns} orders</span>
          </div>
          <p className="text-sm font-bold text-[#1B4353] mt-0.5 tabular-nums">
            {t('common.currency')} {weeklyTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </button>
        <button
          type="button"
          onClick={() => setRange('30d')}
          className={`text-left rounded-xl border px-3.5 py-2.5 transition-all cursor-pointer ${
            range === '30d'
              ? 'border-[#1B4353]/40 bg-[#F2F8FA]'
              : 'border-slate-200 bg-slate-50/60 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-500">{t('dashboard.salesTrend.monthly')} (30d)</span>
            <span className="text-[11px] text-slate-400 tabular-nums">{monthlyTxns} orders</span>
          </div>
          <p className="text-sm font-bold text-[#1B4353] mt-0.5 tabular-nums">
            {t('common.currency')} {monthlyTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </button>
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
