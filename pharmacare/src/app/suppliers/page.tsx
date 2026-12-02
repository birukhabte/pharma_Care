'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import TablePagination from '@/components/ui/TablePagination';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  Truck,
  CheckCircle,
  AlertTriangle,
  Clock,
  Search,
  Filter,
  Plus,
  Phone,
  Mail,
  MapPin,
  Star,
  ArrowUpDown,
  X,
  Loader2,
} from 'lucide-react';

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  category: string;
  rating: number;
  totalOrders: number;
  pendingOrders: number;
  lastOrderDate: string;
  status: 'active' | 'inactive' | 'pending';
}

const suppliersData: Supplier[] = [
  { id: 'SUP001', name: 'MedLine Pharmaceuticals', contactPerson: 'Suresh Kumar', phone: '+91 98765 43210', email: 'suresh@medline.in', city: 'Mumbai', category: 'Generics', rating: 4.8, totalOrders: 142, pendingOrders: 2, lastOrderDate: '2026-03-30', status: 'active' },
  { id: 'SUP002', name: 'HealthFirst Distributors', contactPerson: 'Priya Menon', phone: '+91 87654 32109', email: 'priya@healthfirst.in', city: 'Bangalore', category: 'OTC & Vitamins', rating: 4.5, totalOrders: 98, pendingOrders: 1, lastOrderDate: '2026-03-28', status: 'active' },
  { id: 'SUP003', name: 'PharmaHub India', contactPerson: 'Rajesh Nair', phone: '+91 76543 21098', email: 'rajesh@pharmahub.in', city: 'Chennai', category: 'Antibiotics', rating: 4.2, totalOrders: 75, pendingOrders: 0, lastOrderDate: '2026-03-20', status: 'active' },
  { id: 'SUP004', name: 'CureWell Supplies', contactPerson: 'Anita Sharma', phone: '+91 65432 10987', email: 'anita@curewell.in', city: 'Delhi', category: 'Surgical & Devices', rating: 3.9, totalOrders: 54, pendingOrders: 3, lastOrderDate: '2026-03-15', status: 'pending' },
  { id: 'SUP005', name: 'BioMed Traders', contactPerson: 'Vikram Singh', phone: '+91 54321 09876', email: 'vikram@biomed.in', city: 'Hyderabad', category: 'Injectables', rating: 4.6, totalOrders: 110, pendingOrders: 0, lastOrderDate: '2026-03-25', status: 'active' },
  { id: 'SUP006', name: 'NovaChem Pharma', contactPerson: 'Deepa Iyer', phone: '+91 43210 98765', email: 'deepa@novachem.in', city: 'Pune', category: 'Generics', rating: 3.5, totalOrders: 32, pendingOrders: 0, lastOrderDate: '2026-01-10', status: 'inactive' },
  { id: 'SUP007', name: 'AlphaRx Distributors', contactPerson: 'Mohan Das', phone: '+91 32109 87654', email: 'mohan@alpharx.in', city: 'Kolkata', category: 'Antidiabetics', rating: 4.3, totalOrders: 67, pendingOrders: 1, lastOrderDate: '2026-03-22', status: 'active' },
  { id: 'SUP008', name: 'ZenPharma Wholesale', contactPerson: 'Kavitha Reddy', phone: '+91 21098 76543', email: 'kavitha@zenpharma.in', city: 'Ahmedabad', category: 'Cardiovascular', rating: 4.7, totalOrders: 89, pendingOrders: 2, lastOrderDate: '2026-03-29', status: 'active' },
];

