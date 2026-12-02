'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { ArrowLeft, ArrowLeftRight, History, Search, X } from 'lucide-react';

interface MedicineItem {
  id: string;
  name: string;
  sku: string;
  batchNumber: string;
  currentStock: number;
  unit: string;
}

export default function StockMovementsPage() {
  const [activeTab, setActiveTab] = useState<'record' | 'history'>('record');
  const [medicines, setMedicines] = useState<MedicineItem[]>([]);
  const [loadingMeds, setLoadingMeds] = useState(true);
  const [saving, setSaving] = useState(false);

  const [medSearch, setMedSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [form, setForm] = useState({
    medicineId: '',
    type: 'in' as 'in' | 'out' | 'adjustment' | 'return' | 'expired' | 'damaged',
    quantity: '',
    reason: '',
    notes: '',
  });

  const [movements, setMovements] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all');

  const loadMedicines = async () => {
    try {
      setLoadingMeds(true);
      const res = await api.getMedicines();
      const data = res.medicines || res || [];
      const mapped: MedicineItem[] = data.map((med: any) => ({
        id: med._id || med.id,
        name: med.name,
        sku: med.hsnCode || med._id?.slice(-6).toUpperCase() || 'N/A',
        batchNumber: med.batchNumber || '',
        currentStock: med.stockQty || 0,
        unit: med.dosageForm || 'Units',
      }));
      setMedicines(mapped);
      if (!form.medicineId && mapped.length > 0) {
        setForm((prev) => ({ ...prev, medicineId: mapped[0].id }));
      }
    } catch {
      setMedicines([]);
    } finally {
      setLoadingMeds(false);
    }
  };

  const loadHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.getStockMovements({ limit: 100 });
      setMovements(res?.movements || []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load stock movement history');
      setMovements([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadMedicines();
    loadHistory();
  }, []);

  const selectedMed = medicines.find((m) => m.id === form.medicineId);
  const currentQty = selectedMed?.currentStock ?? 0;
  const delta = Number(form.quantity) || 0;
  const isAddition = form.type === 'in' || form.type === 'return';
  const projectedQty = isAddition ? currentQty + delta : Math.max(0, currentQty - delta);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(form.quantity);
    if (!form.medicineId || !Number.isFinite(qty) || qty <= 0 || !form.reason.trim()) {
      toast.error('Please select a medicine, positive quantity, and reason');
      return;
    }
    setSaving(true);
    try {
      await api.createStockMovement({
        medicineId: form.medicineId,
        type: form.type,
        quantity: qty,
        reason: form.reason.trim(),
        notes: form.notes.trim(),
      });
      toast.success('Stock movement recorded');
      setForm((prev) => ({ ...prev, quantity: '', reason: '', notes: '' }));
      await Promise.all([loadMedicines(), loadHistory()]);
      setActiveTab('history');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to record stock movement');
    } finally {
      setSaving(false);
    }
  };

  const q = medSearch.trim().toLowerCase();
  const filteredMeds = medicines.filter(
    (m) =>
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.sku.toLowerCase().includes(q) ||
      m.batchNumber.toLowerCase().includes(q)
  );

  const filteredMovements =
    historyTypeFilter === 'all'
      ? movements
      : movements.filter((mv: any) => mv.type === historyTypeFilter);

  return (
    <AppLayout>
      <div className="p-4 sm:p-6 space-y-6 max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
              <ArrowLeftRight size={20} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Stock In / Out</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                Record stock movements and view movement history
              </p>
            </div>
          </div>
          <Link
            href="/inventory"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Inventory
          </Link>
        </div>

        {/* Page Tabs */}
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('record')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
              activeTab === 'record'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ArrowLeftRight size={15} />
            Record Stock Movement
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              loadHistory();
            }}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all flex items-center gap-2 ${
              activeTab === 'history'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <History size={15} />
            History ({movements.length})
          </button>
        </div>

        {/* Tab Content */}
        {activeTab === 'record' ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6">
            <form onSubmit={handleSave} className="space-y-6">
              {/* Searchable Medicine Selector + Live Preview */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-4">
                <div className="relative">
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Medicine <span className="text-slate-900">*</span>
                  </label>
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                    />
                    <input
                      type="text"
                      value={
                        dropdownOpen
                          ? medSearch
                          : selectedMed
                            ? `${selectedMed.name} (Stock: ${selectedMed.currentStock})`
                            : medSearch
                      }
                      onFocus={() => {
                        setMedSearch('');
                        setDropdownOpen(true);
                      }}
                      onChange={(e) => {
                        setMedSearch(e.target.value);
                        setDropdownOpen(true);
                      }}
                      placeholder={loadingMeds ? 'Loading medicines...' : 'Search medicine by name, SKU, or batch...'}
                      className="w-full h-12 pl-10 pr-10 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                    />
                    {(medSearch || selectedMed) && (
                      <button
                        type="button"
                        onClick={() => {
                          setMedSearch('');
                          setForm({ ...form, medicineId: '' });
                          setDropdownOpen(true);
                        }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                        aria-label="Clear medicine"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </div>

                  {dropdownOpen && (
                    <div className="mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {filteredMeds.length === 0 ? (
                        <div className="px-4 py-3 text-xs text-slate-400 text-center">
                          No matching medicine found
                        </div>
                      ) : (
                        filteredMeds.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setForm({ ...form, medicineId: m.id });
                              setMedSearch('');
                              setDropdownOpen(false);
                            }}
                            className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors ${
                              form.medicineId === m.id ? 'bg-slate-100' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 truncate">{m.name}</p>
                              <p className="text-xs text-slate-400 truncate">
                                {m.sku}
                                {m.batchNumber ? ` • Batch: ${m.batchNumber}` : ''}
                              </p>
                            </div>
                            <span className="text-xs font-mono font-semibold text-slate-700 flex-shrink-0">
                              {m.currentStock} {m.unit}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {selectedMed && (
                  <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-white border border-slate-200 text-xs">
                    <div>
                      <span className="text-slate-500">Current Stock</span>
                      <p className="text-sm font-bold text-slate-900 font-mono mt-0.5">
                        {currentQty} {selectedMed.unit}
                      </p>
                    </div>
                    <span className="text-slate-400 font-bold">→</span>
                    <div className="text-right">
                      <span className="text-slate-500">Projected After Movement</span>
                      <p className="text-sm font-bold text-slate-900 font-mono mt-0.5">
                        {projectedQty} {selectedMed.unit}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Movement Type */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Movement Type <span className="text-slate-900">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {([
                    { id: 'in', label: 'Stock In (+)' },
                    { id: 'out', label: 'Stock Out (-)' },
                    { id: 'adjustment', label: 'Adjustment (-)' },
                    { id: 'damaged', label: 'Damaged (-)' },
                    { id: 'expired', label: 'Expired (-)' },
                    { id: 'return', label: 'Return (+)' },
                  ] as const).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm({ ...form, type: opt.id })}
                      className={`h-11 px-3 rounded-xl border text-xs font-semibold transition-all ${
                        form.type === opt.id
                          ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity & Reason */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Quantity <span className="text-slate-900">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    placeholder="0"
                    className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Reason <span className="text-slate-900">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="e.g. Damaged bottle, Audit count, Restock"
                    className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Notes</label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional notes about batch, condition, or reference..."
                  className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
                <Link
                  href="/inventory"
                  className="h-11 px-5 inline-flex items-center text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 px-6 text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Movement'}
                </button>
              </div>
            </form>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-5">
            {/* Movement Type Filter */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Movement Type <span className="text-slate-900">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'all', label: 'All Types' },
                  { id: 'in', label: 'Stock In (+)' },
                  { id: 'out', label: 'Stock Out (-)' },
                  { id: 'adjustment', label: 'Adjustment (-)' },
                  { id: 'damaged', label: 'Damaged (-)' },
                  { id: 'expired', label: 'Expired (-)' },
                  { id: 'return', label: 'Return (+)' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setHistoryTypeFilter(opt.id)}
                    className={`h-10 px-4 rounded-xl border text-xs font-semibold transition-all ${
                      historyTypeFilter === opt.id
                        ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* History Table */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              {loadingHistory ? (
                <p className="text-center py-12 text-sm text-slate-400">Loading history...</p>
              ) : filteredMovements.length === 0 ? (
                <p className="text-center py-12 text-sm text-slate-400">
                  No stock movements found for this filter.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Medicine</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Qty</th>
                      <th className="py-3 px-4">Stock</th>
                      <th className="py-3 px-4">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredMovements.map((mv: any) => (
                      <tr key={mv._id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {new Date(mv.date || mv.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {mv.medicineId?.name || 'Medicine'}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                            {mv.type}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-900">{mv.quantity}</td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {mv.previousStock} → {mv.newStock}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600">{mv.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

