'use client';

import React, { useEffect, useState } from 'react';
import { Pill, Plus, Download, Tag, Search, Trash2, Power } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerCatalogPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [rules, setRules] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'products' | 'pricing'>('products');

  // Shared medicine lookup
  const [medQuery, setMedQuery] = useState('');
  const [medSuggestions, setMedSuggestions] = useState<any[]>([]);
  const [form, setForm] = useState({
    medicineId: '',
    medicineName: '',
    genericName: '',
    category: 'General',
    manufacturer: '',
    dosageForm: 'Tablet',
    strength: '',
    sku: '',
    barcode: '',
    unitOfMeasurement: 'Pack',
    wholesalePrice: '',
    moq: '1',
    reorderLevel: '20',
  });

  const [ruleForm, setRuleForm] = useState({
    wholesaleProductId: '',
    ruleType: 'bulk_tier',
    label: '',
    minQty: '50',
    maxQty: '',
    unitPrice: '',
    discountPercent: '0',
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (categoryFilter) qs.set('category', categoryFilter);
      const [prodRes, ruleRes] = await Promise.all([
        api.get(`/wholesaler/catalog/products${qs.toString() ? `?${qs}` : ''}`),
        api.get('/wholesaler/catalog/pricing-rules'),
      ]);
      setProducts(prodRes.products || []);
      setRules(ruleRes.rules || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const searchSharedMedicines = async (q: string) => {
    setMedQuery(q);
    if (q.trim().length < 2) {
      setMedSuggestions([]);
      return;
    }
    try {
      const res = await api.get(`/wholesaler/catalog/medicines/search?q=${encodeURIComponent(q)}`);
      setMedSuggestions(res.medicines || []);
    } catch {
      setMedSuggestions([]);
    }
  };

  const selectSharedMedicine = (m: any) => {
    setForm((f) => ({
      ...f,
      medicineId: m._id,
      medicineName: m.name,
      genericName: m.genericName || '',
      category: m.category || 'General',
      manufacturer: m.manufacturer || '',
      dosageForm: m.dosageForm || 'Tablet',
      strength: m.strength || '',
    }));
    setMedQuery(m.name);
    setMedSuggestions([]);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/catalog/products', {
        ...form,
        wholesalePrice: Number(form.wholesalePrice),
        moq: Number(form.moq || 1),
        reorderLevel: Number(form.reorderLevel || 20),
      });
      toast.success('Wholesale product added');
      setForm({
        medicineId: '',
        medicineName: '',
        genericName: '',
        category: 'General',
        manufacturer: '',
        dosageForm: 'Tablet',
        strength: '',
        sku: '',
        barcode: '',
        unitOfMeasurement: 'Pack',
        wholesalePrice: '',
        moq: '1',
        reorderLevel: '20',
      });
      setMedQuery('');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add product');
    }
  };

  const toggleProductStatus = async (p: any) => {
    try {
      const next = p.status === 'active' ? 'inactive' : 'active';
      await api.put(`/wholesaler/catalog/products/${p._id}`, { status: next });
      toast.success(`Product ${next}`);
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Update failed');
    }
  };

  const archiveProduct = async (id: string) => {
    try {
      await api.delete(`/wholesaler/catalog/products/${id}`);
      toast.success('Product archived');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Archive failed');
    }
  };

  const handleExport = () => {
    const rows = products.map((p) => ({
      SKU: p.sku,
      Medicine: p.medicineId?.name || '',
      Generic: p.medicineId?.genericName || '',
      Category: p.medicineId?.category || '',
      Manufacturer: p.medicineId?.manufacturer || '',
      Strength: p.medicineId?.strength || '',
      Unit: p.unitOfMeasurement,
      WholesalePrice: p.wholesalePrice,
      MOQ: p.moq,
      AvailableQty: p.availableQty,
      Status: p.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'WholesaleCatalog');
    XLSX.writeFile(wb, 'wholesale-catalog.xlsx');
  };

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/catalog/pricing-rules', {
        ...ruleForm,
        minQty: Number(ruleForm.minQty || 1),
        maxQty: ruleForm.maxQty ? Number(ruleForm.maxQty) : null,
        unitPrice: ruleForm.unitPrice ? Number(ruleForm.unitPrice) : null,
        discountPercent: Number(ruleForm.discountPercent || 0),
      });
      toast.success('Pricing rule created');
      setRuleForm({ wholesaleProductId: '', ruleType: 'bulk_tier', label: '', minQty: '50', maxQty: '', unitPrice: '', discountPercent: '0' });
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create pricing rule');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Pill className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Wholesale Catalog & Pricing</h1>
            <p className="text-sm text-slate-500">Link to shared PharmaLink medicines, set wholesale prices, MOQ, and bulk discount tiers</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setTab('products')} className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${tab === 'products' ? 'bg-[#0C4A6E] text-white' : 'bg-white border border-[#D4E3EB]'}`}>
            Products ({products.length})
          </button>
          <button onClick={() => setTab('pricing')} className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer ${tab === 'pricing' ? 'bg-[#0C4A6E] text-white' : 'bg-white border border-[#D4E3EB]'}`}>
            Pricing Rules ({rules.length})
          </button>
          <button onClick={handleExport} className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Download size={14} /> Export Excel
          </button>
        </div>
      </div>

      {tab === 'products' ? (
        <>
          <form onSubmit={handleCreateProduct} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900">Add Wholesale Product (Reuses Shared Medicine Catalog)</h2>
            <div className="relative">
              <input
                value={medQuery}
                onChange={(e) => {
                  searchSharedMedicines(e.target.value);
                  setForm((f) => ({ ...f, medicineName: e.target.value, medicineId: '' }));
                }}
                placeholder="Search existing medicine in PharmaLink catalog (or type new medicine name)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm"
                required
              />
              {medSuggestions.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#D4E3EB] rounded-xl shadow-lg max-h-48 overflow-y-auto">
                  {medSuggestions.map((m) => (
                    <button
                      type="button"
                      key={m._id}
                      onClick={() => selectSharedMedicine(m)}
                      className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-sm border-b border-slate-100 last:border-0"
                    >
                      <span className="font-semibold">{m.name}</span> · {m.strength} · {m.dosageForm} ({m.manufacturer})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
              <input value={form.genericName} onChange={(e) => setForm({ ...form, genericName: e.target.value })} placeholder="Generic Name" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} placeholder="Manufacturer" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="SKU *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required type="number" step="0.01" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} placeholder="Price (ETB) *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required type="number" min={1} value={form.moq} onChange={(e) => setForm({ ...form, moq: e.target.value })} placeholder="MOQ *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
                <Plus size={16} /> Add to Wholesale Catalog
              </button>
            </div>
          </form>

          <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4 flex flex-wrap gap-3 items-center">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by medicine, SKU, or barcode..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            </div>
            <input value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} placeholder="Filter by category" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <button onClick={loadData} className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer">Search</button>
          </div>

          <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">Medicine</th>
                  <th className="text-left px-4 py-3">SKU</th>
                  <th className="text-left px-4 py-3">Category</th>
                  <th className="text-right px-4 py-3">Price (ETB)</th>
                  <th className="text-right px-4 py-3">MOQ</th>
                  <th className="text-right px-4 py-3">Available</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">Loading catalog...</td></tr>
                ) : products.length === 0 ? (
                  <tr><td colSpan={8} className="px-4 py-8 text-center text-slate-400">No products in catalog yet.</td></tr>
                ) : products.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{p.medicineId?.name}</p>
                      <p className="text-xs text-slate-500">{p.medicineId?.genericName} · {p.medicineId?.strength}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-3">{p.medicineId?.category}</td>
                    <td className="px-4 py-3 text-right font-semibold">{Number(p.wholesalePrice).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">{p.moq}</td>
                    <td className="px-4 py-3 text-right font-semibold">{p.availableQty}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button onClick={() => toggleProductStatus(p)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer" title="Toggle Active/Inactive">
                        <Power size={15} />
                      </button>
                      <button onClick={() => archiveProduct(p._id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Archive">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="space-y-6">
          <form onSubmit={handleCreateRule} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
            <select required value={ruleForm.wholesaleProductId} onChange={(e) => setRuleForm({ ...ruleForm, wholesaleProductId: e.target.value })} className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
              <option value="">Select Product...</option>
              {products.map((p) => (
                <option key={p._id} value={p._id}>{p.medicineId?.name} ({p.sku}) - {p.wholesalePrice} ETB</option>
              ))}
            </select>
            <select value={ruleForm.ruleType} onChange={(e) => setRuleForm({ ...ruleForm, ruleType: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
              <option value="bulk_tier">Bulk Tier</option>
              <option value="promotional">Promotional</option>
            </select>
            <input type="number" min={1} required value={ruleForm.minQty} onChange={(e) => setRuleForm({ ...ruleForm, minQty: e.target.value })} placeholder="Min Qty" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <input type="number" step="0.01" value={ruleForm.unitPrice} onChange={(e) => setRuleForm({ ...ruleForm, unitPrice: e.target.value })} placeholder="Tier Price (ETB)" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              <Tag size={15} /> Add Rule
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">Product</th>
                  <th className="text-left px-4 py-3">Type</th>
                  <th className="text-right px-4 py-3">Min Qty</th>
                  <th className="text-right px-4 py-3">Unit Price</th>
                  <th className="text-right px-4 py-3">Discount %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rules.map((r) => (
                  <tr key={r._id}>
                    <td className="px-4 py-3 font-medium">{r.wholesaleProductId?.medicineId?.name || r.wholesaleProductId?.sku}</td>
                    <td className="px-4 py-3 capitalize">{String(r.ruleType).replace('_', ' ')}</td>
                    <td className="px-4 py-3 text-right">{r.minQty}+</td>
                    <td className="px-4 py-3 text-right">{r.unitPrice ?? '-'}</td>
                    <td className="px-4 py-3 text-right">{r.discountPercent || 0}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