const statusConfig = {
  active: { label: 'Active', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  inactive: { label: 'Inactive', color: 'bg-slate-100 text-slate-500', dot: 'bg-slate-400' },
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
};

type SortKey = 'name' | 'rating' | 'totalOrders' | 'lastOrderDate';

interface AddSupplierModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

function AddSupplierModal({ onClose, onSuccess }: AddSupplierModalProps) {
  const { t } = useTranslation();
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '', contactPerson: '', phone: '', email: '', city: '', category: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contactPerson.trim() || !form.phone.trim()) {
      toast.error('Company name, contact person, and phone are required');
      return;
    }
    setSubmitting(true);
    try {
      await api.createSupplier({
        name: form.name.trim(),
        contactPerson: form.contactPerson.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        address: { city: form.city.trim() },
        category: form.category || 'Generics',
        status: 'active',
      });
      toast.success(`Supplier "${form.name.trim()}" registered`);
      onSuccess();
      onClose();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to register supplier');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">{t('suppliers.modal.title')}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
            <X size={18} className="text-slate-500" />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.companyName')} *</label>
                <input required name="name" value={form.name} onChange={handleChange} placeholder={t('suppliers.modal.companyPlaceholder')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.contactPerson')} *</label>
                <input required name="contactPerson" value={form.contactPerson} onChange={handleChange} placeholder={t('suppliers.modal.contactPlaceholder')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.phone')} *</label>
                <input required name="phone" value={form.phone} onChange={handleChange} placeholder={t('suppliers.modal.phonePlaceholder')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.email')}</label>
                <input type="email" name="email" value={form.email} onChange={handleChange} placeholder={t('suppliers.modal.emailPlaceholder')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.city')}</label>
                <input name="city" value={form.city} onChange={handleChange} placeholder={t('suppliers.modal.cityPlaceholder')} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">{t('suppliers.modal.category')}</label>
                <select name="category" value={form.category} onChange={handleChange} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-slate-700">
                  <option value="">{t('suppliers.modal.selectCategory')}</option>
                  <option>Generics</option>
                  <option>Antibiotics</option>
                  <option>OTC &amp; Vitamins</option>
                  <option>Injectables</option>
                  <option>Antidiabetics</option>
                  <option>Cardiovascular</option>
                  <option>Surgical &amp; Devices</option>
                </select>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">{t('actions.cancel')}</button>
            <button type="submit" disabled={submitting} className="px-4 py-2 text-sm font-medium bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50">
              {submitting ? 'Saving...' : t('suppliers.addSupplier')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function SuppliersPage() {
  const { t, locale } = useTranslation();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPOModal, setShowPOModal] = useState(false);
  const [savingPO, setSavingPO] = useState(false);
  const [receivingPOId, setReceivingPOId] = useState<string | null>(null);
  const [togglingSupplierId, setTogglingSupplierId] = useState<string | null>(null);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [poMedicines, setPoMedicines] = useState<Array<{ _id: string; name: string; unitPrice?: number }>>([]);
  const [poProducts, setPoProducts] = useState<Array<{ _id: string; name: string; unitPrice?: number }>>([]);
  const [poMedCategories, setPoMedCategories] = useState<string[]>([]);
  const [poProdCategories, setPoProdCategories] = useState<string[]>([]);
  const [poForm, setPoForm] = useState({
    supplierId: '',
    itemType: 'medicine' as 'medicine' | 'non-medicine',
    itemMode: 'existing' as 'existing' | 'new',
    medicineId: '',
    productId: '',
    newItemName: '',
    category: '',
    unit: 'Tablets',
    quantity: '10',
    unitPrice: '0',
    sellingPrice: '0',
    batchNumber: '',
    productionDate: '',
    expiryDate: '',
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus]);

  useEffect(() => {
    loadSuppliers();
    loadPurchaseOrders();
    api.getMedicines()
      .then((res) => setPoMedicines(res.medicines || res || []))
      .catch(() => {});
    api.getProducts()
      .then((res) => setPoProducts(res.products || res || []))
      .catch(() => {});
    api.getCategories('medicine')
      .then((res) => setPoMedCategories((res.categories || []).map((c: { name: string }) => c.name)))
      .catch(() => {});
    api.getCategories('non-medicine')
      .then((res) => setPoProdCategories((res.categories || []).map((c: { name: string }) => c.name)))
      .catch(() => {});
  }, []);

  const loadPurchaseOrders = async () => {
    try {
      const res = await api.getPurchaseOrders();
      setPurchaseOrders(res.orders || []);
    } catch {
      setPurchaseOrders([]);
    }
  };

  const handleCreatePO = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(poForm.quantity);
    const costPrice = Number(poForm.unitPrice) || 0;
    const sellPrice = Number(poForm.sellingPrice) || costPrice;
    if (!poForm.supplierId || !Number.isFinite(qty) || qty <= 0) {
      toast.error('Please select a supplier and enter a positive quantity');
      return;
    }

    let itemPayload: Record<string, unknown>;
    if (poForm.itemMode === 'existing') {
      if (poForm.itemType === 'medicine') {
        if (!poForm.medicineId) {
          toast.error('Please select a medicine');
          return;
        }
        const med = poMedicines.find((m) => m._id === poForm.medicineId);
        itemPayload = {
          itemType: 'medicine',
          medicineId: poForm.medicineId,
          medicineName: med?.name || 'Medicine',
          quantity: qty,
          unitPrice: costPrice,
          totalPrice: qty * costPrice,
          batchNumber: poForm.batchNumber.trim(),
        };
      } else {
        if (!poForm.productId) {
          toast.error('Please select a product');
          return;
        }
        const prod = poProducts.find((p) => p._id === poForm.productId);
        itemPayload = {
          itemType: 'non-medicine',
          productId: poForm.productId,
          medicineName: prod?.name || 'Product',
          quantity: qty,
          unitPrice: costPrice,
          totalPrice: qty * costPrice,
        };
      }
    } else {
      if (!poForm.newItemName.trim() || !poForm.category) {
        toast.error('Please enter item name and category');
        return;
      }
      itemPayload = {
        itemType: poForm.itemType,
        medicineName: poForm.newItemName.trim(),
        category: poForm.category,
        unit: poForm.unit.trim() || (poForm.itemType === 'medicine' ? 'Tablets' : 'Pieces'),
        quantity: qty,
        unitPrice: costPrice,
        sellingPrice: sellPrice,
        totalPrice: qty * costPrice,
        batchNumber: poForm.batchNumber.trim(),
        productionDate: poForm.productionDate || undefined,
        expiryDate: poForm.expiryDate || undefined,
      };
    }

    const total = qty * costPrice;
    setSavingPO(true);
    try {
      await api.createPurchaseOrder({
        orderNumber: `PO-${Date.now().toString().slice(-6)}`,
        supplierId: poForm.supplierId,
        status: 'ordered',
        items: [itemPayload],
        subtotal: total,
        totalAmount: total,
      });
      toast.success('Purchase order created');
      setShowPOModal(false);
      await loadPurchaseOrders();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to create purchase order');
    } finally {
      setSavingPO(false);
    }
  };

  const handleReceivePO = async (poId: string) => {
    setReceivingPOId(poId);
    try {
      await api.receivePurchaseOrder(poId);
      toast.success('Stock received and inventory updated');
      await loadPurchaseOrders();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to receive purchase order');
    } finally {
      setReceivingPOId(null);
    }
  };

  const loadSuppliers = async () => {
    try {
      const startTime = performance.now();
      const response = await api.getSuppliers();
      const endTime = performance.now();
      console.log(`Suppliers API call took ${(endTime - startTime).toFixed(2)}ms`);
      
      // The API returns { suppliers: [...], totalPages, currentPage, total }
      const data = response.suppliers || response;
      console.log(`Loaded ${data.length} suppliers`);
      
      setSuppliers(data.map((s: any) => ({
        id: s._id,
        name: s.name,
        contactPerson: s.contactPerson,
        phone: s.phone,
        email: s.email,
        city: s.address?.city || '',
        category: s.category,
        rating: s.rating || 0,
        totalOrders: s.totalOrders || 0,
        pendingOrders: 0, // Not in database yet
        lastOrderDate: s.lastOrderDate || s.createdAt ? new Date(s.lastOrderDate || s.createdAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: s.status,
      })));
    } catch (error: any) {
      console.error('Suppliers load error:', error);
      toast.error(t('suppliers.offlineWarning', { error: error.message || t('suppliers.loadFailed') }));
      setSuppliers(suppliersData);
    } finally {
      setLoading(false);
    }
  };

  // Memoize expensive calculations
  const { activeCount, pendingCount, inactiveCount, totalPendingOrders } = React.useMemo(() => ({
    activeCount: suppliers.filter((s) => s.status === 'active').length,
    pendingCount: suppliers.filter((s) => s.status === 'pending').length,
    inactiveCount: suppliers.filter((s) => s.status === 'inactive').length,
    totalPendingOrders: suppliers.reduce((sum, s) => sum + s.pendingOrders, 0),
  }), [suppliers]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  // Memoize filtered and sorted data
  const filtered = React.useMemo(() => {
    return suppliers
      .filter((s) => {
        const matchSearch =
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.contactPerson.toLowerCase().includes(search.toLowerCase()) ||
          s.category.toLowerCase().includes(search.toLowerCase()) ||
          s.city.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === 'all' || s.status === filterStatus;
        return matchSearch && matchStatus;
      })
      .sort((a, b) => {
        let valA: string | number = a[sortKey];
        let valB: string | number = b[sortKey];
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();
        if (valA < valB) return sortAsc ? -1 : 1;
        if (valA > valB) return sortAsc ? 1 : -1;
        return 0;
      });
  }, [suppliers, search, filterStatus, sortKey, sortAsc]);

  // Memoize star rendering function
  const renderStars = React.useCallback((rating: number) => {
    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={12}
            className={star <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}
          />
        ))}
        <span className="text-xs text-slate-500 ml-1">{rating.toFixed(1)}</span>
      </div>
    );
  }, []);

  if (loading) {
    return (
      <AppLayout>
        <div className="p-6 flex items-center justify-center h-96">
          <div className="flex flex-col items-center gap-3">
            <Loader2 size={32} className="animate-spin text-teal-600" />
            <p className="text-sm text-slate-500">{t('suppliers.loading')}</p>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="p-1 sm:p-4 lg:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('suppliers.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('suppliers.subtitle')}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => {
                const firstActiveSupplier = suppliers.find((s) => s.status === 'active');
                setPoForm({
                  supplierId: firstActiveSupplier?.id || '',
                  itemType: 'medicine',
                  itemMode: poMedicines.length > 0 ? 'existing' : 'new',
                  medicineId: poMedicines[0]?._id || '',
                  productId: poProducts[0]?._id || '',
                  newItemName: '',
                  category: poMedCategories[0] || '',
                  unit: 'Tablets',
                  quantity: '10',
                  unitPrice: String(poMedicines[0]?.unitPrice || 0),
                  sellingPrice: String(poMedicines[0]?.unitPrice || 0),
                  batchNumber: '',
                  productionDate: '',
                  expiryDate: '',
                });
                setShowPOModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-[#1B4353] text-white text-sm font-medium rounded-lg hover:bg-[#153542] transition-colors"
            >
              <Plus size={15} />
              Purchase Stock (PO)
            </button>
            <button
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus size={15} />
              {t('suppliers.addSupplier')}
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
              <Truck size={20} className="text-teal-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">{t('suppliers.totalSuppliers')}</p>
              <p className="text-2xl font-bold text-slate-800">{suppliers.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
              <CheckCircle size={20} className="text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">{t('suppliers.active')}</p>
              <p className="text-2xl font-bold text-slate-800">{activeCount}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
              <Clock size={20} className="text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">{t('suppliers.pendingOrders')}</p>
              <p className="text-2xl font-bold text-amber-600">{totalPendingOrders}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center flex-shrink-0">
              <AlertTriangle size={20} className="text-slate-400" />
            </div>
            <div>
              <p className="text-xs text-slate-500 font-medium">{t('suppliers.inactive')}</p>
              <p className="text-2xl font-bold text-slate-500">{inactiveCount}</p>
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div className="bg-white rounded-xl border border-slate-200">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 border-b border-slate-100">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t('suppliers.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter size={15} className="text-slate-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white text-slate-700"
              >
                <option value="all">{t('suppliers.allStatus')}</option>
                <option value="active">{t('suppliers.active')}</option>
                <option value="pending">{t('suppliers.pending')}</option>
                <option value="inactive">{t('suppliers.inactive')}</option>
              </select>
            </div>
            <span className="text-xs text-slate-400 ml-auto">{t('suppliers.supplierCount', { count: filtered.length })}</span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('name')}>
                      {t('suppliers.table.supplier')} <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('suppliers.table.contact')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('suppliers.table.category')}</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('rating')}>
                      {t('suppliers.table.rating')} <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('totalOrders')}>
                      {t('suppliers.table.orders')} <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('lastOrderDate')}>
                      {t('suppliers.table.lastOrder')} <ArrowUpDown size={12} />
                    </button>
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('suppliers.table.status')}</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-slate-400">
                      {t('suppliers.empty')}
                    </td>
                  </tr>
                ) : (
                  filtered
                    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                    .map((supplier) => {
                    const cfg = statusConfig[supplier.status];
                    return (
                      <tr key={supplier.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800">{supplier.name}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin size={10} /> {supplier.city}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-slate-700 font-medium">{supplier.contactPerson}</p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone size={10} /> {supplier.phone}
                          </p>
                          <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Mail size={10} /> {supplier.email}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-block px-2 py-0.5 bg-teal-50 text-teal-700 text-xs font-medium rounded-full">
                            {supplier.category}
                          </span>
                        </td>
                        <td className="px-4 py-3">{renderStars(supplier.rating)}</td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-700">{supplier.totalOrders}</p>
                          {supplier.pendingOrders > 0 && (
                            <p className="text-xs text-amber-600 font-medium">{t('suppliers.pendingBadge', { count: supplier.pendingOrders })}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-xs">
                          {new Date(supplier.lastOrderDate).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                            {t(`suppliers.${supplier.status}`)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            disabled={togglingSupplierId === supplier.id}
                            onClick={async () => {
                              const nextStatus = supplier.status === 'active' ? 'inactive' : 'active';
                              setTogglingSupplierId(supplier.id);
                              try {
                                await api.updateSupplier(supplier.id, { status: nextStatus });
                                setSuppliers((prev) =>
                                  prev.map((s) => (s.id === supplier.id ? { ...s, status: nextStatus } : s))
                                );
                                toast.success(
                                  nextStatus === 'active'
                                    ? `${supplier.name} activated`
                                    : `${supplier.name} deactivated`
                                );
                              } catch (err: any) {
                                toast.error(err?.message || 'Failed to update supplier status');
                              } finally {
                                setTogglingSupplierId(null);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                              supplier.status === 'active'
                                ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {togglingSupplierId === supplier.id
                              ? 'Updating...'
                              : supplier.status === 'active'
                              ? 'Deactivate'
                              : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {!loading && filtered.length > 0 && (
            <TablePagination
              currentPage={currentPage}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          )}
        </div>
        {/* Purchase Orders Section */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-800">Purchase Orders</h2>
              <p className="text-xs text-slate-500">Order stock from suppliers and receive into inventory</p>
            </div>
            <span className="text-xs font-medium text-slate-500">{purchaseOrders.length} orders</span>
          </div>
          {purchaseOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No purchase orders yet. Click &ldquo;Purchase Stock (PO)&rdquo; to create one.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <th className="px-4 py-3">Order #</th>
                    <th className="px-4 py-3">Supplier</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purchaseOrders.map((po: any) => (
                    <tr key={po._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-medium text-slate-800">{po.orderNumber}</td>
                      <td className="px-4 py-3 text-slate-700">{po.supplierId?.name || 'Supplier'}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {(po.items || []).map((it: any) => `${it.medicineName || 'Item'} × ${it.quantity}`).join(', ')}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                        ETB {Number(po.totalAmount || 0).toFixed(2)}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${
                          po.status === 'received'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}>
                          {po.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {po.status !== 'received' && (
                          <button
                            type="button"
                            onClick={() => handleReceivePO(po._id)}
                            disabled={receivingPOId === po._id}
                            className="px-3 py-1.5 text-xs font-semibold bg-[#1B4353] hover:bg-[#153542] text-white rounded-lg disabled:opacity-50"
                          >
                            {receivingPOId === po._id ? 'Receiving...' : 'Receive Stock'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && <AddSupplierModal onClose={() => setShowModal(false)} onSuccess={loadSuppliers} />}

      {showPOModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Purchase Stock from Supplier</h3>
                <p className="text-xs text-slate-500 mt-0.5">Order existing items or register a new medicine / product</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPOModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreatePO} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Supplier *</label>
                <select
                  required
                  value={poForm.supplierId}
                  onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
                  className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm bg-white"
                >
                  <option value="">Select active supplier</option>
                  {suppliers
                    .filter((s) => s.status === 'active')
                    .map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                </select>
              </div>

              {/* Item Type & Mode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Item Type</label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['medicine', 'non-medicine'] as const).map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() =>
                          setPoForm({
                            ...poForm,
                            itemType: tp,
                            unit: tp === 'medicine' ? 'Tablets' : 'Pieces',
                            category: tp === 'medicine' ? (poMedCategories[0] || '') : (poProdCategories[0] || ''),
                          })
                        }
                        className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                          poForm.itemType === tp ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {tp === 'medicine' ? 'Medicine' : 'Product'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Item Source</label>
                  <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg">
                    {(['existing', 'new'] as const).map((md) => (
                      <button
                        key={md}
                        type="button"
                        onClick={() => setPoForm({ ...poForm, itemMode: md })}
                        className={`py-1.5 text-xs font-semibold rounded-md transition-colors ${
                          poForm.itemMode === md ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {md === 'existing' ? 'Existing' : 'New Item'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {poForm.itemMode === 'existing' ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {poForm.itemType === 'medicine' ? 'Medicine *' : 'Product *'}
                  </label>
                  {poForm.itemType === 'medicine' ? (
                    <select
                      required
                      value={poForm.medicineId}
                      onChange={(e) => {
                        const med = poMedicines.find((m) => m._id === e.target.value);
                        setPoForm({
                          ...poForm,
                          medicineId: e.target.value,
                          unitPrice: String(med?.unitPrice || 0),
                        });
                      }}
                      className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm bg-white"
                    >
                      <option value="">Select medicine</option>
                      {poMedicines.map((m) => (
                        <option key={m._id} value={m._id}>{m.name}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      required
                      value={poForm.productId}
                      onChange={(e) => {
                        const prod = poProducts.find((p) => p._id === e.target.value);
                        setPoForm({
                          ...poForm,
                          productId: e.target.value,
                          unitPrice: String(prod?.unitPrice || 0),
                        });
                      }}
                      className="w-full h-11 px-3 border border-slate-200 rounded-lg text-sm bg-white"
                    >
                      <option value="">Select product</option>
                      {poProducts.map((p) => (
                        <option key={p._id} value={p._id}>{p.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              ) : (
                <div className="space-y-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {poForm.itemType === 'medicine' ? 'Medicine Name *' : 'Product Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={poForm.newItemName}
                      onChange={(e) => setPoForm({ ...poForm, newItemName: e.target.value })}
                      placeholder={poForm.itemType === 'medicine' ? 'e.g. Amoxicillin 500mg' : 'e.g. Digital Thermometer'}
                      className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                      <select
                        required
                        value={poForm.category}
                        onChange={(e) => setPoForm({ ...poForm, category: e.target.value })}
                        className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm"
                      >
                        <option value="">Select category</option>
                        {(poForm.itemType === 'medicine' ? poMedCategories : poProdCategories).map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Unit / Form *</label>
                      <input
                        type="text"
                        required
                        value={poForm.unit}
                        onChange={(e) => setPoForm({ ...poForm, unit: e.target.value })}
                        placeholder="Tablets, Bottles, Pieces"
                        className="w-full h-10 px-3 bg-white border border-slate-200 rounded-lg text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Quantity *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={poForm.quantity}
                    onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Unit Cost (ETB)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={poForm.unitPrice}
                    onChange={(e) => setPoForm({ ...poForm, unitPrice: e.target.value })}
                    className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                {poForm.itemMode === 'new' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Selling Price (ETB)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={poForm.sellingPrice}
                      onChange={(e) => setPoForm({ ...poForm, sellingPrice: e.target.value })}
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                )}
              </div>

              {poForm.itemType === 'medicine' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">Batch Number</label>
                    <input
                      type="text"
                      value={poForm.batchNumber}
                      onChange={(e) => setPoForm({ ...poForm, batchNumber: e.target.value })}
                      placeholder="Auto if empty"
                      className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm font-mono"
                    />
                  </div>
                  {poForm.itemMode === 'new' && (
                    <>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Production Date</label>
                        <input
                          type="date"
                          value={poForm.productionDate}
                          onChange={(e) => setPoForm({ ...poForm, productionDate: e.target.value })}
                          className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">Expiry Date</label>
                        <input
                          type="date"
                          value={poForm.expiryDate}
                          onChange={(e) => setPoForm({ ...poForm, expiryDate: e.target.value })}
                          min={poForm.productionDate || undefined}
                          className="w-full h-10 px-3 border border-slate-200 rounded-lg text-sm"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowPOModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPO}
                  className="px-4 py-2 text-sm font-semibold bg-[#1B4353] hover:bg-[#153542] text-white rounded-lg disabled:opacity-50"
                >
                  {savingPO ? 'Creating...' : 'Create Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
// Commit on 2024-06-7 at 10:29
// Commit on 2024-06-10 at 13:59
// Commit on 2024-06-22 at 12:0
// Commit on 2024-06-29 at 18:58
