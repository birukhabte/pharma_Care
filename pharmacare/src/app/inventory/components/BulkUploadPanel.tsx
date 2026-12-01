'use client';

import React, { useState, useRef } from 'react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
} from 'lucide-react';

export type BulkItemType = 'medicine' | 'non-medicine';

interface ParsedRow {
  rowNumber: number;
  name: string;
  category: string;
  sku: string;
  currentStock: number;
  unit: string;
  price: number;
  location: string;
  productionDate?: string;
  expiryDate?: string;
  errors: string[];
  importError?: string;
  imported?: boolean;
}

interface BulkUploadPanelProps {
  itemType: BulkItemType;
  onSuccess: () => Promise<void>;
  onCancel: () => void;
}

const MEDICINE_HEADERS = [
  'name',
  'category',
  'sku',
  'currentStock',
  'unit',
  'price',
  'location',
  'productionDate',
  'expiryDate',
];

const PRODUCT_HEADERS = [
  'name',
  'category',
  'sku',
  'currentStock',
  'unit',
  'price',
  'location',
];

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function downloadInventoryTemplate(itemType: BulkItemType) {
  const isMedicine = itemType === 'medicine';
  const headers = isMedicine ? MEDICINE_HEADERS : PRODUCT_HEADERS;
  const sampleRows = isMedicine
    ? [
        [
          'Paracetamol 500mg',
          'Analgesics',
          'MED-101',
          '150',
          'Tablet',
          '12.50',
          'Shelf A-1',
          '2026-01-15',
          '2028-01-15',
        ],
        [
          'Amoxicillin 250mg',
          'Antibiotics',
          'MED-102',
          '80',
          'Capsule',
          '28.00',
          'Shelf A-2',
          '2026-02-01',
          '2027-12-31',
        ],
      ]
    : [
        [
          'Digital Thermometer',
          'Medical Devices',
          'PRD-101',
          '40',
          'Piece',
          '350.00',
          'Shelf B-2',
        ],
        [
          'Surgical Gloves (Box)',
          'Consumables',
          'PRD-102',
          '60',
          'Box',
          '220.00',
          'Shelf B-4',
        ],
      ];

  const csvLines = [
    headers.join(','),
    ...sampleRows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // UTF-8 BOM ensures Excel opens Unicode text cleanly
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = isMedicine ? 'medicines_template.csv' : 'products_template.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function parseCsvLines(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  const cleanText = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < cleanText.length; i++) {
    const char = cleanText[i];
    const nextChar = cleanText[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ',') {
        currentRow.push(currentCell.trim());
        currentCell = '';
      } else if (char === '\r' && nextChar === '\n') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
        i++;
      } else if (char === '\n' || char === '\r') {
        currentRow.push(currentCell.trim());
        if (currentRow.some((cell) => cell !== '')) rows.push(currentRow);
        currentRow = [];
        currentCell = '';
      } else {
        currentCell += char;
      }
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell !== '')) {
    rows.push(currentRow);
  }

  return rows;
}

function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime());
}

