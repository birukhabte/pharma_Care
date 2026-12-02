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
} from 'lucide-react';

export interface DashboardMetricsData {
  todayRevenue?: string | number;
  todayRevenueChange?: number;
  totalOrders?: number;
  lowStockItems?: number;
  expiringThisMonth?: number;
  expiringCritical?: number;
  totalEmployees?: number;
  recentNotifications?: number;
}

interface OverviewStatProps {
  value: string;
  label: string;
  icon: React.ReactNode;
  iconBg: string;
  highlight?: boolean;
}

function OverviewStat({ value, label, icon, iconBg, highlight }: OverviewStatProps) {
  return (
    <div
      className={`rounded-xl border px-4 py-3.5 flex items-center gap-3.5 transition-all hover:shadow-xs cursor-pointer ${
        highlight
          ? 'bg-[#FDF8F6] border-[#E8C5BD]'
          : 'bg-[#FAFBFD] border-[#DCE8EE]'
      }`}
    >
      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xl font-bold text-[#1B4353] tabular-nums leading-tight truncate">
          {value}
        </p>
        <p className="text-xs font-medium text-slate-500 mt-0.5 truncate">{label}</p>
      </div>
    </div>
  );
}

export default function DashboardMetrics({
  onMetricsLoaded,
  initialData,
  externalLoading,
}: {
  onMetricsLoaded?: (data: DashboardMetricsData) => void;
  initialData?: DashboardMetricsData | null;
  externalLoading?: boolean;
}) {
  const { t } = useTranslation();
  const [metrics, setMetrics] = useState<DashboardMetricsData | null>(initialData ?? null);
  const [loading, setLoading] = useState(externalLoading ?? !initialData);

  const isControlled = initialData !== undefined || externalLoading !== undefined;

  useEffect(() => {
    if (isControlled) {
      if (initialData !== undefined) {
        setMetrics(initialData);
      }
      if (externalLoading !== undefined) {
        setLoading(externalLoading);
      }
      return;
    }
    loadMetrics();
  }, [isControlled, initialData, externalLoading]);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardMetrics();
      setMetrics(data);
      onMetricsLoaded?.(data);
    } catch {
      toast.error(t('dashboard.metrics.loadFailed'));
      const fallback = {
        todayRevenue: '0.00',
        totalOrders: 0,
        lowStockItems: 0,
        expiringThisMonth: 0,
        totalEmployees: 0,
      };
      setMetrics(fallback);
      onMetricsLoaded?.(fallback);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs">
      <h2 className="text-base font-semibold text-[#1B4353] mb-4">{t('dashboard.metrics.overview')}</h2>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-[74px] rounded-xl border border-[#DCE8EE] bg-slate-50 animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <OverviewStat
            value={`Br ${parseFloat(String(metrics?.todayRevenue || 0)).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`}
            label={t('dashboard.metrics.todayRevenue')}
            icon={<DollarSign size={20} />}
            iconBg="bg-[#E4F2F5] text-[#1B4353]"
          />
          <OverviewStat
            value={String(metrics?.totalOrders || 0)}
            label={t('dashboard.metrics.ordersToday')}
            icon={<ClipboardList size={20} />}
            iconBg="bg-[#E3F5EC] text-[#1B4353]"
          />
          <OverviewStat
            value={String(metrics?.lowStockItems || 0)}
            label={t('dashboard.metrics.lowStockAlerts')}
            icon={<AlertTriangle size={20} />}
            iconBg="bg-[#E3F5EC] text-[#1B4353]"
          />
          <OverviewStat
            value={String(metrics?.expiringThisMonth || 0)}
            label={t('dashboard.metrics.expiringThisMonth')}
            icon={<Clock size={20} />}
            iconBg="bg-[#FDECE8] text-[#B45309]"
            highlight
          />
        </div>
      )}
    </div>
  );
}
