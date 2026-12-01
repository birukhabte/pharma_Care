'use client';

import React, { useState, useCallback } from 'react';
import AppLayout from '@/components/AppLayout';
import SalesReports from './components/SalesReports';
import InventoryReports from './components/InventoryReports';
import ExpiryReports from './components/ExpiryReports';
import { useTranslation } from '@/i18n';
import {
  FileText,
  Download,
  Calendar,
  DollarSign,
  Package,
  Users,
  RefreshCw,
  FileSpreadsheet,
  Printer,
  Mail,
  ChevronDown,
  Clock,
  ShoppingCart,
  Shield,
  TrendingUp as ProfitIcon
} from 'lucide-react';

// Types
type DateRange = '7d' | '30d' | '90d' | 'custom';
type ReportType = 'sales' | 'inventory' | 'expiry' | 'purchase' | 'staff' | 'profit' | 'audit';
type ExportFormat = 'pdf' | 'excel' | 'csv';

export default function ReportsPage() {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [showCustomDatePicker, setShowCustomDatePicker] = useState(false);
  const [reportType, setReportType] = useState<ReportType>('sales');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  const handleDateRangeChange = (range: DateRange) => {
    setDateRange(range);
    if (range === 'custom') {
      setShowCustomDatePicker(true);
      // Set default custom dates
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - 7);
      setCustomStartDate(start.toISOString().split('T')[0]);
      setCustomEndDate(end.toISOString().split('T')[0]);
    } else {
      setShowCustomDatePicker(false);
    }
  };

  const applyCustomDateRange = () => {
    if (customStartDate && customEndDate) {
      setShowCustomDatePicker(false);
    }
  };

  const handleExport = useCallback(async (format: ExportFormat) => {
    setIsGenerating(true);
    setShowExportMenu(false);
    
    // Simulate export generation
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // In production, this would trigger actual export logic
    console.log(`Exporting ${reportType} report as ${format}`);
    
    setIsGenerating(false);
  }, [reportType]);

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const renderReportContent = () => {
    // Calculate date range for child components
    const getDateRange = () => {
      if (dateRange === 'custom' && customStartDate && customEndDate) {
        return { startDate: customStartDate, endDate: customEndDate };
      }
      
      const endDate = new Date();
      const startDate = new Date();
      
      switch (dateRange) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
      }
      
      return {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0]
      };
    };

    const dateRangeData = getDateRange();

    switch (reportType) {
      case 'sales':
        return <SalesReports dateRange={dateRangeData} />;
      case 'inventory':
        return <InventoryReports />;
      case 'expiry':
        return <ExpiryReports />;
      case 'purchase':
        return <PurchaseReports />;
      case 'staff':
        return <StaffReports />;
      case 'profit':
        return <ProfitReports />;
      case 'audit':
        return <AuditReports />;
      default:
        return <SalesReports dateRange={dateRangeData} />;
    }
  };

  // Placeholder components for other report types
  const PurchaseReports = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
      <ShoppingCart size={48} className="text-slate-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('reports.purchaseSection.title')}</h3>
      <p className="text-slate-500 mb-4">{t('reports.purchaseSection.subtitle')}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.purchaseSection.totalPurchases')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">{t('common.currency')} 45,280</p>
          <p className="text-sm text-slate-500">{t('reports.purchaseSection.thisMonth')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.purchaseSection.activeSuppliers')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">12</p>
          <p className="text-sm text-slate-500">{t('reports.purchaseSection.suppliersLabel')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.purchaseSection.pendingOrders')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">8</p>
          <p className="text-sm text-slate-500">{t('reports.purchaseSection.ordersLabel')}</p>
        </div>
      </div>
    </div>
  );

  const StaffReports = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
      <Users size={48} className="text-slate-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('reports.staffSection.title')}</h3>
      <p className="text-slate-500 mb-4">{t('reports.staffSection.subtitle')}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.staffSection.activeStaff')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">8</p>
          <p className="text-sm text-slate-500">{t('reports.staffSection.pharmacistsCashiers')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.staffSection.topPerformer')}</h4>
          <p className="text-lg font-bold text-slate-800 mt-2">Sarah Ahmed</p>
          <p className="text-sm text-slate-500">{t('reports.staffSection.salesAmount', { amount: `${t('common.currency')} 12,450` })}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.staffSection.avgPerformance')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">94%</p>
          <p className="text-sm text-slate-500">{t('reports.staffSection.efficiencyScore')}</p>
        </div>
      </div>
    </div>
  );

  const ProfitReports = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
      <ProfitIcon size={48} className="text-slate-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('reports.profitSection.title')}</h3>
      <p className="text-slate-500 mb-4">{t('reports.profitSection.subtitle')}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-emerald-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.profitSection.grossProfit')}</h4>
          <p className="text-2xl font-bold text-emerald-600 mt-2">{t('common.currency')} 18,920</p>
          <p className="text-sm text-slate-500">{t('reports.profitSection.margin42')}</p>
        </div>
        <div className="bg-blue-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.profitSection.netProfit')}</h4>
          <p className="text-2xl font-bold text-blue-600 mt-2">{t('common.currency')} 12,680</p>
          <p className="text-sm text-slate-500">{t('reports.profitSection.margin28')}</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.profitSection.operatingCosts')}</h4>
          <p className="text-2xl font-bold text-amber-600 mt-2">{t('common.currency')} 6,240</p>
          <p className="text-sm text-slate-500">{t('reports.profitSection.revenue14')}</p>
        </div>
      </div>
    </div>
  );

  const AuditReports = () => (
    <div className="bg-white rounded-xl border border-slate-200 p-8 text-center">
      <Shield size={48} className="text-slate-400 mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('reports.auditSection.title')}</h3>
      <p className="text-slate-500 mb-4">{t('reports.auditSection.subtitle')}</p>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.auditSection.loginSessions')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">156</p>
          <p className="text-sm text-slate-500">{t('reports.auditSection.thisWeek')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.auditSection.dataChanges')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">89</p>
          <p className="text-sm text-slate-500">{t('reports.auditSection.recordsModified')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800">{t('reports.auditSection.securityEvents')}</h4>
          <p className="text-2xl font-bold text-slate-800 mt-2">0</p>
          <p className="text-sm text-slate-500">{t('reports.auditSection.noIssues')}</p>
        </div>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <div className="p-1 sm:p-4 lg:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('reports.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t('reports.subtitle')}
            </p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="btn-secondary flex items-center gap-2 text-sm"
            >
              <Printer size={16} />
              {t('reports.print')}
            </button>
            
            <div className="relative">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                disabled={isGenerating}
                className="btn-primary flex items-center gap-2 text-sm"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw size={16} className="animate-spin" />
                    {t('reports.generating')}
                  </>
                ) : (
                  <>
                    <Download size={16} />
                    {t('reports.export')}
                    <ChevronDown size={14} />
                  </>
                )}
              </button>
              
              {showExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowExportMenu(false)}
                  />
                  <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-slate-200 rounded-xl shadow-modal z-20 py-2">
                    <button
                      onClick={() => handleExport('pdf')}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                    >
                      <FileText size={16} className="text-red-600" />
                      {t('reports.exportPdf')}
                    </button>
                    <button
                      onClick={() => handleExport('excel')}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                    >
                      <FileSpreadsheet size={16} className="text-emerald-600" />
                      {t('reports.exportExcel')}
                    </button>
                    <button
                      onClick={() => handleExport('csv')}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                    >
                      <FileText size={16} className="text-blue-600" />
                      {t('reports.exportCsv')}
                    </button>
                    <div className="border-t border-slate-100 my-2" />
                    <button
                      onClick={() => {/* Email report functionality */}}
                      className="w-full px-4 py-2 text-left text-sm hover:bg-slate-50 flex items-center gap-2"
                    >
                      <Mail size={16} className="text-slate-600" />
                      {t('reports.emailReport')}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Report Type Navigation */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { value: 'sales', label: t('reports.types.sales.label'), icon: <DollarSign size={14} />, desc: t('reports.types.sales.desc') },
              { value: 'inventory', label: t('reports.types.inventory.label'), icon: <Package size={14} />, desc: t('reports.types.inventory.desc') },
              { value: 'expiry', label: t('reports.types.expiry.label'), icon: <Clock size={14} />, desc: t('reports.types.expiry.desc') },
              { value: 'purchase', label: t('reports.types.purchase.label'), icon: <ShoppingCart size={14} />, desc: t('reports.types.purchase.desc') },
              { value: 'staff', label: t('reports.types.staff.label'), icon: <Users size={14} />, desc: t('reports.types.staff.desc') },
              { value: 'profit', label: t('reports.types.profit.label'), icon: <ProfitIcon size={14} />, desc: t('reports.types.profit.desc') },
              { value: 'audit', label: t('reports.types.audit.label'), icon: <Shield size={14} />, desc: t('reports.types.audit.desc') }
            ].map((type) => (
              <button
                key={type.value}
                onClick={() => setReportType(type.value as ReportType)}
                className={`px-4 py-3 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${
                  reportType === type.value
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {type.icon}
                <div className="text-left">
                  <div className="font-medium">{type.label}</div>
                  <div className="text-xs opacity-75">{type.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-slate-400" />
                <span className="text-sm font-medium text-slate-600">{t('reports.period')}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { value: '7d', label: t('reports.ranges.7d') },
                  { value: '30d', label: t('reports.ranges.30d') },
                  { value: '90d', label: t('reports.ranges.90d') },
                  { value: 'custom', label: t('reports.ranges.custom') }
                ].map((range) => (
                  <button
                    key={range.value}
                    onClick={() => handleDateRangeChange(range.value as DateRange)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      dateRange === range.value
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Date Range Picker */}
            {showCustomDatePicker && (
              <div className="flex flex-wrap items-end gap-3 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex-1 w-full sm:min-w-[200px]">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('reports.startDate')}
                  </label>
                  <input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    max={customEndDate || new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div className="flex-1 w-full sm:min-w-[200px]">
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    {t('reports.endDate')}
                  </label>
                  <input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    min={customStartDate}
                    max={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  onClick={applyCustomDateRange}
                  disabled={!customStartDate || !customEndDate}
                  className="px-6 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('reports.apply')}
                </button>
                <button
                  onClick={() => {
                    setShowCustomDatePicker(false);
                    setDateRange('7d');
                  }}
                  className="px-6 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300 transition-colors"
                >
                  {t('actions.cancel')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Report Content */}
        {renderReportContent()}
      </div>
    </AppLayout>
  );
}