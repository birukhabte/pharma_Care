'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import AppLayout from '@/components/AppLayout';
import TablePagination from '@/components/ui/TablePagination';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import {
  REPORT_DEFINITIONS,
  ReportId,
  DatePreset,
  computeDatePresetRange,
  fmtMoney,
} from './reportConfig';
import { exportReportToPDF, exportReportToExcel, ExportSummaryItem } from './utils/exportReport';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  Printer,
  Calendar,
  Search,
  RefreshCw,
  FileText,
  FileSpreadsheet,
  Plus,
  X,
  Filter,
} from 'lucide-react';

interface FilterMetadata {
  medicines: Array<{ id: string; name: string; category: string }>;
  categories: string[];
  suppliers: Array<{ id: string; name: string; status: string }>;
  employees: Array<{ id: string; name: string; role: string }>;
}

function formatDateCell(d: string | undefined) {
  if (!d) return '-';
  const parsed = new Date(d);
  if (Number.isNaN(parsed.getTime())) return '-';
  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: '2-digit' });
}

function formatPaymentMethodLabel(method: string) {
  if (method === 'card') return 'Bank / Card';
  if (method === 'mobile') return 'Telebirr / Mobile';
  if (method === 'cash') return 'Cash';
  return method;
}

function buildViewData(reportId: ReportId, data: any): {
  kpis: ExportSummaryItem[];
  rows: Array<Record<string, any>>;
  chartData: Array<{ label: string; value: number }>;
  chartTitle: string;
  chartType: 'area' | 'bar';
} {
  if (!data) return { kpis: [], rows: [], chartData: [], chartTitle: '', chartType: 'bar' };
  const s = data.summary || {};

  switch (reportId) {
    case 'profit-loss': {
      const rows = (data.breakdown || []).map((b: any) => ({
        ...b,
        amountFmt: fmtMoney(b.amount),
      }));
      return {
        kpis: [
          { label: 'Net Sales', value: fmtMoney(s.netSales) },
          { label: 'Cost of Medicines Sold', value: fmtMoney(s.cogs) },
          { label: 'Gross Profit', value: `${fmtMoney(s.grossProfit)} (${Number(s.grossMargin || 0).toFixed(1)}%)` },
          { label: 'Operating Expenses', value: fmtMoney(s.operatingExpenses) },
          { label: 'Net Profit', value: `${fmtMoney(s.netProfit)} (${Number(s.netMargin || 0).toFixed(1)}%)` },
          { label: 'Tax Collected', value: fmtMoney(s.taxCollected) },
        ],
        rows,
        chartData: [
          { label: 'Net Sales', value: Number(s.netSales || 0) },
          { label: 'COGS', value: Number(s.cogs || 0) },
          { label: 'Gross Profit', value: Number(s.grossProfit || 0) },
          { label: 'Expenses', value: Number(s.operatingExpenses || 0) },
          { label: 'Net Profit', value: Number(s.netProfit || 0) },
        ],
        chartTitle: 'Profit & Loss Breakdown',
        chartType: 'bar',
      };
    }

    case 'sales': {
      const rows = (data.rows || []).map((r: any) => ({
        ...r,
        subtotalFmt: fmtMoney(r.subtotal),
        discountFmt: fmtMoney(r.discount),
        taxFmt: fmtMoney(r.tax),
        totalFmt: fmtMoney(r.total),
        paymentMethod: formatPaymentMethodLabel(r.paymentMethod),
        dateFmt: formatDateCell(r.date),
      }));
      return {
        kpis: [
          { label: 'Gross Sales', value: fmtMoney(s.grossSales) },
          { label: 'Discounts', value: fmtMoney(s.discounts) },
          { label: 'Returns', value: fmtMoney(s.returns) },
          { label: 'Net Sales (Ex-Tax)', value: fmtMoney(s.netSales) },
          { label: 'Tax Collected', value: fmtMoney(s.taxCollected) },
          { label: 'Total Revenue', value: fmtMoney(s.totalRevenue) },
        ],
        rows,
        chartData: (data.trend || []).map((t: any) => ({ label: t.date, value: Number(t.revenue || 0) })),
        chartTitle: 'Daily Revenue Trend',
        chartType: 'area',
      };
    }

    case 'inventory': {
      const rows = (data.items || []).map((it: any) => ({
        ...it,
        costValueFmt: fmtMoney(it.costValue),
        retailValueFmt: fmtMoney(it.retailValue),
      }));
      return {
        kpis: [
          { label: 'Total SKUs', value: String(s.totalItems || 0) },
          { label: 'In Stock', value: String(s.inStockCount || 0) },
          { label: 'Low Stock', value: String(s.lowStockCount || 0) },
          { label: 'Out of Stock', value: String(s.outOfStockCount || 0) },
          { label: 'Cost Valuation', value: fmtMoney(s.totalCostValuation) },
          { label: 'Retail Valuation', value: fmtMoney(s.totalRetailValuation) },
        ],
        rows,
        chartData: rows.slice(0, 10).map((r: any) => ({ label: r.name, value: Number(r.retailValue || 0) })),
        chartTitle: 'Top Items by Stock Value',
        chartType: 'bar',
      };
    }

    case 'expiry': {
      const rows = (data.items || []).map((it: any) => ({
        ...it,
        expiryDateFmt: formatDateCell(it.expiryDate),
        costValueFmt: fmtMoney(it.costValue),
      }));
      return {
        kpis: [
          { label: 'Tracked Items', value: String(s.totalTracked || 0) },
          { label: 'Expired', value: String(s.expiredCount || 0) },
          { label: 'Expiring <= 30d', value: String(s.expiring30Count || 0) },
          { label: 'Expiring <= 90d', value: String(s.expiring90Count || 0) },
          { label: 'At-Risk Cost Value', value: fmtMoney(s.atRiskValue) },
        ],
        rows,
        chartData: [
          { label: 'Expired', value: Number(s.expiredCount || 0) },
          { label: '<= 30 Days', value: Number(s.expiring30Count || 0) },
          { label: '<= 90 Days', value: Number(s.expiring90Count || 0) },
        ],
        chartTitle: 'Expiry Risk Distribution',
        chartType: 'bar',
      };
    }

    case 'purchases': {
      const rows = (data.rows || []).map((r: any) => ({
        ...r,
        totalAmountFmt: fmtMoney(r.totalAmount),
        paidAmountFmt: fmtMoney(r.paidAmount),
        balanceFmt: fmtMoney(r.balance),
        dateFmt: formatDateCell(r.orderDate),
      }));
      return {
        kpis: [
          { label: 'Purchase Orders', value: String(s.totalOrders || 0) },
          { label: 'Total Purchased', value: fmtMoney(s.totalPurchased) },
          { label: 'Received Value', value: fmtMoney(s.receivedValue) },
          { label: 'Pending Value', value: fmtMoney(s.pendingValue) },
          { label: 'Outstanding Payables', value: fmtMoney(s.outstandingPayables) },
        ],
        rows,
        chartData: rows.slice(0, 10).map((r: any) => ({ label: r.orderNumber, value: Number(r.totalAmount || 0) })),
        chartTitle: 'Purchase Orders Value',
        chartType: 'bar',
      };
    }

    case 'payments': {
      const rows = (data.rows || []).map((r: any) => ({
        ...r,
        paymentMethod: formatPaymentMethodLabel(r.paymentMethod),
        totalFmt: fmtMoney(r.total),
        amountReceivedFmt: fmtMoney(r.amountReceived),
        changeFmt: fmtMoney(r.change),
        dateFmt: formatDateCell(r.date),
      }));
      return {
        kpis: [
          { label: 'Total Collected', value: fmtMoney(s.totalCollected) },
          { label: 'Cash', value: fmtMoney(s.cashTotal) },
          { label: 'Bank / Card', value: fmtMoney(s.cardTotal) },
          { label: 'Telebirr / Mobile', value: fmtMoney(s.mobileTotal) },
          { label: 'Outstanding Balances', value: fmtMoney(s.outstandingPayments) },
          { label: 'Refunds', value: `${fmtMoney(s.refundsTotal)} (${s.refundedCount || 0})` },
        ],
        rows,
        chartData: (data.breakdown || []).map((b: any) => ({
          label: formatPaymentMethodLabel(b.method),
          value: Number(b.amount || 0),
        })),
        chartTitle: 'Collections by Payment Method',
        chartType: 'bar',
      };
    }
  }
}

