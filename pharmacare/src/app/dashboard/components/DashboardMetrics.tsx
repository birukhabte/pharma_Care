'use client';

import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  DollarSign,
  AlertTriangle,
  Clock,
  ClipboardList,
  Users,
  Bell,
  TrendingUp,
  TrendingDown,
  Minus,
} from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  trend?: { value: string; direction: 'up' | 'down' | 'neutral'; label: string };
  icon: React.ReactNode;
  variant: 'primary' | 'danger' | 'warning' | 'info' | 'indigo' | 'default';
}

function MetricCard({ title, value, subtitle, trend, icon, variant }: MetricCardProps) {
  const isHero = variant === 'primary';

  const topAccent: Record<MetricCardProps['variant'], string> = {
    primary: '',
    danger: 'bg-red-500',
    warning: 'bg-amber-500',
    info: 'bg-[#0066CC]',
    indigo: 'bg-indigo-500',
    default: 'bg-slate-400',
  };

  const iconContainer: Record<MetricCardProps['variant'], string> = {
    primary: 'bg-white/15 text-white border border-white/20',
    danger: 'bg-red-50 text-red-600 border border-red-100',
    warning: 'bg-amber-50 text-amber-600 border border-amber-100',
    info: 'bg-blue-50 text-[#0066CC] border border-blue-100',
    indigo: 'bg-indigo-50 text-indigo-600 border border-indigo-100',
    default: 'bg-slate-100 text-slate-700 border border-slate-200/70',
  };

  const valueColor: Record<MetricCardProps['variant'], string> = {
    primary: 'text-white',
    danger: 'text-slate-900',
    warning: 'text-slate-900',
    info: 'text-slate-900',
    indigo: 'text-slate-900',
    default: 'text-slate-900',
  };

  const trendBadge = (direction: 'up' | 'down' | 'neutral') => {
    if (isHero) return 'bg-white/15 text-white border border-white/20';
    if (direction === 'up') return 'bg-emerald-50 text-emerald-700 border border-emerald-200/70';
    if (direction === 'down') return 'bg-red-50 text-red-700 border border-red-200/70';
    return 'bg-slate-100 text-slate-600 border border-slate-200/70';
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl cursor-pointer transition-all duration-200 hover:-translate-y-0.5 ${
        isHero
          ? 'text-white shadow-[0_12px_30px_-10px_rgba(0,102,204,0.45)]'
          : 'bg-white border border-slate-200/90 shadow-xs hover:shadow-md'
      }`}
      style={
        isHero
          ? { background: 'linear-gradient(135deg, #0066CC 0%, #00448A 65%, #002D5C 100%)' }
          : undefined
      }
    >
      {/* Top accent bar for non-hero cards */}
      {!isHero && <div className={`h-1 w-full ${topAccent[variant]}`} />}

      {/* Subtle decorative radial highlight for hero card */}
      {isHero && (
        <div
          className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/10 blur-2xl pointer-events-none"
          aria-hidden="true"
        />
      )}

      <div className="p-5 flex flex-col justify-between gap-4 h-full">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`text-xs font-semibold uppercase tracking-wider ${
                isHero ? 'text-blue-100' : 'text-slate-500'
              }`}
            >
              {title}
            </p>
            <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums ${valueColor[variant]}`}>
              {value}
            </p>
          </div>

          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconContainer[variant]}`}
          >
            {icon}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-black/5">
          <p className={`text-xs truncate ${isHero ? 'text-blue-100/90' : 'text-slate-500'}`}>
            {subtitle}
          </p>

          {trend && (
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold flex-shrink-0 ${trendBadge(
                trend.direction
              )}`}
              title={trend.label}
            >
              {trend.direction === 'up' ? (
                <TrendingUp size={11} />
              ) : trend.direction === 'down' ? (
                <TrendingDown size={11} />
              ) : (
                <Minus size={11} />
              )}
              <span>{trend.value}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DashboardMetrics() {
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardMetrics();
      setMetrics(data);
    } catch {
      toast.error(t('dashboard.metrics.loadFailed'));
      setMetrics({
        todayRevenue: '0.00',
        todayRevenueChange: 0,
        totalOrders: 0,
        lowStockItems: 0,
        lowStockItemsChange: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, index) => (
          <div
            key={index}
            className={`relative overflow-hidden rounded-2xl p-5 border min-h-[132px] ${
              index === 0
                ? 'bg-[#0066CC]/15 border-blue-200'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
            <div className="flex items-start justify-between mb-4">
              <div className="space-y-2">
                <div className="h-3 w-24 bg-slate-200 rounded" />
                <div className="h-7 w-32 bg-slate-200 rounded" />
              </div>
              <div className="w-10 h-10 rounded-xl bg-slate-200" />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="h-3 w-28 bg-slate-200 rounded" />
              <div className="h-4 w-14 bg-slate-200 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  const revenueChange = parseFloat(metrics?.todayRevenueChange || 0);
  const ordersChange = parseFloat(metrics?.totalOrdersChange || 0);
  const lowStockChange = Number(metrics?.lowStockItemsChange || 0);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <MetricCard
        title={t('dashboard.metrics.todayRevenue')}
        value={`${t('common.currency')} ${parseFloat(metrics?.todayRevenue || 0).toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`}
        subtitle={t('dashboard.metrics.todayRevenueSub')}
        trend={{
          value: `${revenueChange > 0 ? '+' : ''}${revenueChange.toFixed(1)}%`,
          direction: revenueChange > 0 ? 'up' : revenueChange < 0 ? 'down' : 'neutral',
          label: t('dashboard.metrics.vsYesterday'),
        }}
        icon={<DollarSign size={20} />}
        variant="primary"
      />

      <MetricCard
        title={t('dashboard.metrics.ordersToday')}
        value={String(metrics?.totalOrders || 0)}
        subtitle={t('dashboard.metrics.ordersTodaySub')}
        trend={{
          value: `${ordersChange > 0 ? '+' : ''}${ordersChange.toFixed(1)}%`,
          direction: ordersChange > 0 ? 'up' : ordersChange < 0 ? 'down' : 'neutral',
          label: t('dashboard.metrics.vsYesterday'),
        }}
        icon={<ClipboardList size={20} />}
        variant="info"
      />

      <MetricCard
        title={t('dashboard.metrics.lowStockAlerts')}
        value={String(metrics?.lowStockItems || 0)}
        subtitle={t('dashboard.metrics.lowStockAlertsSub')}
        trend={{
          value: `${lowStockChange > 0 ? '+' : ''}${lowStockChange}`,
          direction: lowStockChange > 0 ? 'down' : 'neutral',
          label: t('dashboard.metrics.vsYesterday'),
        }}
        icon={<AlertTriangle size={20} />}
        variant="danger"
      />

      <MetricCard
        title={t('dashboard.metrics.expiringThisMonth')}
        value={String(metrics?.expiringThisMonth || 0)}
        subtitle={t('dashboard.metrics.expiringThisMonthSub')}
        trend={{
          value: t('dashboard.metrics.criticalCount', { count: metrics?.expiringCritical || 0 }),
          direction: (metrics?.expiringCritical || 0) > 0 ? 'down' : 'neutral',
          label: t('dashboard.metrics.expiringWithin7Days'),
        }}
        icon={<Clock size={20} />}
        variant="warning"
      />

      <MetricCard
        title={t('dashboard.metrics.totalEmployees')}
        value={String(metrics?.totalEmployees || 0)}
        subtitle={t('dashboard.metrics.totalEmployeesSub')}
        icon={<Users size={20} />}
        variant="indigo"
      />

      <MetricCard
        title={t('dashboard.metrics.recentNotifications')}
        value={String(metrics?.recentNotifications || 0)}
        subtitle={t('dashboard.metrics.recentNotificationsSub')}
        trend={{
          value: t('dashboard.metrics.urgentCount', { count: metrics?.urgentNotifications || 0 }),
          direction: (metrics?.urgentNotifications || 0) > 0 ? 'down' : 'neutral',
          label: t('dashboard.metrics.requiresAttention'),
        }}
        icon={<Bell size={20} />}
        variant="default"
      />
    </div>
  );
}
