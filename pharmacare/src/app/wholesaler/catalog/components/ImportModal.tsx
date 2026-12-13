'use client';

import React, { useState } from 'react';
import { X, Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImported: () => void;
}

export default function ImportModal({ open, onClose, onImported }: ImportModalProps) {
  const [validRows, setValidRows] = useState<any[]>([]);
  const [invalidRows, setInvalidRows] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const downloadTemplate = () => {
    const sample = [
      {
        Medicine: 'Paracetamol',
        SKU: 'SKU-PARA-BOX',
        Barcode: '1234567890',
        Unit: 'Box',
        Price: 150,
        MOQ: 5,
        EFDA: 'EFDA-REG-001',
        EFDAExpiry: '2028-12-31',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Template');
    XLSX.writeFile(wb, 'wholesale-catalog-template.xlsx');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf);
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(sheet);
      const res = await api.post('/wholesaler/catalog/products/import-preview', { rows });
      setValidRows(res.validRows || []);
      setInvalidRows(res.invalidRows || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to parse Excel file');
    }
  };

  const importValid = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      const res = await api.post('/wholesaler/catalog/products/bulk-import', { items: validRows });
      toast.success(`Imported ${res.created} products (skipped ${res.skipped})`);
      onImported();
      if (invalidRows.length === 0) onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const downloadErrorReport = () => {
    const ws = XLSX.utils.json_to_sheet(invalidRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ImportErrors');
    XLSX.writeFile(wb, 'wholesale-import-errors.xlsx');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#D4E3EB] w-full max-w-3xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2EFF5] flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Import Wholesale Products</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 p-4 rounded-xl border border-[#D4E3EB]">
            <button type="button" onClick={downloadTemplate} className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Download size={14} /> Download Excel Template
            </button>
            <label className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Upload size={14} /> Upload Excel (.xlsx)
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {(validRows.length > 0 || invalidRows.length > 0) && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="text-emerald-700 inline-flex items-center gap-1"><CheckCircle2 size={14} /> {validRows.length} Valid</span>
                <span className="text-rose-700 inline-flex items-center gap-1"><AlertCircle size={14} /> {invalidRows.length} Invalid</span>
              </div>
              <div className="border border-[#D4E3EB] rounded-xl overflow-x-auto max-h-64">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="px-3 py-2 text-left">Row</th>
                      <th className="px-3 py-2 text-left">Medicine</th>
                      <th className="px-3 py-2 text-left">SKU</th>
                      <th className="px-3 py-2 text-left">Status</th>
                      <th className="px-3 py-2 text-left">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {validRows.map((r, i) => (
                      <tr key={`v-${i}`}>
                        <td className="px-3 py-2">{r.rowNumber}</td>
                        <td className="px-3 py-2">{r.medicineName}</td>
                        <td className="px-3 py-2 font-mono">{r.sku}</td>
                        <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Valid</span></td>
                        <td className="px-3 py-2 text-slate-500">{r.wholesalePrice} ETB / {r.unitOfMeasurement}</td>
                      </tr>
                    ))}
                    {invalidRows.map((r, i) => (
                      <tr key={`inv-${i}`}>
                        <td className="px-3 py-2">{r.rowNumber}</td>
                        <td className="px-3 py-2">{r.medicineName || r.Medicine || '-'}</td>
                        <td className="px-3 py-2 font-mono">{r.sku || r.SKU || '-'}</td>
                        <td className="px-3 py-2"><span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">Invalid</span></td>
                        <td className="px-3 py-2 text-rose-700">{r.errors}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E2EFF5] flex justify-end gap-3">
          {invalidRows.length > 0 && (
            <button type="button" onClick={downloadErrorReport} className="px-4 py-2 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold cursor-pointer">
              Download Error Report
            </button>
          )}
          <button
            type="button"
            disabled={validRows.length === 0 || importing}
            onClick={importValid}
            className="px-5 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {importing ? 'Importing...' : `Import ${validRows.length} Valid Rows`}
          </button>
        </div>
      </div>
    </div>
  );
}

