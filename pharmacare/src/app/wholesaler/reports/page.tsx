'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';
import { api } from '@/lib/api';

const REPORT_TYPES = [
  { id: 'daily-sales', label: 'Daily Sales Report' },
  { id: 'monthly-sales', label: 'Monthly Sales Report' },
  { id: 'product-sales', label: 'Product Sales Report' },
  { id: 'customer-purchases', label: 'Pharmacy Customer Purchase Report' },
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'stock-movements', label: 'Stock Movement Report' },
  { id: 'expiry', label: 'Expiry Report' },
  { id: 'low-stock', label: 'Low-Stock Report' },
  { id: 'purchases', label: 'Purchase Report' },
  { id: 'suppliers', label: 'Supplier Report' },
  { id: 'outstanding-payments', label: 'Outstanding Payment Report' },
  { id: 'profit-loss', label: 'Profit & Loss Report' },
  { id: 'returns', label: 'Returns Report' },
  { id: 'delivery-performance', label: 'Delivery Performance Report' },
];

export default function WholesalerReportsPage() {
  const [reportType, setReportType] = useState('daily-sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const loadReport = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const res = await api.get(`/wholesaler/reports/${reportType}${qs.toString() ? `?${qs}` : ''}`);
      setRows(res.rows || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [reportType]);

  const flatRows = rows.map((r) => {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(r)) {
      if (k === '__v') continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = (v as any).name || (v as any).orderNumber || (v as any).businessName || JSON.stringify(v);
      } else if (Array.isArray(v)) {
        out[k] = `${v.length} items`;
      } else {
        out[k] = v;
      }
    }
    return out;
  });

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(flatRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, reportType);
    XLSX.writeFile(wb, `wholesaler-${reportType}.xlsx`);
  };

  const exportPdf = () => {
    const doc = new jsPDF();
    doc.text(`PharmaLink Wholesale Report: ${reportType}`, 14, 15);
    const headers = flatRows[0] ? Object.keys(flatRows[0]) : [];
    const body = flatRows.map((r) => headers.map((h) => String(r[h] ?? '')));
    autoTable(doc, { head: [headers], body, startY: 22 });
    doc.save(`wholesaler-${reportType}.pdf`);
  };

  const columns = flatRows[0] ? Object.keys(flatRows[0]) : [];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <BarChart3 className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesale Reports & Analytics</h1>
            <p className="text-sm text-slate-500">14 real-time operational, inventory, sales, and financial reports with Excel & PDF export</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={exportExcel} disabled={!flatRows.length} className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
            <Download size={14} /> Excel
          </button>
          <button onClick={exportPdf} disabled={!flatRows.length} className="px-3.5 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
            <Download size={14} /> PDF
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4 flex flex-wrap gap-3 items-center">
        <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="px-3.5 py-2 rounded-xl border border-[#D4E3EB] bg-white text-sm font-medium">
          {REPORT_TYPES.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
        <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <button onClick={loadReport} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer">Run Report</button>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-400">Generating report...</div>
        ) : flatRows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">No records found for this report & date range.</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                {columns.map((c) => <th key={c} className="text-left px-4 py-3">{c}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flatRows.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((c) => <td key={c} className="px-4 py-3 text-xs">{String(row[c] ?? '-')}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

