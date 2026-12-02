'use client';

import { useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import AppLayout from '@/components/AppLayout';
import DashboardMetrics, { DashboardMetricsData } from './components/DashboardMetrics';
import ExpiryAlertList from './components/ExpiryAlertList';
import { Bell, Users } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { api } from '@/lib/api';

const SalesTrendChart = dynamic(() => import('./components/SalesTrendChart'), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs h-full min-h-[360px] animate-pulse" />
  ),
});

const TopMedicinesChart = dynamic(() => import('./components/TopMedicinesChart'), {
  ssr: false,
  loading: () => (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs h-full min-h-[400px] animate-pulse" />
  ),
});

const InventoryPieChart = dynamic(() => import('./components/InventoryPieChart'), {
  ssr: false,
  loading: () => <div className="w-40 h-36 rounded-xl bg-slate-50 animate-pulse" />,
});

interface DashboardSummaryResponse {
  metrics?: DashboardMetricsData | null;
  inventoryByCategory?: { categories: Array<{ name: string; units: number; items: number }> } | null;
  expiryAlerts?: any[] | null;
  salesAnalytics?: { salesData: Array<{ date: string; revenue: number; transactions?: number }> } | null;
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const [userRole, setUserRole] = useState('');
  const [summary, setSummary] = useState<DashboardSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = localStorage.getItem('user');
    if (user) {
      try {
        const userData = JSON.parse(user);
        setUserRole(userData.role || '');
      } catch {
        // Ignore parse errors
      }
    }

    const cached = api.getCachedDashboardSummary();
    if (cached) {
      setSummary(cached);
      setLoading(false);
    }

    api
      .getDashboardSummary()
      .then((data) => {
        setSummary(data);
      })
      .catch((err) => {
        console.error('Failed to load dashboard summary:', err);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const canViewSales = ['admin', 'pharmacist', 'cashier'].includes(userRole);
  const canViewInventory = ['admin', 'pharmacist', 'inventory_manager'].includes(userRole);
  const canViewMetrics = ['admin', 'pharmacist'].includes(userRole);

  const metricsData = summary?.metrics ?? null;

  const pieData = useMemo(() => {
    const ordersCount = Number(metricsData?.totalOrders || 0);
    const lowStockCount = Number(metricsData?.lowStockItems || 0);
    return [
      { name: 'Orders Today', value: Math.max(ordersCount, 1), color: '#BACED8' },
      { name: 'Active Stock Alerts', value: Math.max(lowStockCount, 2), color: '#587D8E' },
    ];
  }, [metricsData?.totalOrders, metricsData?.lowStockItems]);

  return (
    <AppLayout>
      <div className="space-y-5">
        {/* Top Over View Card (matching reference design) */}
        {canViewMetrics && (
          <DashboardMetrics
            initialData={metricsData}
            externalLoading={loading && !metricsData}
          />
        )}

        {/* Main Bento Grid: Left 8 cols (Users + Pie + Revenue Trend), Right 4 cols (Top Medicines) */}
        {(canViewSales || canViewInventory) && (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
            <div className="xl:col-span-8 flex flex-col gap-5">
              {/* Middle Row: No of Users + Inventory Values Pie */}
              {canViewMetrics && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4 bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs flex flex-col justify-between">
                    <p className="text-sm font-semibold text-[#1B4353]">No of Users</p>
                    <div className="my-4">
                      <div className="w-11 h-11 rounded-xl bg-[#E4F2F5] text-[#1B4353] flex items-center justify-center mb-3">
                        <Users size={20} />
                      </div>
                      <p className="text-2xl font-bold text-[#1B4353] tabular-nums">
                        {metricsData?.totalEmployees ?? 0}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">Active Staff</p>
                    </div>
                  </div>

                  <div className="md:col-span-8 bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs">
                    <p className="text-sm font-semibold text-[#1B4353] mb-2">Inventory Values</p>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                      <div className="w-40 h-36 flex-shrink-0">
                        {loading && !metricsData ? (
                          <div className="w-40 h-36 rounded-xl bg-slate-50 animate-pulse" />
                        ) : (
                          <InventoryPieChart pieData={pieData} />
                        )}
                      </div>
                      <div className="space-y-2.5 text-xs">
                        {pieData.map((entry) => (
                          <div key={entry.name} className="flex items-center gap-2.5">
                            <span
                              className="w-4 h-4 rounded-sm flex-shrink-0"
                              style={{ backgroundColor: entry.color }}
                            />
                            <span className="text-slate-600 font-medium">{entry.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Revenue Trend Area Chart */}
              {canViewSales && (
                <div className="flex-1">
                  <SalesTrendChart
                    initialSalesData={summary?.salesAnalytics?.salesData ?? null}
                    externalLoading={loading && !summary?.salesAnalytics}
                  />
                </div>
              )}
            </div>

            {/* Right Tall Panel: Top Medicines by Sales */}
            <div className="xl:col-span-4">
              {canViewSales ? (
                <TopMedicinesChart
                  initialCategories={summary?.inventoryByCategory?.categories ?? null}
                  externalLoading={loading && !summary?.inventoryByCategory}
                />
              ) : (
                <ExpiryAlertList
                  initialAlerts={summary?.expiryAlerts ?? null}
                  externalLoading={loading && !summary?.expiryAlerts}
                />
              )}
            </div>
          </div>
        )}

        {/* Expiry / Low Stock Alerts Row */}
        {canViewSales && canViewInventory && (
          <ExpiryAlertList
            initialAlerts={summary?.expiryAlerts ?? null}
            externalLoading={loading && !summary?.expiryAlerts}
          />
        )}

        {/* Access Restricted Message */}
        {userRole && !canViewMetrics && !canViewSales && !canViewInventory && (
          <div className="bg-white rounded-2xl border border-[#D4E3EB] shadow-xs p-12 text-center">
            <div className="w-16 h-16 bg-[#E2EFF5] rounded-full flex items-center justify-center mx-auto mb-4">
              <Bell size={32} className="text-[#1B4353]" />
            </div>
            <h3 className="text-lg font-semibold text-[#1B4353] mb-2">
              {t('dashboard.limitedAccessTitle')}
            </h3>
            <p className="text-slate-500 max-w-md mx-auto">
              {t('dashboard.limitedAccessDescription')}
            </p>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
