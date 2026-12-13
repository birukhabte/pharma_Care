'use client';

import React, { useState } from 'react';
import { X, Plus, Trash2, FolderPlus, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface CategoryUnitModalProps {
  open: boolean;
  initialTab: 'categories' | 'units' | 'hierarchies';
  categories: any[];
  units: any[];
  hierarchies?: any[];
  onClose: () => void;
  onChanged: () => void;
}

export default function CategoryUnitModal({
  open,
  initialTab,
  categories,
  units,
  hierarchies = [],
  onClose,
  onChanged,
}: CategoryUnitModalProps) {
  const [tab, setTab] = useState<'categories' | 'units' | 'hierarchies'>(initialTab);
  const [editingHierarchy, setEditingHierarchy] = useState<any | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [unitName, setUnitName] = useState('');
  const [unitFactor, setUnitFactor] = useState('1');
  const [unitIsBase, setUnitIsBase] = useState(false);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await api.post('/wholesaler/catalog/categories', { name: catName.trim(), description: catDesc.trim() });
      toast.success('Category added');
      setCatName('');
      setCatDesc('');
      onChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add category');
    }
  };

  const deleteCategory = async (id: string) => {
    try {
      await api.delete(`/wholesaler/catalog/categories/${id}`);
      toast.success('Category removed');
      onChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete category');
    }
  };

  const addUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitName.trim()) return;
    try {
      await api.post('/wholesaler/catalog/units', {
        name: unitName.trim(),
        defaultConversionFactor: unitIsBase ? 1 : Number(unitFactor || 1),
        isBaseUnit: unitIsBase,
      });
      toast.success('Unit added');
      setUnitName('');
      setUnitFactor('1');
      setUnitIsBase(false);
      onChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add unit');
    }
  };

  const updateUnit = async (id: string, payload: Record<string, any>) => {
    try {
      await api.put(`/wholesaler/catalog/units/${id}`, payload);
      toast.success('Unit default updated');
      onChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Update failed');
    }
  };

  const deleteUnit = async (id: string) => {
    try {
      await api.delete(`/wholesaler/catalog/units/${id}`);
      toast.success('Unit removed');
      onChanged();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete unit');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-[#D4E3EB] w-full max-w-2xl shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2EFF5] flex items-center justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setTab('categories')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'categories' ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <FolderPlus size={14} /> Categories ({categories.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('units')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'units' ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Scale size={14} /> Units ({units.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('hierarchies')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                tab === 'hierarchies' ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              Unit Hierarchies ({hierarchies.length})
            </button>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {tab === 'categories' ? (
            <>
              <form onSubmit={addCategory} className="grid grid-cols-1 md:grid-cols-5 gap-2">
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category Name *"
                  className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs"
                />
                <input
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Description (optional)"
                  className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs"
                />
                <button type="submit" className="px-3 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Plus size={14} /> Add Category
                </button>
              </form>
              <div className="divide-y divide-slate-100 border border-[#D4E3EB] rounded-xl">
                {categories.map((c) => (
                  <div key={c._id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">{c.name}</p>
                      {c.description && <p className="text-slate-500">{c.description}</p>}
                    </div>
                    <button onClick={() => deleteCategory(c._id)} className="text-rose-600 p-1 hover:bg-rose-50 rounded cursor-pointer"><Trash2 size={14} /></button>
                  </div>
                ))}
              </div>
            </>
          ) : tab === 'units' ? (
            <>
              <form onSubmit={addUnit} className="grid grid-cols-1 md:grid-cols-6 gap-2 items-center">
                <input
                  required
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit Name (e.g. Blister, Carton) *"
                  className="md:col-span-2 px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs"
                />
                <input
                  type="number"
                  min={1}
                  disabled={unitIsBase}
                  value={unitIsBase ? '1' : unitFactor}
                  onChange={(e) => setUnitFactor(e.target.value)}
                  placeholder="Default Factor"
                  className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs"
                />
                <label className="flex items-center gap-1.5 text-xs text-slate-700 md:col-span-2">
                  <input type="checkbox" checked={unitIsBase} onChange={(e) => setUnitIsBase(e.target.checked)} />
                  Base unit (factor = 1)
                </label>
                <button type="submit" className="px-3 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Plus size={14} /> Add Unit
                </button>
              </form>
              <div className="border border-[#D4E3EB] rounded-xl overflow-hidden">
                <table className="w-full text-xs">
                  <thead className="bg-slate-50 text-slate-600 uppercase">
                    <tr>
                      <th className="text-left px-3 py-2">Unit Name</th>
                      <th className="text-left px-3 py-2">Type</th>
                      <th className="text-left px-3 py-2">Default Conversion (to base)</th>
                      <th className="text-right px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {units.map((u) => (
                      <tr key={u._id}>
                        <td className="px-3 py-2">
                          <input
                            defaultValue={u.name}
                            onBlur={(e) => {
                              const val = e.target.value.trim();
                              if (val && val !== u.name) updateUnit(u._id, { name: val });
                            }}
                            className="w-36 px-2 py-1 rounded border border-[#D4E3EB] font-semibold text-slate-900"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <select
                            value={u.isBaseUnit ? 'base' : 'pack'}
                            onChange={(e) => updateUnit(u._id, { isBaseUnit: e.target.value === 'base' })}
                            className="px-2 py-1 rounded border border-[#D4E3EB] bg-white text-xs"
                          >
                            <option value="base">Base Unit</option>
                            <option value="pack">Pack Level</option>
                          </select>
                        </td>
                        <td className="px-3 py-2">
                          <input
                            type="number"
                            min={1}
                            defaultValue={u.defaultConversionFactor}
                            onBlur={(e) => {
                              const val = Number(e.target.value);
                              if (val !== u.defaultConversionFactor && val >= 1) updateUnit(u._id, { defaultConversionFactor: val });
                            }}
                            className="w-24 px-2 py-1 rounded border border-[#D4E3EB] bg-white"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button onClick={() => deleteUnit(u._id)} className="text-rose-600 p-1 hover:bg-rose-50 rounded cursor-pointer"><Trash2 size={14} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="border border-[#D4E3EB] rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600 text-xs font-semibold border-b border-[#D4E3EB]">
                    <tr>
                      <th className="text-left px-4 py-2.5">Medicine category</th>
                      <th className="text-left px-4 py-2.5">Unit hierarchy</th>
                      <th className="text-right px-4 py-2.5">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hierarchies.map((h) => {
                      const chain = [
                        ...(h.levels || []).map((l: any) => `${l.name} (${l.conversionFactor})`).reverse(),
                        `${h.baseUnit} (1)`,
                      ].join(' → ');
                      return (
                        <tr key={h.medicineType} className="hover:bg-slate-50/60">
                          <td className="px-4 py-2.5 font-medium text-slate-900">{h.medicineType}</td>
                          <td className="px-4 py-2.5 text-slate-700">{chain}</td>
                          <td className="px-4 py-2.5 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingHierarchy(JSON.parse(JSON.stringify(h)))}
                              className="text-xs font-semibold text-[#0C4A6E] hover:underline cursor-pointer"
                            >
                              Edit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {editingHierarchy && (
                <div className="bg-slate-50 border border-[#D4E3EB] rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-900">Edit Defaults — {editingHierarchy.medicineType} (Base: {editingHierarchy.baseUnit})</span>
                    <button type="button" onClick={() => setEditingHierarchy(null)} className="text-xs text-slate-500 cursor-pointer">Close</button>
                  </div>
                  <div className="space-y-2">
                    {(editingHierarchy.levels || []).map((lvl: any, idx: number) => (
                      <div key={idx} className="flex items-center gap-2 text-xs">
                        <span className="w-28 font-semibold">1 {lvl.name} =</span>
                        <input
                          type="number"
                          min={1}
                          value={lvl.conversionFactor}
                          onChange={(e) => {
                            const next = { ...editingHierarchy };
                            next.levels[idx].conversionFactor = Number(e.target.value);
                            setEditingHierarchy(next);
                          }}
                          className="w-28 px-2.5 py-1 rounded-lg border border-[#D4E3EB] bg-white"
                        />
                        <span className="text-slate-500">{editingHierarchy.baseUnit}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.put(`/wholesaler/catalog/unit-hierarchies/${encodeURIComponent(editingHierarchy.medicineType)}`, {
                            baseUnit: editingHierarchy.baseUnit,
                            levels: editingHierarchy.levels,
                            defaultSellingUnit: editingHierarchy.defaultSellingUnit,
                          });
                          toast.success(`Updated defaults for ${editingHierarchy.medicineType}`);
                          setEditingHierarchy(null);
                          onChanged();
                        } catch (err: any) {
                          toast.error(err?.message || 'Failed to update hierarchy');
                        }
                      }}
                      className="px-4 py-1.5 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

