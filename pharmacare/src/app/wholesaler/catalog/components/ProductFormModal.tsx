'use client';

import React, { useEffect, useState } from 'react';
import { X, Search, Plus, Trash2, Calculator, Send } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: any | null;
  initialTab?: FormTab;
  customers: any[];
  categories: any[];
  units: any[];
  hierarchies?: any[];
  canEdit: boolean;
  onClose: () => void;
  onSaved: () => void;
  onOpenMetaModal?: (tab: 'categories' | 'units') => void;
}

export type FormTab = 'general' | 'packaging' | 'pricing' | 'tiers' | 'customer_prices' | 'promotions';

const TABS: Array<{ id: FormTab; label: string }> = [
  { id: 'general', label: 'Details' },
  { id: 'packaging', label: 'Pack Size' },
  { id: 'pricing', label: 'Price' },
  { id: 'tiers', label: 'Bulk Tiers' },
  { id: 'customer_prices', label: 'Customer Price' },
  { id: 'promotions', label: 'Discounts' },
];

export default function ProductFormModal({
  open,
  editingProduct,
  initialTab = 'general',
  customers,
  categories,
  units,
  hierarchies = [],
  canEdit,
  onClose,
  onSaved,
  onOpenMetaModal,
}: ProductFormModalProps) {
  const [activeTab, setActiveTab] = useState<FormTab>(initialTab);
  const [saving, setSaving] = useState(false);

  // Step 1: Shared catalog search
  const [medQuery, setMedQuery] = useState('');
  const [medResults, setMedResults] = useState<any[]>([]);
  const [selectedMedicine, setSelectedMedicine] = useState<any | null>(null);
  const [searchedOnce, setSearchedOnce] = useState(false);

  // Request new medicine modal state
  const [showRequestForm, setShowRequestForm] = useState(false);
  const [reqForm, setReqForm] = useState({
    name: '',
    genericName: '',
    strength: '',
    dosageForm: 'Tablet',
    manufacturer: '',
    category: 'General',
    notes: '',
  });

  // Step 2: Product fields
  const [general, setGeneral] = useState({
    sku: '',
    barcode: '',
    brandName: '',
    wholesaleCategory: '',
    description: '',
    imagesText: '',
    status: 'inactive',
    coldChain: false,
    efdaRegistrationNumber: '',
    efdaExpiryDate: '',
  });

  const [packaging, setPackaging] = useState({
    baseUnit: 'Tablet',
    levels: [
      { name: 'Strip', conversionFactor: 10 },
      { name: 'Box', conversionFactor: 100 },
      { name: 'Carton', conversionFactor: 2000 },
    ],
    sellingUnit: 'Box',
  });

  const [pricing, setPricing] = useState({
    wholesalePrice: '',
    moq: '1',
    vatExempt: false,
    reorderLevel: '20',
  });

  const [tiers, setTiers] = useState<Array<{ minQty: string; maxQty: string; unitPrice: string }>>([]);
  const [customerRules, setCustomerRules] = useState<any[]>([]);
  const [promoRules, setPromoRules] = useState<any[]>([]);

  const [newCustRule, setNewCustRule] = useState({
    wholesaleCustomerId: '',
    customerGroup: '',
    unitPrice: '',
    validFrom: '',
    validTo: '',
  });

  const [newPromo, setNewPromo] = useState({
    label: '',
    discountType: 'percent' as 'percent' | 'fixed',
    discountValue: '',
    validFrom: '',
    validTo: '',
  });

  // Pricing Preview Box
  const [previewQty, setPreviewQty] = useState('1');
  const [previewCustomerId, setPreviewCustomerId] = useState('');
  const [previewResult, setPreviewResult] = useState<{ unitPrice: number; basePrice: number; ruleSource: string } | null>(null);
  const [selectedHierarchyType, setSelectedHierarchyType] = useState('');

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setActiveTab(initialTab);
    setPreviewResult(null);
    setSelectedHierarchyType('');

    if (editingProduct) {
      setSelectedMedicine(editingProduct.medicineId || null);
      setMedQuery(editingProduct.medicineId?.name || '');
      setGeneral({
        sku: editingProduct.sku || '',
        barcode: editingProduct.barcode || '',
        brandName: editingProduct.brandName || '',
        wholesaleCategory: editingProduct.wholesaleCategory || editingProduct.medicineId?.category || '',
        description: editingProduct.description || '',
        imagesText: (editingProduct.images || []).join(', '),
        status: editingProduct.status || 'inactive',
        coldChain: Boolean(editingProduct.coldChain),
        efdaRegistrationNumber: editingProduct.efdaRegistrationNumber || '',
        efdaExpiryDate: editingProduct.efdaExpiryDate ? String(editingProduct.efdaExpiryDate).slice(0, 10) : '',
      });
      setPackaging({
        baseUnit: editingProduct.packaging?.baseUnit || editingProduct.medicineId?.dosageForm || 'Tablet',
        levels: editingProduct.packaging?.levels?.length
          ? editingProduct.packaging.levels
          : [
              { name: 'Strip', conversionFactor: 10 },
              { name: 'Box', conversionFactor: 100 },
            ],
        sellingUnit: editingProduct.packaging?.sellingUnit || editingProduct.unitOfMeasurement || 'Box',
      });
      setPricing({
        wholesalePrice: String(editingProduct.wholesalePrice ?? ''),
        moq: String(editingProduct.moq ?? 1),
        vatExempt: Boolean(editingProduct.vatExempt),
        reorderLevel: String(editingProduct.reorderLevel ?? 20),
      });
      setPreviewQty(String(editingProduct.moq || 1));

      // Load existing pricing rules for this product
      api
        .get(`/wholesaler/catalog/pricing-rules?wholesaleProductId=${editingProduct._id}`)
        .then((res) => {
          if (cancelled) return;
          const all = res.rules || [];
          setTiers(
            all
              .filter((r: any) => r.ruleType === 'bulk_tier')
              .map((r: any) => ({
                minQty: String(r.minQty),
                maxQty: r.maxQty ? String(r.maxQty) : '',
                unitPrice: String(r.unitPrice ?? ''),
              }))
          );
          setCustomerRules(all.filter((r: any) => r.ruleType === 'customer_specific'));
          setPromoRules(all.filter((r: any) => r.ruleType === 'promotional'));
        })
        .catch(() => {});
    } else {
      setSelectedMedicine(null);
      setMedQuery('');
      setMedResults([]);
      setSearchedOnce(false);
      setGeneral({
        sku: '',
        barcode: '',
        brandName: '',
        wholesaleCategory: '',
        description: '',
        imagesText: '',
        status: 'inactive',
        coldChain: false,
        efdaRegistrationNumber: '',
        efdaExpiryDate: '',
      });
      setPackaging({
        baseUnit: 'Tablet',
        levels: [
          { name: 'Strip', conversionFactor: 10 },
          { name: 'Box', conversionFactor: 100 },
          { name: 'Carton', conversionFactor: 2000 },
        ],
        sellingUnit: 'Box',
      });
      setPricing({ wholesalePrice: '', moq: '1', vatExempt: false, reorderLevel: '20' });
      setTiers([]);
      setCustomerRules([]);
      setPromoRules([]);
      api
        .get('/wholesaler/catalog/products/next-sku')
        .then((res) => {
          if (cancelled) return;
          if (res?.sku) {
            setGeneral((g) => ({ ...g, sku: g.sku || res.sku }));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [open, editingProduct, initialTab]);

  if (!open) return null;

  const searchSharedCatalog = async (q: string) => {
    setMedQuery(q);
    if (q.trim().length < 2) {
      setMedResults([]);
      setSearchedOnce(false);
      return;
    }
    try {
      const res = await api.get(`/wholesaler/catalog/medicines/search?q=${encodeURIComponent(q)}`);
      setMedResults(res.medicines || []);
      setSearchedOnce(true);
    } catch {
      setMedResults([]);
    }
  };

  const applyHierarchy = (h: any) => {
    if (!h) return;
    setSelectedHierarchyType(h.medicineType);
    setPackaging({
      baseUnit: h.baseUnit,
      levels: (h.levels || []).map((l: any) => ({ name: l.name, conversionFactor: l.conversionFactor })),
      sellingUnit: h.defaultSellingUnit || h.levels?.[0]?.name || h.baseUnit,
    });
  };

  const handleSelectMedicine = (m: any) => {
    setSelectedMedicine(m);
    setMedQuery(m.name);
    setMedResults([]);
    setGeneral((g) => ({
      ...g,
      brandName: g.brandName || m.name,
      wholesaleCategory: g.wholesaleCategory || m.category || '',
      efdaRegistrationNumber: g.efdaRegistrationNumber || m.efdaRegistrationNumber || '',
      efdaExpiryDate: g.efdaExpiryDate || (m.efdaExpiryDate ? String(m.efdaExpiryDate).slice(0, 10) : ''),
    }));
    const df = String(m.dosageForm || '').toLowerCase();
    const matched = hierarchies.find(
      (h) =>
        h.medicineType.toLowerCase() === df ||
        h.medicineType.toLowerCase().startsWith(df) ||
        df.startsWith(h.baseUnit.toLowerCase())
    );
    if (matched) {
      applyHierarchy(matched);
    } else {
      setPackaging((p) => ({ ...p, baseUnit: m.dosageForm || 'Unit' }));
    }
  };

  const submitNewMedicineRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/catalog/medicine-requests', reqForm);
      toast.success('Catalog request sent to platform admin for approval');
      setShowRequestForm(false);
      setReqForm({ name: '', genericName: '', strength: '', dosageForm: 'Tablet', manufacturer: '', category: 'General', notes: '' });
    } catch (err: any) {
      toast.error(err?.message || 'Failed to submit catalog request');
    }
  };

  const handleSaveProduct = async () => {
    if (!selectedMedicine) {
      toast.error('Step 1: Please select an existing medicine from the shared catalog');
      return;
    }
    if (!pricing.wholesalePrice || Number(pricing.wholesalePrice) <= 0) {
      toast.error('Base wholesale price must be above 0');
      setActiveTab('pricing');
      return;
    }
    if (!pricing.moq || Number(pricing.moq) < 1) {
      toast.error('MOQ must be at least 1');
      setActiveTab('pricing');
      return;
    }

    const payload = {
      medicineId: selectedMedicine._id,
      sku: general.sku.trim(),
      barcode: general.barcode.trim(),
      brandName: general.brandName.trim(),
      wholesaleCategory: general.wholesaleCategory.trim(),
      description: general.description.trim(),
      images: general.imagesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      status: general.status,
      coldChain: general.coldChain,
      efdaRegistrationNumber: general.efdaRegistrationNumber.trim(),
      efdaExpiryDate: general.efdaExpiryDate || null,
      packaging,
      unitOfMeasurement: packaging.sellingUnit,
      wholesalePrice: Number(pricing.wholesalePrice),
      moq: Number(pricing.moq),
      vatExempt: pricing.vatExempt,
      reorderLevel: Number(pricing.reorderLevel || 20),
      quantityTiers: tiers.map((t) => ({
        minQty: Number(t.minQty),
        maxQty: t.maxQty ? Number(t.maxQty) : null,
        unitPrice: Number(t.unitPrice),
      })),
    };

    setSaving(true);
    try {
      if (editingProduct) {
        await api.put(`/wholesaler/catalog/products/${editingProduct._id}`, payload);
        await api.put(`/wholesaler/catalog/pricing-rules/bulk-tiers/${editingProduct._id}`, {
          tiers: payload.quantityTiers,
        });
        toast.success('Product & quantity tiers updated');
      } else {
        await api.post('/wholesaler/catalog/products', payload);
        toast.success('Wholesale product added');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const addCustomerPrice = async () => {
    if (!editingProduct) {
      toast.error('Save the product first before adding customer-specific prices');
      return;
    }
    if (newCustRule.validFrom && newCustRule.validTo && new Date(newCustRule.validTo) <= new Date(newCustRule.validFrom)) {
      toast.error('"Valid to" must come after "Valid from"');
      return;
    }
    try {
      const res = await api.post('/wholesaler/catalog/pricing-rules', {
        wholesaleProductId: editingProduct._id,
        ruleType: 'customer_specific',
        wholesaleCustomerId: newCustRule.wholesaleCustomerId || null,
        customerGroup: newCustRule.customerGroup || '',
        unitPrice: Number(newCustRule.unitPrice),
        validFrom: newCustRule.validFrom || null,
        validTo: newCustRule.validTo || null,
      });
      setCustomerRules((prev) => [res.rule, ...prev]);
      setNewCustRule({ wholesaleCustomerId: '', customerGroup: '', unitPrice: '', validFrom: '', validTo: '' });
      toast.success('Customer price rule added');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add customer price');
    }
  };

  const addPromotion = async () => {
    if (!editingProduct) {
      toast.error('Save the product first before adding promotions');
      return;
    }
    if (newPromo.validFrom && newPromo.validTo && new Date(newPromo.validTo) <= new Date(newPromo.validFrom)) {
      toast.error('"Valid to" must come after "Valid from"');
      return;
    }
    try {
      const res = await api.post('/wholesaler/catalog/pricing-rules', {
        wholesaleProductId: editingProduct._id,
        ruleType: 'promotional',
        label: newPromo.label || 'Promotion',
        discountPercent: newPromo.discountType === 'percent' ? Number(newPromo.discountValue) : 0,
        discountAmount: newPromo.discountType === 'fixed' ? Number(newPromo.discountValue) : 0,
        validFrom: newPromo.validFrom || null,
        validTo: newPromo.validTo || null,
      });
      setPromoRules((prev) => [res.rule, ...prev]);
      setNewPromo({ label: '', discountType: 'percent', discountValue: '', validFrom: '', validTo: '' });
      toast.success('Promotion added');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add promotion');
    }
  };

  const deleteRule = async (id: string, type: 'customer' | 'promo') => {
    try {
      await api.delete(`/wholesaler/catalog/pricing-rules/${id}`);
      if (type === 'customer') setCustomerRules((prev) => prev.filter((r) => r._id !== id));
      else setPromoRules((prev) => prev.filter((r) => r._id !== id));
      toast.success('Rule removed');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete rule');
    }
  };

  const runPreview = async () => {
    const qty = Number(previewQty || 1);
    if (editingProduct) {
      try {
        const res = await api.post('/wholesaler/catalog/pricing-rules/preview', {
          wholesaleProductId: editingProduct._id,
          quantity: qty,
          wholesaleCustomerId: previewCustomerId || null,
        });
        setPreviewResult(res);
      } catch (err: any) {
        toast.error(err?.message || 'Preview failed');
      }
    } else {
      // Local preview before initial product save
      const base = Number(pricing.wholesalePrice || 0);
      const matchingTier = tiers
        .filter((t) => qty >= Number(t.minQty) && (!t.maxQty || qty <= Number(t.maxQty)))
        .sort((a, b) => Number(b.minQty) - Number(a.minQty))[0];
      if (matchingTier && Number(matchingTier.unitPrice) > 0) {
        setPreviewResult({ unitPrice: Number(matchingTier.unitPrice), basePrice: base, ruleSource: 'bulk_tier' });
      } else {
        setPreviewResult({ unitPrice: base, basePrice: base, ruleSource: 'base_price' });
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-[#D4E3EB] w-full max-w-4xl shadow-xl my-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2EFF5] flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {editingProduct ? `Edit Product — ${editingProduct.sku}` : 'Add Product'}
            </h2>
            <p className="text-xs text-slate-500">Pick a medicine, set pack size, and set price</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Step 1: Find Medicine */}
          <div className="bg-slate-50 rounded-xl border border-[#D4E3EB] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-[#0C4A6E]">1. Find Medicine</span>
              {!editingProduct && (
                <button
                  type="button"
                  onClick={() => setShowRequestForm((s) => !s)}
                  className="text-xs font-semibold text-[#0C4A6E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Send size={12} /> Request medicine
                </button>
              )}
            </div>

            {!editingProduct && (
              <div className="relative">
                <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={medQuery}
                  onChange={(e) => searchSharedCatalog(e.target.value)}
                  placeholder='Search medicine (e.g. "Paracetamol 500mg")...'
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4E3EB] bg-white text-sm"
                />
                {medResults.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-[#D4E3EB] rounded-xl shadow-lg max-h-48 overflow-y-auto">
                    {medResults.map((m) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => handleSelectMedicine(m)}
                        className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-sm border-b border-slate-100 last:border-0"
                      >
                        <span className="font-semibold">{m.name}</span> · {m.strength} · {m.dosageForm} ({m.manufacturer})
                      </button>
                    ))}
                  </div>
                )}
                {searchedOnce && medResults.length === 0 && !selectedMedicine && (
                  <div className="mt-2 flex items-center justify-between text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <span>No matching medicine found in shared catalog.</span>
                    <button
                      type="button"
                      onClick={() => {
                        setReqForm((r) => ({ ...r, name: medQuery }));
                        setShowRequestForm(true);
                      }}
                      className="font-bold text-[#0C4A6E] underline cursor-pointer"
                    >
                      Request new medicine
                    </button>
                  </div>
                )}
              </div>
            )}

            {showRequestForm && (
              <form onSubmit={submitNewMedicineRequest} className="bg-white rounded-xl border border-[#D4E3EB] p-3 space-y-2">
                <p className="text-xs font-bold text-slate-700">Request New Shared Medicine (Sent to Platform Admin)</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input required value={reqForm.name} onChange={(e) => setReqForm({ ...reqForm, name: e.target.value })} placeholder="Medicine Name *" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input required value={reqForm.genericName} onChange={(e) => setReqForm({ ...reqForm, genericName: e.target.value })} placeholder="Generic Name *" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input required value={reqForm.strength} onChange={(e) => setReqForm({ ...reqForm, strength: e.target.value })} placeholder="Strength (e.g. 500mg) *" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input required value={reqForm.dosageForm} onChange={(e) => setReqForm({ ...reqForm, dosageForm: e.target.value })} placeholder="Dosage Form *" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input value={reqForm.manufacturer} onChange={(e) => setReqForm({ ...reqForm, manufacturer: e.target.value })} placeholder="Manufacturer" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input value={reqForm.category} onChange={(e) => setReqForm({ ...reqForm, category: e.target.value })} placeholder="Category" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setShowRequestForm(false)} className="px-3 py-1 text-xs text-slate-600 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-3 py-1 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">Submit Request</button>
                </div>
              </form>
            )}

            {selectedMedicine && (
              <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-xs bg-white p-3 rounded-xl border border-[#D4E3EB]">
                <div><span className="text-slate-400 block">Name</span><span className="font-semibold">{selectedMedicine.name}</span></div>
                <div><span className="text-slate-400 block">Generic</span><span className="font-semibold">{selectedMedicine.genericName || '-'}</span></div>
                <div><span className="text-slate-400 block">Strength</span><span className="font-semibold">{selectedMedicine.strength || '-'}</span></div>
                <div><span className="text-slate-400 block">Form</span><span className="font-semibold">{selectedMedicine.dosageForm || '-'}</span></div>
                <div><span className="text-slate-400 block">Manufacturer</span><span className="font-semibold">{selectedMedicine.manufacturer || '-'}</span></div>
                <div><span className="text-slate-400 block">Category</span><span className="font-semibold">{selectedMedicine.category || '-'}</span></div>
              </div>
            )}
          </div>

          {/* Step 2: 6 Tabs */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#E2EFF5] pb-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  activeTab === t.id ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {activeTab === 'general' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>SKU (Auto)</span>
                <input disabled={!canEdit} value={general.sku} onChange={(e) => setGeneral({ ...general, sku: e.target.value })} placeholder="Auto" className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900 font-mono" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Barcode</span>
                <input disabled={!canEdit} value={general.barcode} onChange={(e) => setGeneral({ ...general, barcode: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>EFDA Reg. No.</span>
                <input disabled={!canEdit} value={general.efdaRegistrationNumber} onChange={(e) => setGeneral({ ...general, efdaRegistrationNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>EFDA Expiry</span>
                <input disabled={!canEdit} type="date" value={general.efdaExpiryDate} onChange={(e) => setGeneral({ ...general, efdaExpiryDate: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <div className="flex items-center justify-between">
                  <span>Category</span>
                  {canEdit && onOpenMetaModal && (
                    <button type="button" onClick={() => onOpenMetaModal('categories')} className="text-[11px] font-semibold text-[#0C4A6E] hover:underline cursor-pointer">
                      + Add Category
                    </button>
                  )}
                </div>
                <select disabled={!canEdit} value={general.wholesaleCategory} onChange={(e) => setGeneral({ ...general, wholesaleCategory: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900 bg-white">
                  <option value="">Select...</option>
                  {categories.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Status</span>
                <select disabled={!canEdit} value={general.status} onChange={(e) => setGeneral({ ...general, status: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900 bg-white">
                  <option value="inactive">Inactive</option>
                  <option value="active">Active</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Image URL</span>
                <input disabled={!canEdit} value={general.imagesText} onChange={(e) => setGeneral({ ...general, imagesText: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="md:col-span-2 space-y-1 text-xs font-medium text-slate-600">
                <span>Notes</span>
                <textarea disabled={!canEdit} rows={2} value={general.description} onChange={(e) => setGeneral({ ...general, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input disabled={!canEdit} type="checkbox" checked={general.coldChain} onChange={(e) => setGeneral({ ...general, coldChain: e.target.checked })} />
                Needs cold storage
              </label>
            </div>
          )}

          {activeTab === 'packaging' && (
            <div className="space-y-4">
              {hierarchies.length > 0 && (
                <div className="bg-slate-50 border border-[#D4E3EB] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                    <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">Pack Template:</span>
                    <select
                      disabled={!canEdit}
                      value={selectedHierarchyType}
                      onChange={(e) => {
                        const found = hierarchies.find((h) => h.medicineType === e.target.value);
                        if (found) applyHierarchy(found);
                      }}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-[#D4E3EB] bg-white text-xs"
                    >
                      <option value="">Choose medicine type...</option>
                      {hierarchies.map((h) => (
                        <option key={h.medicineType} value={h.medicineType}>
                          {h.medicineType} ({[...h.levels.map((l: any) => l.name).reverse(), h.baseUnit].join(' → ')})
                        </option>
                      ))}
                    </select>
                  </div>
                  {canEdit && selectedHierarchyType && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.put(`/wholesaler/catalog/unit-hierarchies/${encodeURIComponent(selectedHierarchyType)}`, {
                            baseUnit: packaging.baseUnit,
                            levels: packaging.levels,
                            defaultSellingUnit: packaging.sellingUnit,
                          });
                          toast.success(`Saved default pack sizes for ${selectedHierarchyType}`);
                        } catch (err: any) {
                          toast.error(err?.message || 'Failed to save default');
                        }
                      }}
                      className="text-xs font-semibold text-[#0C4A6E] hover:underline cursor-pointer"
                    >
                      Save as my default
                    </button>
                  )}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <div className="flex items-center justify-between">
                    <span>Smallest Unit</span>
                    {canEdit && onOpenMetaModal && (
                      <button type="button" onClick={() => onOpenMetaModal('units')} className="text-[11px] font-semibold text-[#0C4A6E] hover:underline cursor-pointer">
                        + Add Unit
                      </button>
                    )}
                  </div>
                  <select
                    disabled={!canEdit}
                    value={packaging.baseUnit}
                    onChange={(e) => setPackaging({ ...packaging, baseUnit: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900 bg-white"
                  >
                    {Array.from(new Set([packaging.baseUnit, ...units.map((u) => u.name)])).filter(Boolean).map((uName) => (
                      <option key={uName} value={uName}>{uName}</option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs font-medium text-slate-600">
                  <span>Sell By</span>
                  <select disabled={!canEdit} value={packaging.sellingUnit} onChange={(e) => setPackaging({ ...packaging, sellingUnit: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900 bg-white">
                    {Array.from(new Set([packaging.baseUnit, ...packaging.levels.map((l) => l.name)])).filter(Boolean).map((u) => (
                      <option key={u} value={u}>{u}</option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">Pack Sizes (per {packaging.baseUnit})</span>
                  {canEdit && (
                    <div className="flex items-center gap-3">
                      {onOpenMetaModal && (
                        <button type="button" onClick={() => onOpenMetaModal('units')} className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer">
                          Manage Units
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPackaging({ ...packaging, levels: [...packaging.levels, { name: units.find((u) => !u.isBaseUnit)?.name || 'Pack', conversionFactor: 10 }] })}
                        className="text-xs font-semibold text-[#0C4A6E] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Plus size={13} /> Add Pack
                      </button>
                    </div>
                  )}
                </div>
                {packaging.levels.map((lvl, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      disabled={!canEdit}
                      value={lvl.name}
                      onChange={(e) => {
                        const chosen = e.target.value;
                        const foundUnit = units.find((u) => u.name === chosen);
                        const next = [...packaging.levels];
                        next[idx] = {
                          name: chosen,
                          conversionFactor: foundUnit?.defaultConversionFactor || next[idx].conversionFactor || 10,
                        };
                        setPackaging({ ...packaging, levels: next });
                      }}
                      className="col-span-5 px-3 py-1.5 rounded-lg border border-[#D4E3EB] text-sm bg-white"
                    >
                      {Array.from(new Set([lvl.name, ...units.map((u) => u.name)])).filter(Boolean).map((uName) => (
                        <option key={uName} value={uName}>{uName}</option>
                      ))}
                    </select>
                    <span className="col-span-1 text-center text-xs text-slate-400">=</span>
                    <input
                      disabled={!canEdit}
                      type="number"
                      min={1}
                      value={lvl.conversionFactor}
                      onChange={(e) => {
                        const next = [...packaging.levels];
                        next[idx] = { ...next[idx], conversionFactor: Number(e.target.value) };
                        setPackaging({ ...packaging, levels: next });
                      }}
                      className="col-span-4 px-3 py-1.5 rounded-lg border border-[#D4E3EB] text-sm"
                    />
                    <span className="col-span-1 text-xs text-slate-500">{packaging.baseUnit}</span>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setPackaging({ ...packaging, levels: packaging.levels.filter((_, i) => i !== idx) })}
                        className="col-span-1 text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'pricing' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Price per {packaging.sellingUnit} (ETB) *</span>
                <input disabled={!canEdit} type="number" step="0.01" min="0.01" value={pricing.wholesalePrice} onChange={(e) => setPricing({ ...pricing, wholesalePrice: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Min Order Qty ({packaging.sellingUnit}) *</span>
                <input disabled={!canEdit} type="number" min="1" value={pricing.moq} onChange={(e) => setPricing({ ...pricing, moq: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="space-y-1 text-xs font-medium text-slate-600">
                <span>Low Stock Alert</span>
                <input disabled={!canEdit} type="number" min="0" value={pricing.reorderLevel} onChange={(e) => setPricing({ ...pricing, reorderLevel: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 md:col-span-3">
                <input disabled={!canEdit} type="checkbox" checked={pricing.vatExempt} onChange={(e) => setPricing({ ...pricing, vatExempt: e.target.checked })} />
                Tax free (no VAT)
              </label>
            </div>
          )}

          {activeTab === 'tiers' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <p className="text-xs text-slate-500">Lower prices for larger orders (e.g., 1–49, 50–99, 100+).</p>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setTiers([...tiers, { minQty: '', maxQty: '', unitPrice: '' }])}
                    className="px-3 py-1 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={13} /> Add Tier
                  </button>
                )}
              </div>
              {tiers.map((t, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input disabled={!canEdit} type="number" min={1} value={t.minQty} onChange={(e) => { const n = [...tiers]; n[idx].minQty = e.target.value; setTiers(n); }} placeholder="From Qty" className="col-span-3 px-3 py-1.5 rounded-lg border border-[#D4E3EB] text-sm" />
                  <input disabled={!canEdit} type="number" min={1} value={t.maxQty} onChange={(e) => { const n = [...tiers]; n[idx].maxQty = e.target.value; setTiers(n); }} placeholder="To Qty (optional)" className="col-span-4 px-3 py-1.5 rounded-lg border border-[#D4E3EB] text-sm" />
                  <input disabled={!canEdit} type="number" step="0.01" value={t.unitPrice} onChange={(e) => { const n = [...tiers]; n[idx].unitPrice = e.target.value; setTiers(n); }} placeholder="Price (ETB)" className="col-span-4 px-3 py-1.5 rounded-lg border border-[#D4E3EB] text-sm" />
                  {canEdit && (
                    <button type="button" onClick={() => setTiers(tiers.filter((_, i) => i !== idx))} className="col-span-1 text-rose-600 cursor-pointer"><Trash2 size={14} /></button>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'customer_prices' && (
            <div className="space-y-3">
              {canEdit && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end bg-slate-50 p-3 rounded-xl">
                  <select value={newCustRule.wholesaleCustomerId} onChange={(e) => setNewCustRule({ ...newCustRule, wholesaleCustomerId: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs bg-white">
                    <option value="">Any / Group</option>
                    {customers.map((c) => <option key={c._id} value={c._id}>{c.pharmacyName}</option>)}
                  </select>
                  <input value={newCustRule.customerGroup} onChange={(e) => setNewCustRule({ ...newCustRule, customerGroup: e.target.value })} placeholder="Or Region/Group" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input type="number" step="0.01" value={newCustRule.unitPrice} onChange={(e) => setNewCustRule({ ...newCustRule, unitPrice: e.target.value })} placeholder="Price (ETB)" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input type="date" value={newCustRule.validFrom} onChange={(e) => setNewCustRule({ ...newCustRule, validFrom: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input type="date" value={newCustRule.validTo} onChange={(e) => setNewCustRule({ ...newCustRule, validTo: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <button type="button" onClick={addCustomerPrice} className="px-3 py-1.5 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">Add Price</button>
                </div>
              )}
              <div className="divide-y divide-slate-100 text-xs">
                {customerRules.map((r) => (
                  <div key={r._id} className="py-2 flex justify-between items-center">
                    <span>{r.wholesaleCustomerId?.pharmacyName || r.customerGroup || 'Customer'} — <b>{r.unitPrice} ETB</b></span>
                    {canEdit && <button type="button" onClick={() => deleteRule(r._id, 'customer')} className="text-rose-600 cursor-pointer"><Trash2 size={14} /></button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="space-y-3">
              {canEdit && (
                <div className="grid grid-cols-1 md:grid-cols-6 gap-2 items-end bg-slate-50 p-3 rounded-xl">
                  <input value={newPromo.label} onChange={(e) => setNewPromo({ ...newPromo, label: e.target.value })} placeholder="Promo Name" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <select value={newPromo.discountType} onChange={(e) => setNewPromo({ ...newPromo, discountType: e.target.value as any })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs bg-white">
                    <option value="percent">% Discount</option>
                    <option value="fixed">Fixed ETB Off</option>
                  </select>
                  <input type="number" step="0.01" value={newPromo.discountValue} onChange={(e) => setNewPromo({ ...newPromo, discountValue: e.target.value })} placeholder="Value" className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input type="date" value={newPromo.validFrom} onChange={(e) => setNewPromo({ ...newPromo, validFrom: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <input type="date" value={newPromo.validTo} onChange={(e) => setNewPromo({ ...newPromo, validTo: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] text-xs" />
                  <button type="button" onClick={addPromotion} className="px-3 py-1.5 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">Add Promo</button>
                </div>
              )}
              <div className="divide-y divide-slate-100 text-xs">
                {promoRules.map((r) => (
                  <div key={r._id} className="py-2 flex justify-between items-center">
                    <span>{r.label || 'Promo'} — {r.discountPercent > 0 ? `${r.discountPercent}% off` : `${r.discountAmount} ETB off`}</span>
                    {canEdit && <button type="button" onClick={() => deleteRule(r._id, 'promo')} className="text-rose-600 cursor-pointer"><Trash2 size={14} /></button>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Price Check */}
          <div className="bg-[#E2EFF5]/60 rounded-xl border border-[#D4E3EB] p-4 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0C4A6E]">
              <Calculator size={14} /> Price Check
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2 items-center">
              <input type="number" min={1} value={previewQty} onChange={(e) => setPreviewQty(e.target.value)} placeholder="Qty" className="px-3 py-1.5 rounded-lg border border-[#D4E3EB] bg-white text-xs" />
              <select value={previewCustomerId} onChange={(e) => setPreviewCustomerId(e.target.value)} className="px-3 py-1.5 rounded-lg border border-[#D4E3EB] bg-white text-xs">
                <option value="">Any Pharmacy</option>
                {customers.map((c) => <option key={c._id} value={c._id}>{c.pharmacyName}</option>)}
              </select>
              <button type="button" onClick={runPreview} className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer">
                Check Price
              </button>
              {previewResult && (
                <div className="text-xs font-semibold text-slate-900">
                  Unit Price: <span className="text-[#0C4A6E] text-sm">{previewResult.unitPrice} ETB</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-[#E2EFF5] flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#D4E3EB] text-sm font-medium cursor-pointer">Cancel</button>
          {canEdit && (
            <button type="button" onClick={handleSaveProduct} disabled={saving} className="px-5 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

