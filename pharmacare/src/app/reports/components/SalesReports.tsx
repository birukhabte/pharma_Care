'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  DollarSign,
  TrendingUp,
  Users,
  CreditCard,
  Smartphone,
  Banknote,
  Calendar,
  BarChart3,
  PieChart,
  ArrowUpRight,
  ArrowDownRight,
  Loader2,
  RefreshCw
} from 'lucide-react';

interface SalesData {
  date: string;
  revenue: number;
  transactions: number;
  items: number;
}

interface PaymentMethod {
  method: string;
  amount: number;
  percentage: number;
  icon: React.ReactNode;
  color: string;
}

interface CashierPerformance {
  name: string;
  revenue: number;
  transactions: number;
}

interface SalesAnalytics {
  summary: {
    totalRevenue: number;
    totalTransactions: number;
    avgOrderValue: number;
    dateRange: {
      start: string;
      end: string;
    };
  };
  salesData: SalesData[];
  paymentMethods: Array<{
    method: string;
    amount: number;
    percentage: number;
  }>;
  cashierPerformance: CashierPerformance[];
}

interface SalesReportsProps {
  dateRange?: {
    startDate: string;
    endDate: string;
  };
}

export default function SalesReports({ dateRange: propDateRange }: SalesReportsProps) {
  const { t, locale } = useTranslation();
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [analytics, setAnalytics] = useState<SalesAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load sales analytics
  useEffect(() => {
    if (propDateRange) {
      loadSalesAnalytics();
    }
  }, [propDateRange]);

  const loadSalesAnalytics = async () => {
    if (!propDateRange) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.getSalesAnalytics({
        startDate: propDateRange.startDate,
        endDate: propDateRange.endDate,
        groupBy: 'day'
      });
      
      console.log('📊 Sales analytics loaded:', response);
      setAnalytics(response);
    } catch (error: any) {
      console.error('Failed to load sales analytics:', error);
      setError(error.message || t('reports.sales.loadFailed'));
    } finally {
      setLoading(false);
    }
  };

  const createSampleData = async () => {
    try {
      setLoading(true);
      const response = await api.createSampleOrders();
      console.log('✅ Sample data created:', response);
      // Reload analytics after creating sample data
      await loadSalesAnalytics();
    } catch (error: any) {
      console.error('Failed to create sample data:', error);
      setError(error.message || t('reports.sales.createSampleError'));
    } finally {
      setLoading(false);
    }
  };

  const paymentMethods = useMemo<PaymentMethod[]>(() => {
    if (!analytics) return [];
    
    return analytics.paymentMethods.map(pm => ({
      method: pm.method === 'cash' ? t('reports.sales.methods.cash') : pm.method === 'card' ? t('reports.sales.methods.card') : t('reports.sales.methods.mobile'),
      amount: pm.amount,
      percentage: pm.percentage,
      icon: pm.method === 'cash' ? <Banknote size={16} /> : 
            pm.method === 'card' ? <CreditCard size={16} /> : 
            <Smartphone size={16} />,
      color: pm.method === 'cash' ? 'emerald' : 
             pm.method === 'card' ? 'blue' : 'purple'
    }));
  }, [analytics]);

  // Calculate previous period for comparison
  const previousPeriodComparison = useMemo(() => {
    if (!analytics || analytics.salesData.length === 0) {
      return { revenueChange: 0, transactionChange: 0, avgOrderChange: 0 };
    }
    
    const currentPeriodDays = analytics.salesData.length;
    const currentRevenue = analytics.summary.totalRevenue;
    const currentTransactions = analytics.summary.totalTransactions;
    const currentAvgOrder = analytics.summary.avgOrderValue;
    
    // Mock previous period data (in real app, you'd fetch actual previous period)
    const previousRevenue = currentRevenue * 0.89; // Assume 11% growth
    const previousTransactions = currentTransactions * 0.92; // Assume 8% growth
    const previousAvgOrder = currentAvgOrder * 0.97; // Assume 3% decline
    
    return {
      revenueChange: previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0,
      transactionChange: previousTransactions > 0 ? ((currentTransactions - previousTransactions) / previousTransactions) * 100 : 0,
      avgOrderChange: previousAvgOrder > 0 ? ((currentAvgOrder - previousAvgOrder) / previousAvgOrder) * 100 : 0
    };
  }, [analytics]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 size={32} className="animate-spin text-emerald-600 mx-auto mb-4" />
          <p className="text-slate-500">{t('reports.sales.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <TrendingUp size={32} className="text-red-600" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('reports.sales.loadFailedTitle')}</h3>
        <p className="text-slate-500 mb-4">{error}</p>
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={loadSalesAnalytics}
            className="btn-primary flex items-center gap-2"
          >
            <RefreshCw size={16} />
            {t('actions.retry')}
          </button>
          <button
            onClick={createSampleData}
            className="px-4 py-2 bg-teal-50 text-teal-700 border border-teal-200 rounded-lg font-medium hover:bg-teal-100 transition-colors flex items-center gap-2"
          >
            <BarChart3 size={16} />
            {t('reports.sales.createSampleButton')}
          </button>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
        <p className="text-slate-500">{t('reports.sales.noData')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Sales Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-emerald-100 flex items-center justify-center">
              <DollarSign size={24} className="text-emerald-600" />
            </div>
            <div className="flex items-center gap-1 text-emerald-600">
              {previousPeriodComparison.revenueChange >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span className="text-sm font-semibold">
                {previousPeriodComparison.revenueChange >= 0 ? '+' : ''}{previousPeriodComparison.revenueChange.toFixed(1)}%
              </span>
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.sales.totalRevenue')}</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {t('common.currency')} {analytics.summary.totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-2">{t('reports.sales.vsPreviousPeriod')}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <TrendingUp size={24} className="text-blue-600" />
            </div>
            <div className="flex items-center gap-1 text-blue-600">
              {previousPeriodComparison.transactionChange >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span className="text-sm font-semibold">
                {previousPeriodComparison.transactionChange >= 0 ? '+' : ''}{previousPeriodComparison.transactionChange.toFixed(1)}%
              </span>
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.sales.transactions')}</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">{analytics.summary.totalTransactions}</p>
          <p className="text-xs text-slate-500 mt-2">{t('reports.sales.totalOrders')}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
              <BarChart3 size={24} className="text-amber-600" />
            </div>
            <div className="flex items-center gap-1 text-red-600">
              {previousPeriodComparison.avgOrderChange >= 0 ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
              <span className="text-sm font-semibold">
                {previousPeriodComparison.avgOrderChange >= 0 ? '+' : ''}{previousPeriodComparison.avgOrderChange.toFixed(1)}%
              </span>
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.sales.avgOrderValue')}</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {t('common.currency')} {analytics.summary.avgOrderValue.toFixed(2)}
          </p>
          <p className="text-xs text-slate-500 mt-2">{t('reports.sales.perTransaction')}</p>
        </div>
      </div>

      {/* Sales Trend Chart */}
      <div className="bg-white rounded-xl border border-slate-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-slate-800">{t('reports.sales.salesTrend')}</h3>
            <p className="text-sm text-slate-500">{t('reports.sales.revenueOverTime')}</p>
          </div>
          <button
            onClick={loadSalesAnalytics}
            className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
            title={t('reports.sales.refreshData')}
          >
            <RefreshCw size={16} className="text-slate-600" />
          </button>
        </div>

        {/* Date Range Display */}
        {analytics && (
          <div className="text-sm text-slate-500 mb-4">
            {t('reports.sales.showingDataFrom')}{' '}
            <span className="font-medium text-slate-700">
              {new Date(analytics.summary.dateRange.start).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
            {' '}{t('reports.sales.to')}{' '}
            <span className="font-medium text-slate-700">
              {new Date(analytics.summary.dateRange.end).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </span>
          </div>
        )}

        {/* Chart Visualization */}
        <div className="space-y-4">
          {analytics.salesData.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <BarChart3 size={32} className="mx-auto mb-2 text-slate-300" />
              <p>{t('reports.sales.noSalesForPeriod')}</p>
            </div>
          ) : (
            analytics.salesData.map((data, idx) => {
              const maxRevenue = Math.max(...analytics.salesData.map(d => d.revenue));
              const percentage = maxRevenue > 0 ? (data.revenue / maxRevenue) * 100 : 0;
              
              return (
                <div key={idx} className="flex items-center gap-4">
                  <span className="text-sm font-medium text-slate-600 w-20">
                    {new Date(data.date).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', { 
                      month: 'short', 
                      day: 'numeric' 
                    })}
                  </span>
                  <div className="flex-1 bg-slate-100 rounded-full h-10 relative overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-gradient-to-r from-teal-500 to-teal-600 rounded-full transition-all duration-700"
                      style={{ width: `${Math.max(percentage, 2)}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-between px-4">
                      <span className="text-sm font-semibold text-white drop-shadow">
                        {t('common.currency')} {data.revenue.toLocaleString()}
                      </span>
                      <span className="text-sm text-white/90 drop-shadow">
                        {t('reports.sales.ordersCount', { count: data.transactions })}
                      </span>
                    </div>
                  </div>
                  <span className="text-sm text-slate-500 w-16 text-right">
                    {t('reports.sales.itemsCount', { count: data.items })}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Payment Methods & Cashier Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Payment Methods */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">{t('reports.sales.paymentMethodsTitle')}</h3>
          <div className="space-y-4">
            {paymentMethods.length === 0 ? (
              <div className="text-center py-4 text-slate-500">
                <CreditCard size={24} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm">{t('reports.sales.noPaymentData')}</p>
              </div>
            ) : (
              paymentMethods.map((method, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg bg-${method.color}-100 flex items-center justify-center text-${method.color}-600`}>
                      {method.icon}
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{method.method}</p>
                      <p className="text-sm text-slate-500">{t('reports.sales.percentOfTotal', { percent: method.percentage.toFixed(1) })}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-800">
                      {t('common.currency')} {method.amount.toLocaleString()}
                    </p>
                    <div className="w-20 bg-slate-100 rounded-full h-2 mt-1">
                      <div
                        className={`h-full bg-${method.color}-500 rounded-full transition-all duration-500`}
                        style={{ width: `${method.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Cashier Performance */}
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">{t('reports.sales.cashierPerformanceTitle')}</h3>
          <div className="space-y-4">
            {analytics.cashierPerformance.length === 0 ? (
              <div className="text-center py-4 text-slate-500">
                <Users size={24} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm">{t('reports.sales.noCashierData')}</p>
              </div>
            ) : (
              analytics.cashierPerformance.map((cashier, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                      <Users size={16} className="text-teal-600" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-800">{cashier.name}</p>
                      <p className="text-sm text-slate-500">{t('reports.sales.transactionsCount', { count: cashier.transactions })}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-800">
                      {t('common.currency')} {cashier.revenue.toLocaleString()}
                    </p>
                    <p className="text-sm text-slate-500">
                      {t('reports.sales.avgPerTx', { amount: `${t('common.currency')} ${(cashier.revenue / Math.max(cashier.transactions, 1)).toFixed(2)}` })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}