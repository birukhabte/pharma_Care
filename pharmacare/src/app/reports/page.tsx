'use client';

import React, { useState, useCallback, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import SalesReports from './components/SalesReports';
import InventoryReports from './components/InventoryReports';
import ExpiryReports from './components/ExpiryReports';
import { api } from '@/lib/api';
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

interface DateRangeProps {
  dateRange: { startDate: string; endDate: string };
}

function inDateRange(dateStr: string | undefined, range: { startDate: string; endDate: string }) {
  if (!dateStr) return false;
  const d = new Date(dateStr).getTime();
  if (Number.isNaN(d)) return false;
  const start = new Date(`${range.startDate}T00:00:00`).getTime();
  const end = new Date(`${range.endDate}T23:59:59.999`).getTime();
  return d >= start && d <= end;
}

function PurchaseReports({ dateRange }: DateRangeProps) {
  const { t } = useTranslation();
  const [orders, setOrders] = useState<any[]>([]);
  const [activeSuppliers, setActiveSuppliers] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.getPurchaseOrders(), api.getSuppliers()])
      .then(([poRes, supRes]) => {
        if (!active) return;
        const pos = poRes?.purchaseOrders || (Array.isArray(poRes) ? poRes : []);
        const sups = supRes?.suppliers || (Array.isArray(supRes) ? supRes : []);
        setOrders(pos.filter((po: any) => inDateRange(po.orderDate || po.createdAt, dateRange)));
        setActiveSuppliers(sups.filter((s: any) => s.status === 'active').length);
      })
      .catch((err) => console.error('Failed to load purchase report:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dateRange.startDate, dateRange.endDate]);

  const totalPurchases = orders.reduce((sum, po) => sum + Number(po.totalAmount || 0), 0);
  const pendingOrders = orders.filter((po) => po.status !== 'received' && po.status !== 'cancelled').length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <ShoppingCart size={24} className="text-emerald-600" />
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.purchaseSection.title')}</h3>
          <p className="text-sm text-slate-500">{t('reports.purchaseSection.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.purchaseSection.totalPurchases')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {t('common.currency')} {totalPurchases.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{orders.length} purchase order(s)</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.purchaseSection.activeSuppliers')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{activeSuppliers}</p>
          <p className="text-xs text-slate-500 mt-1">{t('reports.purchaseSection.suppliersLabel')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.purchaseSection.pendingOrders')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{pendingOrders}</p>
          <p className="text-xs text-slate-500 mt-1">{t('reports.purchaseSection.ordersLabel')}</p>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-100 rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-4 py-2.5">PO #</th>
              <th className="text-left px-4 py-2.5">Supplier</th>
              <th className="text-left px-4 py-2.5">Items</th>
              <th className="text-right px-4 py-2.5">Total</th>
              <th className="text-left px-4 py-2.5">Status</th>
              <th className="text-left px-4 py-2.5">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Loading purchase orders...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">No purchase orders in selected period.</td></tr>
            ) : (
              orders.map((po) => (
                <tr key={po._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">{po.orderNumber || po._id?.slice(-6)}</td>
                  <td className="px-4 py-2.5 text-slate-700">{po.supplierId?.name || 'Supplier'}</td>
                  <td className="px-4 py-2.5 text-slate-600">{po.items?.length || 0}</td>
                  <td className="px-4 py-2.5 text-right font-medium text-slate-800">
                    {t('common.currency')} {Number(po.totalAmount || 0).toFixed(2)}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                      {po.status}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">
                    {new Date(po.orderDate || po.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StaffReports({ dateRange }: DateRangeProps) {
  const { t } = useTranslation();
  const [users, setUsers] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.getUsers(),
      api.getOrders({ status: 'completed', startDate: dateRange.startDate, endDate: dateRange.endDate }),
    ])
      .then(([usersRes, ordersRes]) => {
        if (!active) return;
        setUsers(usersRes?.users || (Array.isArray(usersRes) ? usersRes : []));
        setOrders(ordersRes?.orders || (Array.isArray(ordersRes) ? ordersRes : []));
      })
      .catch((err) => console.error('Failed to load staff report:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dateRange.startDate, dateRange.endDate]);

  const activeStaffCount = users.filter((u) => u.status === 'active').length;
  const staffMap = new Map<string, { name: string; role: string; orders: number; totalSales: number }>();
  for (const u of users) {
    staffMap.set(u.fullName || u.email, {
      name: u.fullName || u.email,
      role: u.role || 'staff',
      orders: 0,
      totalSales: 0,
    });
  }
  for (const o of orders) {
    const name = o.completedByName || o.preparedByName || 'Staff';
    const existing = staffMap.get(name) || { name, role: o.preparedByRole || 'staff', orders: 0, totalSales: 0 };
    existing.orders += 1;
    existing.totalSales += Number(o.totalAmount || 0);
    staffMap.set(name, existing);
  }
  const staffRows = Array.from(staffMap.values()).sort((a, b) => b.totalSales - a.totalSales);
  const topPerformer = staffRows[0];
  const totalSales = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Users size={24} className="text-emerald-600" />
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.staffSection.title')}</h3>
          <p className="text-sm text-slate-500">{t('reports.staffSection.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.staffSection.activeStaff')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{activeStaffCount}</p>
          <p className="text-xs text-slate-500 mt-1">{t('reports.staffSection.pharmacistsCashiers')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.staffSection.topPerformer')}</h4>
          <p className="text-lg font-bold text-slate-900 mt-1">{topPerformer?.name || 'N/A'}</p>
          <p className="text-xs text-slate-500 mt-1">
            {t('common.currency')} {(topPerformer?.totalSales || 0).toFixed(2)} ({topPerformer?.orders || 0} orders)
          </p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">Completed Sales</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {t('common.currency')} {totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{orders.length} completed order(s)</p>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-100 rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-4 py-2.5">Staff Member</th>
              <th className="text-left px-4 py-2.5">Role</th>
              <th className="text-right px-4 py-2.5">Orders</th>
              <th className="text-right px-4 py-2.5">Total Sales</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">Loading staff performance...</td></tr>
            ) : staffRows.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No staff data found.</td></tr>
            ) : (
              staffRows.map((row) => (
                <tr key={row.name} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-medium text-slate-800">{row.name}</td>
                  <td className="px-4 py-2.5 text-slate-600 capitalize">{row.role}</td>
                  <td className="px-4 py-2.5 text-right text-slate-700">{row.orders}</td>
                  <td className="px-4 py-2.5 text-right font-semibold text-slate-800">
                    {t('common.currency')} {row.totalSales.toFixed(2)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ProfitReports({ dateRange }: DateRangeProps) {
  const { t } = useTranslation();
  const [stats, setStats] = useState({
    revenue: 0,
    cogs: 0,
    tax: 0,
    grossProfit: 0,
    netProfit: 0,
    grossMargin: 0,
    netMargin: 0,
    orderCount: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      api.getOrders({ status: 'completed', startDate: dateRange.startDate, endDate: dateRange.endDate }),
      api.getMedicines(),
      api.getProducts(),
    ])
      .then(([ordersRes, medsRes, prodsRes]) => {
        if (!active) return;
        const orders = ordersRes?.orders || (Array.isArray(ordersRes) ? ordersRes : []);
        const meds = medsRes?.medicines || (Array.isArray(medsRes) ? medsRes : []);
        const prods = prodsRes?.products || (Array.isArray(prodsRes) ? prodsRes : []);

        const costMap = new Map<string, number>();
        for (const m of meds) {
          const cost = Number(m.costPrice || 0) > 0 ? Number(m.costPrice) : Number(m.unitPrice || 0) * 0.7;
          costMap.set(String(m._id || m.id), cost);
        }
        for (const p of prods) {
          const cost = Number(p.costPrice || 0) > 0 ? Number(p.costPrice) : Number(p.unitPrice || p.price || 0) * 0.7;
          costMap.set(String(p._id || p.id), cost);
        }

        let revenue = 0;
        let cogs = 0;
        let tax = 0;
        for (const o of orders) {
          revenue += Number(o.totalAmount || 0);
          tax += Number(o.taxAmount || 0);
          for (const item of o.items || []) {
            const qty = Number(item.quantity || 0);
            const itemCost = costMap.get(String(item.medicineId || item.productId)) ?? Number(item.unitPrice || 0) * 0.7;
            cogs += qty * itemCost;
          }
        }

        const grossProfit = revenue - cogs;
        const netProfit = revenue - cogs - tax;
        const grossMargin = revenue > 0 ? (grossProfit / revenue) * 100 : 0;
        const netMargin = revenue > 0 ? (netProfit / revenue) * 100 : 0;

        setStats({
          revenue,
          cogs,
          tax,
          grossProfit,
          netProfit,
          grossMargin,
          netMargin,
          orderCount: orders.length,
        });
      })
      .catch((err) => console.error('Failed to load profit report:', err))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dateRange.startDate, dateRange.endDate]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <ProfitIcon size={24} className="text-emerald-600" />
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.profitSection.title')}</h3>
          <p className="text-sm text-slate-500">
            {loading ? 'Calculating financial summary...' : `Based on ${stats.orderCount} completed order(s)`}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">Total Revenue</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {t('common.currency')} {stats.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.orderCount} orders</p>
        </div>
        <div className="bg-emerald-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800 text-sm">{t('reports.profitSection.grossProfit')}</h4>
          <p className="text-2xl font-bold text-emerald-600 mt-1">
            {t('common.currency')} {stats.grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.grossMargin.toFixed(1)}% gross margin</p>
        </div>
        <div className="bg-blue-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800 text-sm">{t('reports.profitSection.netProfit')}</h4>
          <p className="text-2xl font-bold text-blue-600 mt-1">
            {t('common.currency')} {stats.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">{stats.netMargin.toFixed(1)}% net margin</p>
        </div>
        <div className="bg-amber-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-800 text-sm">COGS &amp; Tax</h4>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {t('common.currency')} {(stats.cogs + stats.tax).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Cost: {stats.cogs.toFixed(2)} • Tax: {stats.tax.toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}

function AuditReports({ dateRange }: DateRangeProps) {
  const { t } = useTranslation();
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/audit-logs?startDate=${encodeURIComponent(dateRange.startDate)}&endDate=${encodeURIComponent(dateRange.endDate)}&limit=50`)
      .then((res) => {
        if (!active) return;
        const list = res?.logs || (Array.isArray(res) ? res : []);
        setLogs(list);
        setTotal(res?.total ?? list.length);
      })
      .catch((err) => {
        console.error('Failed to load audit logs:', err);
        if (active) { setLogs([]); setTotal(0); }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dateRange.startDate, dateRange.endDate]);

  const loginEvents = logs.filter((l) => String(l.action || '').toUpperCase().includes('LOGIN')).length;
  const dataChanges = logs.filter((l) => !String(l.action || '').toUpperCase().includes('LOGIN')).length;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Shield size={24} className="text-emerald-600" />
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.auditSection.title')}</h3>
          <p className="text-sm text-slate-500">{t('reports.auditSection.subtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.auditSection.loginSessions')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{loginEvents}</p>
          <p className="text-xs text-slate-500 mt-1">In selected period</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">{t('reports.auditSection.dataChanges')}</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{dataChanges}</p>
          <p className="text-xs text-slate-500 mt-1">{t('reports.auditSection.recordsModified')}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-4">
          <h4 className="font-medium text-slate-700 text-sm">Total Logged Events</h4>
          <p className="text-2xl font-bold text-slate-900 mt-1">{total}</p>
          <p className="text-xs text-slate-500 mt-1">Recorded audit entries</p>
        </div>
      </div>

      <div className="overflow-x-auto border border-slate-100 rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="text-left px-4 py-2.5">Timestamp</th>
              <th className="text-left px-4 py-2.5">User</th>
              <th className="text-left px-4 py-2.5">Action</th>
              <th className="text-left px-4 py-2.5">Entity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">Loading audit logs...</td></tr>
            ) : logs.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-6 text-center text-slate-400">No audit logs in selected period.</td></tr>
            ) : (
              logs.map((log) => (
                <tr key={log._id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 text-xs text-slate-500">
                    {new Date(log.timestamp || log.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800">{log.userId?.fullName || log.userEmail || 'System'}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{log.action}</td>
                  <td className="px-4 py-2.5 text-slate-600">{log.entity || log.resource || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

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
        return <PurchaseReports dateRange={dateRangeData} />;
      case 'staff':
        return <StaffReports dateRange={dateRangeData} />;
      case 'profit':
        return <ProfitReports dateRange={dateRangeData} />;
      case 'audit':
        return <AuditReports dateRange={dateRangeData} />;
      default:
        return <SalesReports dateRange={dateRangeData} />;
    }
  };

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