export default function ReportsPage() {
  const [activeReport, setActiveReport] = useState<ReportId>('profit-loss');
  const [datePreset, setDatePreset] = useState<DatePreset>('month');
  const initialRange = useMemo(() => computeDatePresetRange('month'), []);
  const [startDate, setStartDate] = useState(initialRange.startDate);
  const [endDate, setEndDate] = useState(initialRange.endDate);

  const [medicineId, setMedicineId] = useState('all');
  const [category, setCategory] = useState('all');
  const [supplier, setSupplier] = useState('all');
  const [employeeId, setEmployeeId] = useState('all');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [status, setStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [filtersMeta, setFiltersMeta] = useState<FilterMetadata>({
    medicines: [],
    categories: [],
    suppliers: [],
    employees: [],
  });

  const [reportData, setReportData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Record Expense modal (available on Profit & Loss)
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    title: '',
    category: 'rent',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
    reference: '',
  });

  useEffect(() => {
    api.getReportFilters()
      .then((res) => setFiltersMeta(res))
      .catch((err) => console.error('Failed to load report filters:', err));
  }, []);

  const handlePresetChange = (preset: DatePreset) => {
    setDatePreset(preset);
    if (preset !== 'custom') {
      const range = computeDatePresetRange(preset);
      setStartDate(range.startDate);
      setEndDate(range.endDate);
    }
  };

  const fetchActiveReport = useCallback(async () => {
    setLoading(true);
    try {
      const tzOffsetMinutes = new Date().getTimezoneOffset();
      const res = await api.getReport(activeReport, {
        startDate,
        endDate,
        tzOffsetMinutes,
        medicineId,
        category,
        supplier,
        employeeId,
        paymentMethod,
        status,
      });
      setReportData(res);
      setCurrentPage(1);
    } catch (err: any) {
      console.error('Report fetch error:', err);
      toast.error(err?.message || 'Failed to load report');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  }, [activeReport, startDate, endDate, medicineId, category, supplier, employeeId, paymentMethod, status]);

  useEffect(() => {
    fetchActiveReport();
  }, [fetchActiveReport]);

  const activeDef = useMemo(
    () => REPORT_DEFINITIONS.find((d) => d.id === activeReport) || REPORT_DEFINITIONS[0],
    [activeReport]
  );

  const view = useMemo(() => buildViewData(activeReport, reportData), [activeReport, reportData]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return view.rows;
    return view.rows.filter((row) =>
      activeDef.columns.some((col) => String(row[col.key] ?? '').toLowerCase().includes(q))
    );
  }, [view.rows, searchQuery, activeDef.columns]);

  const paginatedRows = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredRows.slice(start, start + pageSize);
  }, [filteredRows, currentPage, pageSize]);

  const handleExportPDF = () => {
    exportReportToPDF(
      activeDef.title,
      `Period: ${startDate} to ${endDate}`,
      view.kpis,
      activeDef.columns,
      filteredRows,
      `${activeDef.id}-${startDate}-to-${endDate}`
    );
    toast.success('PDF exported');
  };

  const handleExportExcel = () => {
    exportReportToExcel(
      activeDef.title,
      view.kpis,
      activeDef.columns,
      filteredRows,
      `${activeDef.id}-${startDate}-to-${endDate}`
    );
    toast.success('Excel exported');
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingExpense(true);
    try {
      await api.createExpense({
        ...expenseForm,
        amount: Number(expenseForm.amount),
      });
      toast.success('Expense recorded');
      setShowExpenseModal(false);
      setExpenseForm({
        title: '',
        category: 'rent',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'cash',
        reference: '',
      });
      fetchActiveReport();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to record expense');
    } finally {
      setSavingExpense(false);
    }
  };

  return (
    <AppLayout>
      <div className="p-2 sm:p-4 lg:p-6 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reports &amp; Financial Analytics</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Profit &amp; Loss, Sales, Inventory, Expiry, Purchases &amp; Payments
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {activeReport === 'profit-loss' && (
              <button
                type="button"
                onClick={() => setShowExpenseModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-[#1B4353] text-white hover:bg-[#153542]"
              >
                <Plus size={15} />
                Add Expense
              </button>
            )}
            <button
              type="button"
              onClick={handleExportPDF}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <FileText size={15} className="text-red-600" />
              PDF
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <FileSpreadsheet size={15} className="text-emerald-600" />
              Excel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <Printer size={15} />
              Print
            </button>
            <button
              type="button"
              onClick={fetchActiveReport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </div>

        {/* 6 Mandatory Reports Navigation */}
        <div className="bg-white rounded-xl border border-slate-200 p-3 print:hidden">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {REPORT_DEFINITIONS.map((rep, idx) => (
              <button
                key={rep.id}
                type="button"
                onClick={() => setActiveReport(rep.id)}
                className={`px-3 py-2.5 rounded-lg text-left transition-colors ${
                  activeReport === rep.id
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">{idx + 1}. {rep.title}</div>
                <div className={`text-[11px] truncate mt-0.5 ${activeReport === rep.id ? 'text-emerald-50' : 'text-slate-400'}`}>
                  {rep.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Unified Filters Bar */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <Calendar size={16} className="text-slate-400" />
            <span className="text-xs font-semibold text-slate-600 mr-1">Date Range:</span>
            {(
              [
                { id: 'today', label: 'Today' },
                { id: 'yesterday', label: 'Yesterday' },
                { id: 'week', label: 'This Week' },
                { id: 'month', label: 'This Month' },
                { id: 'year', label: 'This Year' },
                { id: 'custom', label: 'Custom' },
              ] as Array<{ id: DatePreset; label: string }>
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handlePresetChange(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  datePreset === p.id
                    ? 'bg-[#1B4353] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}

            <div className="flex items-center gap-2 ml-auto">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setDatePreset('custom');
                  setStartDate(e.target.value);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setDatePreset('custom');
                  setEndDate(e.target.value);
                }}
                className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs text-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2.5 pt-2 border-t border-slate-100">
            <div className="relative lg:col-span-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search table rows..."
                className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            <select
              value={medicineId}
              onChange={(e) => setMedicineId(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Medicines</option>
              {filtersMeta.medicines.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Categories</option>
              {filtersMeta.categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <select
              value={supplier}
              onChange={(e) => setSupplier(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Suppliers</option>
              {filtersMeta.suppliers.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>

            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
            >
              <option value="all">All Employees</option>
              {filtersMeta.employees.map((emp) => (
                <option key={emp.id} value={emp.name}>{emp.name}</option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-1/2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="all">All Payments</option>
                <option value="cash">Cash</option>
                <option value="card">Bank / Card</option>
                <option value="mobile">Telebirr / Mobile</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-1/2 px-2 py-1.5 border border-slate-200 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="all">All Status</option>
                <option value="completed">Completed</option>
                <option value="pending">Pending</option>
                <option value="returned">Returned</option>
                <option value="cancelled">Cancelled</option>
                <option value="received">Received</option>
                <option value="in-stock">In Stock</option>
                <option value="low-stock">Low Stock</option>
                <option value="out-of-stock">Out of Stock</option>
                <option value="expired">Expired</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Report Title & KPI Cards */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{activeDef.title}</h2>
              <p className="text-xs text-slate-500">
                {activeDef.description} • {startDate} to {endDate}
              </p>
            </div>
            <span className="text-xs text-slate-500 flex items-center gap-1">
              <Filter size={12} /> {filteredRows.length} record(s)
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {view.kpis.map((kpi) => (
              <div key={kpi.label} className="bg-white rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{kpi.label}</p>
                <p className="text-lg font-bold text-slate-900 mt-1 tabular-nums">{kpi.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Chart */}
        {view.chartData.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-semibold text-slate-800 mb-4">{view.chartTitle}</h3>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {view.chartType === 'area' ? (
                  <AreaChart data={view.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" stroke="#059669" fill="#d1fae5" strokeWidth={2} />
                  </AreaChart>
                ) : (
                  <BarChart data={view.chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" fill="#1B4353" radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Detailed Data Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {activeDef.columns.map((col) => (
                    <th
                      key={col.key}
                      className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider"
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={activeDef.columns.length} className="px-4 py-10 text-center text-slate-400">
                      <RefreshCw size={18} className="animate-spin inline-block mr-2" />
                      Loading {activeDef.title}...
                    </td>
                  </tr>
                ) : paginatedRows.length === 0 ? (
                  <tr>
                    <td colSpan={activeDef.columns.length} className="px-4 py-10 text-center text-slate-400">
                      No records found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, idx) => (
                    <tr key={row.id || idx} className="hover:bg-slate-50">
                      {activeDef.columns.map((col) => (
                        <td key={col.key} className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                          {String(row[col.key] ?? '-')}
                        </td>
                      ))}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {!loading && filteredRows.length > 0 && (
            <TablePagination
              currentPage={currentPage}
              totalItems={filteredRows.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          )}
        </div>
      </div>

      {/* Add Expense Modal */}
      {showExpenseModal && (
        <div className="fixed inset-0 bg-slate-950/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h3 className="text-base font-bold text-slate-900">Record Operating Expense</h3>
              <button
                type="button"
                onClick={() => setShowExpenseModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateExpense} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={expenseForm.title}
                  onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
                  placeholder="e.g. Monthly Shop Rent"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="rent">Rent</option>
                    <option value="utilities">Utilities</option>
                    <option value="salaries">Salaries</option>
                    <option value="supplies">Supplies</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="marketing">Marketing</option>
                    <option value="taxes_fees">Taxes &amp; Fees</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Amount (ETB) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Payment Method</label>
                  <select
                    value={expenseForm.paymentMethod}
                    onChange={(e) => setExpenseForm({ ...expenseForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white"
                  >
                    <option value="cash">Cash</option>
                    <option value="card">Bank / Card</option>
                    <option value="mobile">Telebirr / Mobile</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Reference</label>
                <input
                  type="text"
                  value={expenseForm.reference}
                  onChange={(e) => setExpenseForm({ ...expenseForm, reference: e.target.value })}
                  placeholder="Invoice or receipt #"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingExpense}
                  className="px-4 py-2 text-xs font-semibold bg-[#1B4353] text-white rounded-lg hover:bg-[#153542] disabled:opacity-50"
                >
                  {savingExpense ? 'Saving...' : 'Save Expense'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
