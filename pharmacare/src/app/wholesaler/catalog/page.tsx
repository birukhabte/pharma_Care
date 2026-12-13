'use client';

import React, { useEffect, useState } from 'react';
import { Pill, Plus, Download, Upload, Search, Edit2, Tag, Power, Archive, FolderPlus, Scale } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { canCreate, canUpdate, getUserRole } from '@/lib/permissions';
import TablePagination from '@/components/ui/TablePagination';
import ProductFormModal, { FormTab } from './components/ProductFormModal';
import ImportModal from './components/ImportModal';
import CategoryUnitModal from './components/CategoryUnitModal';

export default function WholesalerCatalogPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [units, setUnits] = useState<any[]>([]);
  const [hierarchies, setHierarchies] = useState<any[]>([]);
  const [summary, setSummary] = useState({ total: 0, active: 0, inactive: 0, missingPrice: 0, efdaExpired: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 1 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [manufacturer, setManufacturer] = useState('');
  const [status, setStatus] = useState('all');
  const [prescription, setPrescription] = useState('all');
  const [controlled, setControlled] = useState('all');

  // Bulk selection & modals
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [formTab, setFormTab] = useState<FormTab>('general');
  const [importOpen, setImportOpen] = useState(false);
  const [metaModalOpen, setMetaModalOpen] = useState(false);
  const [metaModalTab, setMetaModalTab] = useState<'categories' | 'units' | 'hierarchies'>('categories');
  const [role, setRole] = useState('');

  useEffect(() => {
    setRole(getUserRole() || '');
  }, []);

  const editable = canCreate(role, 'wholesaler_catalog') || canUpdate(role, 'wholesaler_catalog');

  const loadMeta = async () => {
    try {
      const [cRes, uRes, hRes] = await Promise.all([
        api.get('/wholesaler/catalog/categories'),
        api.get('/wholesaler/catalog/units'),
        api.get('/wholesaler/catalog/unit-hierarchies'),
      ]);
      setCategories(cRes.categories || []);
      setUnits(uRes.units || []);
      setHierarchies(hRes.hierarchies || []);
    } catch {}
  };

  const loadProducts = async (page = pagination.page) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (category) qs.set('category', category);
      if (manufacturer) qs.set('manufacturer', manufacturer);
      if (status !== 'all') qs.set('status', status);
      if (prescription !== 'all') qs.set('prescription', prescription);
      if (controlled !== 'all') qs.set('controlled', controlled);
      qs.set('page', String(page));
      qs.set('limit', String(pagination.limit));

      const res = await api.get(`/wholesaler/catalog/products?${qs.toString()}`);
      setProducts(res.products || []);
      if (res.summary) setSummary(res.summary);
      if (res.pagination) setPagination(res.pagination);
      setSelectedIds([]);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts(1);
    loadMeta();
    api.get('/wholesaler/customers').then((r) => setCustomers(r.customers || [])).catch(() => {});
  }, [status, prescription, controlled, category]);

  const exportRows = (list: any[]) => {
    const rows = list.map((p) => ({
      BrandName: p.brandName || p.medicineId?.name || '',
      GenericName: p.medicineId?.genericName || '',
      Strength: p.medicineId?.strength || '',
      SKU: p.sku,
      Category: p.medicineId?.category || '',
      PackUnit: p.packaging?.packSummary || p.unitOfMeasurement || '',
      BasePriceETB: p.wholesalePrice,
      MOQ: `${p.moq} ${p.unitOfMeasurement || ''}`,
      AvailableStock: p.availableQty,
      Status: p.status,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'WholesaleCatalog');
    XLSX.writeFile(wb, 'wholesale-catalog.xlsx');
  };

  const toggleStatus = async (p: any) => {
    const next = p.status === 'active' ? 'inactive' : 'active';
    try {
      await api.put(`/wholesaler/catalog/products/${p._id}`, { status: next });
      toast.success(`Product ${next}`);
      loadProducts();
    } catch (err: any) {
      toast.error(err?.message || 'Status update failed');
    }
  };

  const archiveProduct = async (id: string) => {
    try {
      await api.delete(`/wholesaler/catalog/products/${id}`);
      toast.success('Product archived');
      loadProducts();
    } catch (err: any) {
      toast.error(err?.message || 'Archive failed');
    }
  };

  const bulkUpdateStatus = async (nextStatus: 'active' | 'inactive') => {
    if (selectedIds.length === 0) return;
    try {
      const res = await api.patch('/wholesaler/catalog/products/bulk-status', {
        productIds: selectedIds,
        status: nextStatus,
      });
      toast.success(`Updated ${res.updated} products${res.errors?.length ? ` (${res.errors.length} skipped)` : ''}`);
      if (res.errors?.length) toast.error(res.errors[0]);
      loadProducts();
    } catch (err: any) {
      toast.error(err?.message || 'Bulk update failed');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === products.length) setSelectedIds([]);
    else setSelectedIds(products.map((p) => p._id));
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Pill className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Catalog & Pricing</h1>
            <p className="text-sm text-slate-500">Manage wholesale medicines, pack levels, MOQs, quantity tiers, and promotions</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {editable && (
            <>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setFormTab('general');
                  setFormOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} /> Add Product
              </button>
              <button
                onClick={() => {
                  setMetaModalTab('categories');
                  setMetaModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FolderPlus size={14} /> + Add Category
              </button>
              <button
                onClick={() => {
                  setMetaModalTab('hierarchies');
                  setMetaModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Scale size={14} /> + Add Unit
              </button>
              <button
                onClick={() => setImportOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload size={14} /> Import
              </button>
            </>
          )}
          <button
            onClick={() => exportRows(products)}
            className="px-3.5 py-2 rounded-xl bg-white border border-[#D4E3EB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} /> Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total products', value: summary.total, cls: 'text-slate-900' },
          { label: 'Active', value: summary.active, cls: 'text-emerald-700' },
          { label: 'Inactive', value: summary.inactive, cls: 'text-amber-700' },
          { label: 'Missing price', value: summary.missingPrice, cls: 'text-rose-700' },
          { label: 'EFDA expired/missing', value: summary.efdaExpired, cls: 'text-rose-700' },
        ].map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-[#D4E3EB] p-3.5">
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className={`text-xl font-bold mt-0.5 ${c.cls}`}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4 grid grid-cols-1 md:grid-cols-7 gap-2.5 items-center">
        <div className="relative md:col-span-2">
          <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, generic, SKU, barcode..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4E3EB] text-xs" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs bg-white">
          <option value="">Category: All</option>
          {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <input value={manufacturer} onChange={(e) => setManufacturer(e.target.value)} placeholder="Manufacturer" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs bg-white">
          <option value="all">Status: All</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </select>
        <select value={prescription} onChange={(e) => setPrescription(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs bg-white">
          <option value="all">Rx: All</option>
          <option value="rx">Rx Only</option>
          <option value="otc">OTC</option>
        </select>
        <div className="flex gap-2">
          <select value={controlled} onChange={(e) => setControlled(e.target.value)} className="flex-1 px-2.5 py-2 rounded-xl border border-[#D4E3EB] text-xs bg-white">
            <option value="all">Controlled: All</option>
            <option value="yes">Yes</option>
            <option value="no">No</option>
          </select>
          <button onClick={() => loadProducts(1)} className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer">Go</button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-[#0C4A6E] text-white rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold">{selectedIds.length} product(s) selected</span>
          <div className="flex gap-2">
            {editable && (
              <>
                <button onClick={() => bulkUpdateStatus('active')} className="px-3 py-1 rounded-lg bg-emerald-600 font-semibold cursor-pointer">Activate</button>
                <button onClick={() => bulkUpdateStatus('inactive')} className="px-3 py-1 rounded-lg bg-amber-600 font-semibold cursor-pointer">Deactivate</button>
              </>
            )}
            <button onClick={() => exportRows(products.filter((p) => selectedIds.includes(p._id)))} className="px-3 py-1 rounded-lg bg-white text-[#0C4A6E] font-semibold cursor-pointer">Export Selected</button>
          </div>
        </div>
      )}

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="px-3 py-3 text-left"><input type="checkbox" checked={products.length > 0 && selectedIds.length === products.length} onChange={toggleSelectAll} /></th>
              <th className="text-left px-4 py-3">Product</th>
              <th className="text-left px-4 py-3">SKU</th>
              <th className="text-left px-4 py-3">Category</th>
              <th className="text-left px-4 py-3">Pack unit</th>
              <th className="text-right px-4 py-3">Base price (ETB)</th>
              <th className="text-right px-4 py-3">MOQ</th>
              <th className="text-right px-4 py-3">Available stock</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">Loading catalog...</td></tr>
            ) : products.length === 0 ? (
              <tr><td colSpan={10} className="px-4 py-8 text-center text-slate-400">No products match your filters.</td></tr>
            ) : products.map((p) => (
              <tr key={p._id}>
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(p._id)}
                    onChange={() => setSelectedIds((prev) => prev.includes(p._id) ? prev.filter((id) => id !== p._id) : [...prev, p._id])}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {p.images?.[0] ? (
                      <img src={p.images[0]} alt="" className="w-9 h-9 rounded-lg object-cover border border-slate-200" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-[#E2EFF5] text-[#0C4A6E] flex items-center justify-center shrink-0"><Pill size={16} /></div>
                    )}
                    <div>
                      <p className="font-semibold text-slate-900">{p.brandName || p.medicineId?.name}</p>
                      <p className="text-xs text-slate-500">{p.medicineId?.genericName} · {p.medicineId?.strength}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{p.sku}</td>
                <td className="px-4 py-3 text-xs">{p.wholesaleCategory || p.medicineId?.category}</td>
                <td className="px-4 py-3 text-xs font-medium">{p.packaging?.packSummary || p.unitOfMeasurement || 'Pack'}</td>
                <td className="px-4 py-3 text-right font-semibold">{Number(p.wholesalePrice).toLocaleString()}</td>
                <td className="px-4 py-3 text-right text-xs">{p.moq} {p.unitOfMeasurement}</td>
                <td className="px-4 py-3 text-right font-semibold text-slate-700">{p.availableQty}</td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : p.status === 'inactive' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                  <button
                    onClick={() => { setEditingProduct(p); setFormTab('general'); setFormOpen(true); }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700 cursor-pointer"
                    title={editable ? 'Edit' : 'View'}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => { setEditingProduct(p); setFormTab('tiers'); setFormOpen(true); }}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-[#0C4A6E] cursor-pointer"
                    title="Pricing"
                  >
                    <Tag size={14} />
                  </button>
                  {editable && (
                    <>
                      <button onClick={() => toggleStatus(p)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer" title="Activate/Deactivate">
                        <Power size={14} />
                      </button>
                      <button onClick={() => archiveProduct(p._id)} className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-600 cursor-pointer" title="Archive">
                        <Archive size={14} />
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={pagination.page}
        totalItems={pagination.total}
        pageSize={pagination.limit}
        onPageChange={(page) => loadProducts(page)}
      />

      <ProductFormModal
        open={formOpen}
        editingProduct={editingProduct}
        initialTab={formTab}
        customers={customers}
        categories={categories}
        units={units}
        hierarchies={hierarchies}
        canEdit={editable}
        onClose={() => setFormOpen(false)}
        onSaved={() => loadProducts(pagination.page)}
        onOpenMetaModal={(tab) => {
          setMetaModalTab(tab);
          setMetaModalOpen(true);
        }}
      />

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => loadProducts(1)}
      />

      <CategoryUnitModal
        open={metaModalOpen}
        initialTab={metaModalTab}
        categories={categories}
        units={units}
        hierarchies={hierarchies}
        onClose={() => setMetaModalOpen(false)}
        onChanged={loadMeta}
      />
    </div>
  );
}