export default function BulkUploadPanel({
  itemType,
  onSuccess,
  onCancel,
}: BulkUploadPanelProps) {
  const isMedicine = itemType === 'medicine';
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [dragActive, setDragActive] = useState(false);

  const parseFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please upload a .csv file');
      return;
    }

    const text = await file.text();
    const matrix = parseCsvLines(text);

    if (matrix.length < 2) {
      toast.error('CSV file must include a header row and at least one data row');
      return;
    }

    const rawHeaders = matrix[0].map((h) => h.toLowerCase().replace(/\s+/g, ''));
    const headerIndex = (key: string) => rawHeaders.indexOf(key.toLowerCase());

    const requiredKeys = [
      'name',
      'category',
      'sku',
      'currentstock',
      'unit',
      'price',
      'location',
    ];
    const missingHeaders = requiredKeys.filter((k) => headerIndex(k) === -1);
    if (missingHeaders.length > 0) {
      toast.error(`Missing required columns: ${missingHeaders.join(', ')}`);
      return;
    }

    const parsed: ParsedRow[] = matrix.slice(1).map((cells, idx) => {
      const getVal = (key: string) => {
        const i = headerIndex(key);
        return i >= 0 ? (cells[i] ?? '').trim() : '';
      };

      const name = getVal('name');
      const category = getVal('category');
      const sku = getVal('sku');
      const currentStockRaw = getVal('currentstock');
      const unit = getVal('unit');
      const priceRaw = getVal('price');
      const location = getVal('location');
      const productionDate = getVal('productiondate');
      const expiryDate = getVal('expirydate');

      const errors: string[] = [];
      if (!name) errors.push('Name required');
      if (!category) errors.push('Category required');
      if (!sku) errors.push('SKU required');
      if (!unit) errors.push('Unit required');
      if (!location) errors.push('Location required');

      const currentStock = Number(currentStockRaw);
      const price = Number(priceRaw);

      if (currentStockRaw === '' || Number.isNaN(currentStock) || currentStock < 0) {
        errors.push('Invalid currentStock');
      }
      if (priceRaw === '' || Number.isNaN(price) || price < 0) {
        errors.push('Invalid price');
      }

      if (isMedicine) {
        if (productionDate && !isValidDateString(productionDate)) {
          errors.push('Invalid productionDate (YYYY-MM-DD)');
        }
        if (expiryDate && !isValidDateString(expiryDate)) {
          errors.push('Invalid expiryDate (YYYY-MM-DD)');
        }
        if (
          productionDate &&
          expiryDate &&
          isValidDateString(productionDate) &&
          isValidDateString(expiryDate) &&
          expiryDate < productionDate
        ) {
          errors.push('expiryDate before productionDate');
        }
      }

      return {
        rowNumber: idx + 2,
        name,
        category,
        sku,
        currentStock: Number.isNaN(currentStock) ? 0 : Math.floor(currentStock),
        unit,
        price: Number.isNaN(price) ? 0 : price,
        location,
        productionDate: productionDate || undefined,
        expiryDate: expiryDate || undefined,
        errors,
      };
    });

    setFileName(file.name);
    setRows(parsed);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) parseFile(file);
  };

  const validRows = rows.filter((r) => r.errors.length === 0 && !r.imported);
  const invalidCount = rows.filter((r) => r.errors.length > 0).length;

  const handleImport = async () => {
    if (validRows.length === 0) return;

    setImporting(true);
    setProgress({ current: 0, total: validRows.length });

    let successCount = 0;
    let failCount = 0;
    const updatedRows = [...rows];

    for (let i = 0; i < updatedRows.length; i++) {
      const row = updatedRows[i];
      if (row.errors.length > 0 || row.imported) continue;

      try {
        if (isMedicine) {
          await api.createMedicine({
            name: row.name,
            genericName: row.name,
            category: row.category,
            manufacturer: 'Unknown',
            supplier: 'Unknown',
            stockQty: row.currentStock,
            reorderLevel: 10,
            unitPrice: row.price,
            costPrice: Number((row.price * 0.7).toFixed(2)),
            dosageForm: row.unit || 'Tablet',
            strength: 'N/A',
            hsnCode: row.sku,
            productionDate: row.productionDate,
            expiryDate: row.expiryDate,
          });
        } else {
          await api.createProduct({
            name: row.name,
            category: row.category,
            sku: row.sku,
            currentStock: row.currentStock,
            minStock: 10,
            maxStock: 1000,
            unit: row.unit,
            location: row.location,
            unitPrice: row.price,
          });
        }
        updatedRows[i] = { ...row, imported: true, importError: undefined };
        successCount++;
      } catch (err: any) {
        updatedRows[i] = {
          ...row,
          importError: err?.message || 'Failed to save',
        };
        failCount++;
      }

      setProgress((prev) => ({ ...prev, current: prev.current + 1 }));
      setRows([...updatedRows]);
    }

    setImporting(false);

    if (successCount > 0) {
      await onSuccess();
      toast.success(
        `Imported ${successCount} ${isMedicine ? 'medicine' : 'product'}${successCount === 1 ? '' : 's'} successfully`
      );
    }
    if (failCount > 0) {
      toast.error(`${failCount} row${failCount === 1 ? '' : 's'} failed to import`);
    } else if (successCount > 0 && invalidCount === 0) {
      onCancel();
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      {/* Step 1: Download Template */}
      <div className="rounded-xl border border-[#BFD5E0] bg-[#E2EFF5]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-white border border-[#BFD5E0] flex items-center justify-center flex-shrink-0 text-[#0066CC]">
            <FileSpreadsheet size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#1B4353]">
              1. Download {isMedicine ? 'Medicines' : 'Products'} CSV Template
            </p>
            <p className="text-xs text-slate-600 mt-0.5">
              Fill in your items using the exact column headers.
              {isMedicine ? ' Dates must use YYYY-MM-DD format.' : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => downloadInventoryTemplate(itemType)}
          className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white border border-[#BFD5E0] text-[#1B4353] hover:bg-white/80 text-xs font-semibold rounded-lg transition-colors flex-shrink-0"
        >
          <Download size={14} />
          Download Template (.csv)
        </button>
      </div>

      {/* Step 2: Upload CSV */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFileChange}
          className="hidden"
        />
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          onClick={() => !importing && fileInputRef.current?.click()}
          className={`rounded-xl border-2 border-dashed p-6 text-center cursor-pointer transition-colors ${
            dragActive
              ? 'border-[#0066CC] bg-blue-50/60'
              : 'border-slate-300 hover:border-[#0066CC] bg-slate-50/60'
          }`}
        >
          <Upload size={24} className="mx-auto text-[#0066CC] mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {fileName ? `Loaded: ${fileName}` : '2. Click to choose a CSV file or drag & drop'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Required columns:{' '}
            <span className="font-mono text-[11px]">
              {(isMedicine ? MEDICINE_HEADERS : PRODUCT_HEADERS).join(', ')}
            </span>
          </p>
        </div>
      </div>

      {/* Preview Table */}
      {rows.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-medium">
                Total: {rows.length}
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 font-medium">
                Valid: {validRows.length}
              </span>
              {invalidCount > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 font-medium">
                  Invalid: {invalidCount}
                </span>
              )}
            </div>
            <button
              type="button"
              disabled={importing}
              onClick={() => {
                setRows([]);
                setFileName(null);
              }}
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 transition-colors disabled:opacity-50"
            >
              <Trash2 size={13} />
              Clear
            </button>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-x-auto max-h-60">
            <table className="w-full min-w-[600px] text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                <tr>
                  <th className="text-left px-3 py-2 font-semibold text-slate-500">Row</th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-500">Name</th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-500">Category</th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-500">SKU</th>
                  <th className="text-right px-3 py-2 font-semibold text-slate-500">Stock</th>
                  <th className="text-right px-3 py-2 font-semibold text-slate-500">Price</th>
                  <th className="text-left px-3 py-2 font-semibold text-slate-500">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr
                    key={row.rowNumber}
                    className={
                      row.errors.length > 0 || row.importError
                        ? 'bg-red-50/40'
                        : row.imported
                          ? 'bg-emerald-50/40'
                          : ''
                    }
                  >
                    <td className="px-3 py-2 font-mono text-slate-500">#{row.rowNumber}</td>
                    <td className="px-3 py-2 font-medium text-slate-800">{row.name || '—'}</td>
                    <td className="px-3 py-2 text-slate-600">{row.category || '—'}</td>
                    <td className="px-3 py-2 font-mono text-slate-600">{row.sku || '—'}</td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">
                      {row.currentStock} {row.unit}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-slate-700">
                      {row.price.toFixed(2)}
                    </td>
                    <td className="px-3 py-2">
                      {row.imported ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 size={13} />
                          Imported
                        </span>
                      ) : row.errors.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <AlertCircle size={13} className="flex-shrink-0" />
                          {row.errors.join('; ')}
                        </span>
                      ) : row.importError ? (
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <AlertCircle size={13} className="flex-shrink-0" />
                          {row.importError}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                          <CheckCircle2 size={13} />
                          Ready
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={importing}
          className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleImport}
          disabled={importing || validRows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#0066CC] text-white rounded-lg hover:bg-[#0055AD] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {importing ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Importing {progress.current} / {progress.total}...
            </>
          ) : (
            <>
              <Upload size={15} />
              Import {validRows.length > 0 ? `${validRows.length} ` : ''}
              {isMedicine ? 'Medicine' : 'Product'}
              {validRows.length === 1 ? '' : 's'}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

