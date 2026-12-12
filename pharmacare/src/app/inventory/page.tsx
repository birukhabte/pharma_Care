'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AppLayout from '@/components/AppLayout';
import TablePagination from '@/components/ui/TablePagination';
import BulkUploadPanel, { downloadInventoryTemplate } from './components/BulkUploadPanel';
import StockLevelsView from '@/components/inventory/StockLevelsView';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import { toast } from 'sonner';
import {
  Package,
  AlertTriangle,
  TrendingDown,
  CheckCircle,
  Search,
  Filter,
  RefreshCw,
  ArrowUpDown,
  Pill,
  ShoppingBag,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Upload,
  Download,
  ArrowLeftRight,
  History,
  X,
  Building2,
  MapPin,
} from 'lucide-react';

type ItemType = 'medicine' | 'non-medicine';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  sku: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  unit: string;
  location: string;
  price?: number;
  supplier?: string;
  lastRestocked: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock' | 'overstocked';
  type: ItemType;
  batchNumber?: string;
  productionDate?: string;
  expiryDate?: string;
}

const statusConfig = {
  'in-stock': { label: 'In Stock', color: 'bg-emerald-100 text-emerald-700', dot: 'bg-emerald-500' },
  'low-stock': { label: 'Low Stock', color: 'bg-amber-100 text-amber-700', dot: 'bg-amber-500' },
  'out-of-stock': { label: 'Out of Stock', color: 'bg-red-100 text-red-700', dot: 'bg-red-500' },
  'overstocked': { label: 'Overstocked', color: 'bg-blue-100 text-blue-700', dot: 'bg-blue-500' },
};

type SortKey = 'name' | 'currentStock' | 'category' | 'lastRestocked';

type ViewMode = 'list' | 'stock-levels';

export default function InventoryPage() {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [activeTab, setActiveTab] = useState<ItemType>('medicine');
  const [selectedItemForStockLevels, setSelectedItemForStockLevels] = useState<{ id: string; name: string } | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addModalMode, setAddModalMode] = useState<'single' | 'bulk'>('single');
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [viewingItem, setViewingItem] = useState<InventoryItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [modalCategories, setModalCategories] = useState<Array<{ _id: string; name: string; type: ItemType }>>([]);
  const [loadingModalCategories, setLoadingModalCategories] = useState(false);
  const [categoryForm, setCategoryForm] = useState<{ name: string; type: ItemType; description: string }>({
    name: '',
    type: 'medicine',
    description: '',
  });
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [savingMovement, setSavingMovement] = useState(false);
  const [movementMedSearch, setMovementMedSearch] = useState('');
  const [movementDropdownOpen, setMovementDropdownOpen] = useState(false);
  const [movementModalTab, setMovementModalTab] = useState<'record' | 'history'>('record');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>('all');
  const [movementForm, setMovementForm] = useState({
    medicineId: '',
    type: 'in' as 'in' | 'out' | 'adjustment' | 'return' | 'expired' | 'damaged',
    quantity: '',
    reason: '',
    notes: '',
  });
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [movements, setMovements] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [medicines, setMedicines] = useState<InventoryItem[]>([]);
  const [products, setProducts] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<Array<{ _id: string; name: string; type: ItemType }>>([]);
  const [suppliers, setSuppliers] = useState<Array<{ _id: string; name: string; status?: string }>>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [formData, setFormData] = useState({
    name: '',
    category: '',
    sku: '',
    supplier: '',
    currentStock: '',
    minStock: '',
    maxStock: '',
    unit: '',
    location: '',
    batchNumber: '',
    productionDate: '',
    expiryDate: '',
    price: '',
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus, categoryFilter, activeTab]);

  const loadCategories = async (type: ItemType) => {
    try {
      const response = await api.getCategories(type);
      setCategories(response.categories || []);
    } catch (error) {
      console.error('Failed to load categories:', error);
      setCategories([]);
    }
  };

  // Load suppliers on mount
  useEffect(() => {
    api.getSuppliers()
      .then((res) => {
        const list = res?.suppliers || (Array.isArray(res) ? res : []);
        setSuppliers(list);
      })
      .catch(() => setSuppliers([]));
  }, []);

  // Load data when tab changes
  useEffect(() => {
    setCurrentPage(1);
    setCategoryFilter('all');
    loadCategories(activeTab);
    if (activeTab === 'medicine') {
      loadMedicines();
    } else {
      loadProducts();
    }
  }, [activeTab]);

  const loadMedicines = async () => {
    setLoading(true);
    try {
      console.log('Fetching medicines from API...');
      const response = await api.getMedicines();
      console.log('API Response:', response);

      const data = response.medicines || response;
      console.log('Extracted data:', data);
      console.log(`Loading ${data.length} medicines from database`);

      // Map medicines to inventory item format
      const mappedMedicines: InventoryItem[] = data.map((med: any) => {
        console.log('Mapping medicine:', med);
        return {
          id: med._id || med.id,
          name: med.name,
          category: med.category || 'General',
          sku: med.hsnCode || med._id?.slice(-6).toUpperCase() || 'N/A',
          currentStock: med.stockQty || med.stock || 0,
          minStock: med.reorderLevel || med.minStock || 0,
          maxStock: med.maxStock || 1000,
          unit: med.dosageForm || med.unit || 'Units',
          location: med.location || 'Pharmacy',
          price: med.unitPrice ?? 0,
          supplier: med.supplier && med.supplier !== 'Unknown' ? med.supplier : '',
          lastRestocked: med.updatedAt ? new Date(med.updatedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          status: calculateStatus(med.stockQty || med.stock || 0, med.reorderLevel || med.minStock || 0, med.maxStock || 1000),
          type: 'medicine',
          batchNumber: med.batchNumber || '',
          productionDate: med.productionDate ? new Date(med.productionDate).toISOString().split('T')[0] : undefined,
          expiryDate: med.expiryDate ? new Date(med.expiryDate).toISOString().split('T')[0] : undefined
        };
      });

      console.log('Mapped medicines:', mappedMedicines);
      setMedicines(mappedMedicines);
    } catch (error) {
      console.error('Failed to load medicines:', error);
      // Keep empty array on error
      setMedicines([]);
    } finally {
      setLoading(false);
    }
  };

  const loadProducts = async () => {
    setLoading(true);
    try {
      const response = await api.getProducts();
      const data = response.products || response;

      // Map products to inventory item format
      const mappedProducts: InventoryItem[] = data.map((prod: any) => ({
        id: prod._id,
        name: prod.name,
        category: prod.category,
        sku: prod.sku,
        currentStock: prod.currentStock,
        minStock: prod.minStock,
        maxStock: prod.maxStock,
        unit: prod.unit,
        location: prod.location,
        price: prod.unitPrice ?? prod.price ?? 0,
        supplier: prod.supplier && prod.supplier !== 'Unknown' ? prod.supplier : '',
        lastRestocked: prod.lastRestocked ? new Date(prod.lastRestocked).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        status: prod.status,
        type: 'non-medicine'
      }));

      setProducts(mappedProducts);
    } catch (error) {
      console.error('Failed to load products:', error);
      // Keep empty array on error
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateStatus = (current: number, min: number, max: number): InventoryItem['status'] => {
    if (current === 0) return 'out-of-stock';
    if (current < min) return 'low-stock';
    if (current > max) return 'overstocked';
    return 'in-stock';
  };

  // Reset category filter when switching tabs
  const handleTabChange = (tab: ItemType) => {
    setActiveTab(tab);
    if (tab === 'non-medicine') {
      setCategoryFilter('Medical Supplies');
    } else {
      setCategoryFilter('all');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: '',
      sku: '',
      supplier: '',
      currentStock: '',
      minStock: '',
      maxStock: '',
      unit: '',
      location: '',
      batchNumber: '',
      productionDate: '',
      expiryDate: '',
      price: '',
    });
  };

  const fillAutoCodes = async (tab: ItemType = activeTab) => {
    try {
      if (tab === 'medicine') {
        const codes = await api.getNextMedicineCodes();
        setFormData((prev) => ({
          ...prev,
          sku: codes?.sku || prev.sku,
          batchNumber: codes?.batchNumber || prev.batchNumber,
        }));
      } else {
        const codes = await api.getNextProductCodes();
        setFormData((prev) => ({
          ...prev,
          sku: codes?.sku || prev.sku,
        }));
      }
    } catch {
      // Keep manual entry if offline
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    resetForm();
    setAddModalMode('single');
    setShowAddModal(true);
    fillAutoCodes(activeTab);
  };

  const openBulkUploadModal = () => {
    setEditingItem(null);
    setAddModalMode('bulk');
    setShowAddModal(true);
  };

  const openEditModal = (item: InventoryItem) => {
    setEditingItem(item);
    setAddModalMode('single');
    setFormData({
      name: item.name || '',
      category: item.category || '',
      sku: item.sku || '',
      supplier: item.supplier || '',
      currentStock: String(item.currentStock ?? 0),
      minStock: String(item.minStock ?? 0),
      maxStock: String(item.maxStock ?? 1000),
      unit: item.unit || '',
      location: item.location || 'Pharmacy',
      batchNumber: item.batchNumber || '',
      productionDate: item.productionDate || '',
      expiryDate: item.expiryDate || '',
      price: String(item.price ?? 0),
    });
    setShowAddModal(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const price = parseFloat(formData.price) || 0;
      const stockQty = parseInt(formData.currentStock) || 0;
      const reorderLevel = editingItem?.minStock ?? 10;
      const maxStock = editingItem?.maxStock ?? 1000;

      if (editingItem) {
        if (editingItem.type === 'medicine') {
          await api.updateMedicine(editingItem.id, {
            name: formData.name,
            category: formData.category,
            supplier: formData.supplier || 'Unknown',
            stockQty,
            reorderLevel,
            unitPrice: price,
            costPrice: price * 0.7,
            dosageForm: formData.unit || 'Tablet',
            hsnCode: formData.sku,
            location: formData.location.trim() || 'Pharmacy',
            batchNumber: formData.batchNumber.trim(),
            productionDate: formData.productionDate || undefined,
            expiryDate: formData.expiryDate || undefined,
          });
          await loadMedicines();
        } else {
          await api.updateProduct(editingItem.id, {
            name: formData.name,
            category: formData.category,
            sku: formData.sku,
            supplier: formData.supplier || 'Unknown',
            currentStock: stockQty,
            minStock: reorderLevel,
            maxStock,
            unit: formData.unit,
            location: formData.location,
            unitPrice: price,
          });
          await loadProducts();
        }
        toast.success(`${formData.name} updated successfully`);
      } else if (activeTab === 'medicine') {
        await api.createMedicine({
          name: formData.name,
          genericName: formData.name,
          category: formData.category,
          manufacturer: 'Unknown',
          supplier: formData.supplier || 'Unknown',
          stockQty,
          reorderLevel,
          unitPrice: price,
          costPrice: price * 0.7,
          dosageForm: formData.unit || 'Tablet',
          strength: 'N/A',
          hsnCode: formData.sku,
          location: formData.location.trim() || 'Pharmacy',
          batchNumber: formData.batchNumber.trim(),
          productionDate: formData.productionDate || undefined,
          expiryDate: formData.expiryDate || undefined,
        });
        await loadMedicines();
        toast.success(`${formData.name} added successfully`);
      } else {
        await api.createProduct({
          name: formData.name,
          category: formData.category,
          sku: formData.sku,
          supplier: formData.supplier || 'Unknown',
          currentStock: stockQty,
          minStock: reorderLevel,
          maxStock,
          unit: formData.unit,
          location: formData.location,
          unitPrice: price,
        });
        await loadProducts();
        toast.success(`${formData.name} added successfully`);
      }

      resetForm();
      setEditingItem(null);
      setShowAddModal(false);
    } catch (error: any) {
      console.error('Failed to save item:', error);
      toast.error(error?.message || t('inventory.addFailedAlert'));
    } finally {
      setLoading(false);
    }
  };

  const openCategoryModal = () => {
    setCategoryForm({ name: '', type: activeTab, description: '' });
    setShowCategoryModal(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setDeletingLoading(true);
    try {
      if (deletingItem.type === 'medicine') {
        await api.deleteMedicine(deletingItem.id);
        await loadMedicines();
      } else {
        await api.deleteProduct(deletingItem.id);
        await loadProducts();
      }
      toast.success(`"${deletingItem.name}" deleted`);
      setDeletingItem(null);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete item');
    } finally {
      setDeletingLoading(false);
    }
  };

  const openMovementModal = (medicineId = '') => {
    setMovementForm({
      medicineId: medicineId || medicines[0]?.id || '',
      type: 'in',
      quantity: '',
      reason: '',
      notes: '',
    });
    setMovementMedSearch('');
    setMovementDropdownOpen(false);
    setMovementModalTab('record');
    setHistoryTypeFilter('all');
    setShowMovementModal(true);
  };

  const loadMovementHistory = async () => {
    setLoadingHistory(true);
    try {
      const res = await api.getStockMovements({ limit: 100 });
      setMovements(res?.movements || []);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load stock movement history');
      setMovements([]);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSaveMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(movementForm.quantity);
    if (!movementForm.medicineId || !Number.isFinite(qty) || qty <= 0 || !movementForm.reason.trim()) {
      toast.error('Please select a medicine, positive quantity, and reason');
      return;
    }
    setSavingMovement(true);
    try {
      await api.createStockMovement({
        medicineId: movementForm.medicineId,
        type: movementForm.type,
        quantity: qty,
        reason: movementForm.reason.trim(),
        notes: movementForm.notes.trim(),
      });
      await loadMedicines();
      toast.success('Stock movement recorded');
      setMovementForm((prev) => ({ ...prev, quantity: '', reason: '', notes: '' }));
      setMovementModalTab('history');
      await loadMovementHistory();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to record stock movement');
    } finally {
      setSavingMovement(false);
    }
  };

  useEffect(() => {
    if (!showCategoryModal) return;
    let active = true;
    setLoadingModalCategories(true);
    api.getCategories(categoryForm.type)
      .then((res) => {
        if (active) setModalCategories(res.categories || []);
      })
      .catch(() => {
        if (active) setModalCategories([]);
      })
      .finally(() => {
        if (active) setLoadingModalCategories(false);
      });
    return () => { active = false; };
  }, [showCategoryModal, categoryForm.type]);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) return;
    setSavingCategory(true);
    try {
      await api.createCategory({
        name: categoryForm.name.trim(),
        type: categoryForm.type,
        description: categoryForm.description.trim(),
      });
      await loadCategories(activeTab);
      toast.success(`Category "${categoryForm.name.trim()}" created`);
      setShowCategoryModal(false);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to create category');
    } finally {
      setSavingCategory(false);
    }
  };

  const getCategoryOptions = () => {
    const names = categories.map((c) => c.name);
    if (editingItem?.category && !names.includes(editingItem.category)) {
      return [editingItem.category, ...names];
    }
    return names;
  };

  // Get data based on active tab
  const tabFilteredData = activeTab === 'medicine' ? medicines : products;

  const totalItems = tabFilteredData.length;
  const inStockCount = tabFilteredData.filter((i) => i.status === 'in-stock').length;
  const lowStockCount = tabFilteredData.filter((i) => i.status === 'low-stock').length;
  const outOfStockCount = tabFilteredData.filter((i) => i.status === 'out-of-stock').length;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  // Memoize filtered data for performance
  const filtered = React.useMemo(() => {
    return tabFilteredData
      .filter((item) => {
        const matchSearch =
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.sku.toLowerCase().includes(search.toLowerCase()) ||
          item.category.toLowerCase().includes(search.toLowerCase());
        const matchStatus = filterStatus === 'all' || item.status === filterStatus;
        const matchCategory = categoryFilter === 'all' || item.category === categoryFilter;
        return matchSearch && matchStatus && matchCategory;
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
  }, [tabFilteredData, search, filterStatus, categoryFilter, sortKey, sortAsc]);

  const displayedItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getStockBarWidth = (current: number, max: number) => {
    const pct = Math.min((current / max) * 100, 100);
    return `${pct}%`;
  };

  const getStockBarColor = (status: InventoryItem['status']) => {
    switch (status) {
      case 'in-stock': return 'bg-emerald-500';
      case 'low-stock': return 'bg-amber-500';
      case 'out-of-stock': return 'bg-red-400';
      case 'overstocked': return 'bg-blue-500';
    }
  };

  return (
    <AppLayout>
      <div className="p-1 sm:p-4 lg:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('inventory.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('inventory.subtitle')}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              onClick={openAddModal}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-[#0066CC] text-white text-sm font-medium rounded-lg hover:bg-[#0055AD] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={15} />
              {t('inventory.addItem')}
            </button>
            <button
              type="button"
              onClick={openBulkUploadModal}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#BFD5E0] text-[#1B4353] text-sm font-medium rounded-lg hover:bg-[#E2EFF5]/60 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload size={15} />
              Bulk Upload
            </button>
            <button
              type="button"
              onClick={() => downloadInventoryTemplate(activeTab)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#BFD5E0] text-[#1B4353] text-sm font-medium rounded-lg hover:bg-[#E2EFF5]/60 transition-colors"
            >
              <Download size={15} />
              Template
            </button>
            <button
              type="button"
              onClick={openCategoryModal}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-[#BFD5E0] text-[#1B4353] text-sm font-medium rounded-lg hover:bg-[#E2EFF5]/60 transition-colors"
            >
              <Plus size={15} />
              Add Category
            </button>
            {activeTab === 'medicine' && (
              <Link
                href="/inventory/stock-movements"
                className="flex items-center gap-2 px-4 py-2 bg-white border border-[#BFD5E0] text-[#1B4353] text-sm font-medium rounded-lg hover:bg-[#E2EFF5]/60 transition-colors"
              >
                <ArrowLeftRight size={15} />
                Stock In / Out
              </Link>
            )}
            <button
              onClick={() => activeTab === 'medicine' ? loadMedicines() : loadProducts()}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 text-sm font-medium rounded-lg hover:bg-slate-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              {t('inventory.syncStock')}
            </button>
          </div>
        </div>

        {/* Tabs */}
        {/* Tabs and View Mode */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200">
          <div className="flex gap-2 overflow-x-auto">
            <button
              onClick={() => handleTabChange('medicine')}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === 'medicine'
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
            >
              <Pill size={16} />
              {t('inventory.tabs.medicines')}
            </button>
            <button
              onClick={() => handleTabChange('non-medicine')}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${activeTab === 'non-medicine'
                ? 'border-teal-600 text-teal-600'
                : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
            >
              <ShoppingBag size={16} />
              {t('inventory.tabs.otherProducts')}
            </button>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1">
            <button
              onClick={() => {
                setViewMode('list');
                setSelectedItemForStockLevels(null);
              }}
              className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === 'list'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <Package size={14} />
              List View
            </button>
            <button
              onClick={() => setViewMode('stock-levels')}
              className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${viewMode === 'stock-levels'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <MapPin size={14} />
              Stock Levels
            </button>
          </div>
        </div>

        {/* Category Filter for Other Products */}
        {activeTab === 'non-medicine' && (
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-slate-700">{t('inventory.filterByCategory')}</span>
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${categoryFilter === 'all'
                  ? 'bg-[#1B4353] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat._id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.name)}
                  className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${categoryFilter === cat.name
                    ? 'bg-[#1B4353] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Stock Levels View or List View */}
        {viewMode === 'stock-levels' ? (
          <StockLevelsView
            itemId={selectedItemForStockLevels?.id}
            itemName={selectedItemForStockLevels?.name}
            viewMode="multi-branch"
          />
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center flex-shrink-0">
                  <Package size={20} className="text-teal-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{t('inventory.kpi.totalSkus')}</p>
                  <p className="text-2xl font-bold text-slate-800">{totalItems}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0">
                  <CheckCircle size={20} className="text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{t('inventory.kpi.inStock')}</p>
                  <p className="text-2xl font-bold text-slate-800">{inStockCount}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-amber-50 flex items-center justify-center flex-shrink-0">
                  <TrendingDown size={20} className="text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{t('inventory.kpi.lowStock')}</p>
                  <p className="text-2xl font-bold text-amber-600">{lowStockCount}</p>
                </div>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle size={20} className="text-red-500" />
                </div>
                <div>
                  <p className="text-xs text-slate-500 font-medium">{t('inventory.kpi.outOfStock')}</p>
                  <p className="text-2xl font-bold text-red-600">{outOfStockCount}</p>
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
                    placeholder={t('inventory.searchPlaceholder')}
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
                    <option value="all">{t('inventory.statuses.all')}</option>
                    <option value="in-stock">{t('inventory.statuses.in-stock')}</option>
                    <option value="low-stock">{t('inventory.statuses.low-stock')}</option>
                    <option value="out-of-stock">{t('inventory.statuses.out-of-stock')}</option>
                    <option value="overstocked">{t('inventory.statuses.overstocked')}</option>
                  </select>
                </div>
                <span className="text-xs text-slate-400 ml-auto">
                  {t('inventory.itemsCount', { count: filtered.length })} {displayedItems.length < filtered.length && t('inventory.showingCount', { count: displayedItems.length })}
                </span>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('name')}>
                          {t('inventory.table.productName')} <ArrowUpDown size={12} />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('inventory.table.location')}</th>
                      {activeTab === 'medicine' && (
                        <>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('inventory.table.productionDate')}</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('inventory.table.expiryDate')}</th>
                        </>
                      )}
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <button className="flex items-center gap-1 hover:text-slate-700" onClick={() => handleSort('currentStock')}>
                          {t('inventory.table.stockLevel')} <ArrowUpDown size={12} />
                        </button>
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('inventory.table.status')}</th>
                      <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {loading ? (
                      <tr>
                        <td colSpan={activeTab === 'medicine' ? 7 : 5} className="text-center py-12 text-slate-400">
                          <RefreshCw size={20} className="animate-spin inline-block mr-2" />
                          {t('inventory.loading')}
                        </td>
                      </tr>
                    ) : filtered.length === 0 ? (
                      <tr>
                        <td colSpan={activeTab === 'medicine' ? 7 : 5} className="text-center py-12 text-slate-400">
                          {tabFilteredData.length === 0
                            ? t('inventory.emptyNoTabItems', { type: activeTab === 'medicine' ? t('inventory.typeMedicines') : t('inventory.typeProducts') })
                            : t('inventory.emptyNoMatch')}
                        </td>
                      </tr>
                    ) : (
                      <>
                        {displayedItems.map((item) => {
                          const cfg = statusConfig[item.status];
                          const isExpiringSoon = item.expiryDate && new Date(item.expiryDate) <= new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
                          const isExpired = item.expiryDate && new Date(item.expiryDate) < new Date();

                          return (
                            <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-4 py-3">
                                <p className="font-medium text-slate-800">{item.name}</p>
                                <p className="text-xs text-slate-400">
                                  {item.sku}
                                  {item.batchNumber ? ` • Batch: ${item.batchNumber}` : ''}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-slate-500 text-xs font-mono">{item.location}</td>
                              {activeTab === 'medicine' && (
                                <>
                                  <td className="px-4 py-3 text-slate-600 text-xs">
                                    {item.productionDate || <span className="text-slate-400">{t('common.na')}</span>}
                                  </td>
                                  <td className="px-4 py-3 text-xs">
                                    {item.expiryDate ? (
                                      <div className="flex items-center gap-1.5">
                                        <span className={isExpired ? 'text-red-600 font-medium' : isExpiringSoon ? 'text-amber-600 font-medium' : 'text-slate-600'}>
                                          {item.expiryDate}
                                        </span>
                                        {isExpired && (
                                          <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[10px] font-medium">
                                            {t('inventory.expiredBadge')}
                                          </span>
                                        )}
                                        {!isExpired && isExpiringSoon && (
                                          <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[10px] font-medium">
                                            {t('inventory.expiringSoonBadge')}
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <span className="text-slate-400">{t('common.na')}</span>
                                    )}
                                  </td>
                                </>
                              )}
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden flex-shrink-0">
                                    <div
                                      className={`h-full rounded-full ${getStockBarColor(item.status)}`}
                                      style={{ width: getStockBarWidth(item.currentStock, item.maxStock) }}
                                    />
                                  </div>
                                  <span className="text-slate-700 font-medium tabular-nums">
                                    {item.currentStock.toLocaleString()}
                                  </span>
                                  <span className="text-slate-400 text-xs">{item.unit}</span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">{t('inventory.minMax', { min: item.minStock, max: item.maxStock })}</p>
                              </td>
                              <td className="px-4 py-3">
                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${cfg.color}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                                  {t(`inventory.statuses.${item.status}`)}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedItemForStockLevels({ id: item.id, name: item.name });
                                      setViewMode('stock-levels');
                                    }}
                                    className="p-2 text-teal-600 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
                                    title="View stock levels"
                                    aria-label="View stock levels"
                                  >
                                    <MapPin size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setViewingItem(item)}
                                    className="p-2 text-[#1B4353] bg-[#E2EFF5] hover:bg-[#d2e4ee] rounded-lg transition-colors"
                                    title="View details"
                                    aria-label="View details"
                                  >
                                    <Eye size={14} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </>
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
          </>
        )}

        {/* View Item Details Modal */}
        {viewingItem && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
                    {viewingItem.type === 'medicine' ? <Pill size={16} /> : <ShoppingBag size={16} />}
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{viewingItem.name}</h2>
                    <p className="text-xs text-slate-500 font-mono">
                      {viewingItem.sku}
                      {viewingItem.batchNumber ? ` • Batch: ${viewingItem.batchNumber}` : ''}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingItem(null)}
                  className="p-2 hover:bg-slate-200/70 rounded-xl transition-colors text-slate-500 hover:text-slate-900"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Supplier</p>
                    <p className="font-medium text-slate-800 mt-1">{viewingItem.supplier || 'Unknown'}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Category</p>
                    <p className="font-medium text-slate-800 mt-1">{viewingItem.category}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Last Restocked</p>
                    <p className="font-medium text-slate-800 mt-1">{viewingItem.lastRestocked}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Location</p>
                    <p className="font-medium text-slate-800 mt-1 font-mono">{viewingItem.location}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Stock Level</p>
                    <p className="font-medium text-slate-800 mt-1 tabular-nums">
                      {viewingItem.currentStock.toLocaleString()} {viewingItem.unit}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Unit Price</p>
                    <p className="font-medium text-slate-800 mt-1 tabular-nums">
                      ETB {(viewingItem.price ?? 0).toFixed(2)}
                    </p>
                  </div>
                  {viewingItem.type === 'medicine' && (
                    <>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Production Date</p>
                        <p className="font-medium text-slate-800 mt-1">{viewingItem.productionDate || t('common.na')}</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Expiry Date</p>
                        <p className="font-medium text-slate-800 mt-1">{viewingItem.expiryDate || t('common.na')}</p>
                      </div>
                    </>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Actions</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingItem;
                        setViewingItem(null);
                        openEditModal(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1B4353] bg-[#E2EFF5] hover:bg-[#d2e4ee] rounded-lg transition-colors"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const target = viewingItem;
                        setViewingItem(null);
                        setDeletingItem(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add / Edit Item Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-slate-50/70">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
                    {activeTab === 'medicine' ? <Pill size={18} /> : <ShoppingBag size={18} />}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                      {editingItem
                        ? `Edit ${editingItem.type === 'medicine' ? 'Medicine' : 'Product'}`
                        : activeTab === 'medicine'
                          ? t('inventory.modal.addNewMedicine')
                          : t('inventory.modal.addNewProduct')}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {t('inventory.modal.subtitle')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    setEditingItem(null);
                  }}
                  className="p-2 hover:bg-slate-200/70 rounded-xl transition-colors text-slate-500 hover:text-slate-900"
                >
                  <X size={18} />
                </button>
              </div>

              {!editingItem && (
                <div className="px-6 pt-4 pb-0">
                  <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 gap-1">
                    <button
                      type="button"
                      onClick={() => setAddModalMode('single')}
                      className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${addModalMode === 'single'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                      Single Item
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddModalMode('bulk')}
                      className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg transition-all ${addModalMode === 'bulk'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                      <Upload size={13} />
                      Bulk Upload (CSV)
                    </button>
                  </div>
                </div>
              )}

              {/* Modal Body */}
              {!editingItem && addModalMode === 'bulk' ? (
                <BulkUploadPanel
                  itemType={activeTab}
                  onSuccess={async () => {
                    if (activeTab === 'medicine') await loadMedicines();
                    else await loadProducts();
                  }}
                  onCancel={() => {
                    setShowAddModal(false);
                    setEditingItem(null);
                  }}
                />
              ) : (
                <form onSubmit={handleSaveItem} className="p-6 space-y-5">
                  {/* Section 1: Item Identity */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Item Identity
                      </span>
                      <span className="text-[11px] text-slate-400">Required fields marked *</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                      <div className="md:col-span-6">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.productName')} <span className="text-slate-900">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder={t('inventory.modal.productNamePlaceholder')}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div className="md:col-span-3">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.category')} <span className="text-slate-900">*</span>
                        </label>
                        <select
                          required
                          value={formData.category}
                          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900"
                        >
                          <option value="">{t('inventory.modal.selectCategory')}</option>
                          {getCategoryOptions().map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="md:col-span-3">
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-slate-700">
                            {t('inventory.modal.sku')} <span className="text-slate-900">*</span>
                          </label>
                          {!editingItem && (
                            <button
                              type="button"
                              onClick={() => fillAutoCodes(activeTab)}
                              className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline"
                            >
                              Auto
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          required
                          value={formData.sku}
                          onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                          placeholder={t('inventory.modal.skuPlaceholder')}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm font-mono text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div className="md:col-span-12">
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Supplier
                        </label>
                        <select
                          value={formData.supplier}
                          onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900"
                        >
                          <option value="">Select supplier (optional)</option>
                          {formData.supplier &&
                            !suppliers.some((s) => s.name === formData.supplier) && (
                              <option value={formData.supplier}>{formData.supplier}</option>
                            )}
                          {suppliers
                            .filter((sup) => !sup.status || sup.status === 'active')
                            .map((sup) => (
                              <option key={sup._id} value={sup.name}>
                                {sup.name}
                              </option>
                            ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Section 2: Stock, Pricing & Storage */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Stock, Pricing &amp; Storage
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.currentStock')} <span className="text-slate-900">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          value={formData.currentStock}
                          onChange={(e) => setFormData({ ...formData, currentStock: e.target.value })}
                          placeholder="0"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm tabular-nums text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.unit')} <span className="text-slate-900">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.unit}
                          onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                          placeholder={t('inventory.modal.unitPlaceholder')}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.priceBirr')} <span className="text-slate-900">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          min="0"
                          step="0.01"
                          value={formData.price}
                          onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                          placeholder="0.00"
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm tabular-nums text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          {t('inventory.modal.storageLocation')} <span className="text-slate-900">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.location}
                          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                          placeholder={t('inventory.modal.locationPlaceholder')}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900 placeholder:text-slate-400"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section 3: Batch & Shelf Life (Medicines only) */}
                  {activeTab === 'medicine' && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
                      <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Batch &amp; Shelf Life
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <label className="block text-xs font-semibold text-slate-700">
                              Batch Number
                            </label>
                            {!editingItem && (
                              <button
                                type="button"
                                onClick={() => fillAutoCodes('medicine')}
                                className="text-[11px] font-medium text-slate-500 hover:text-slate-900 underline"
                              >
                                Auto
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={formData.batchNumber}
                            onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                            placeholder="e.g. BATCH-2026-0001"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm font-mono text-slate-900 placeholder:text-slate-400"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {t('inventory.modal.productionDate')}
                          </label>
                          <input
                            type="date"
                            value={formData.productionDate}
                            onChange={(e) => setFormData({ ...formData, productionDate: e.target.value })}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                            {t('inventory.modal.expiryDate')}
                          </label>
                          <input
                            type="date"
                            value={formData.expiryDate}
                            onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                            min={formData.productionDate || undefined}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 text-sm text-slate-900"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Live Summary Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-semibold text-slate-900 truncate">
                        {formData.name.trim() || 'Untitled item'}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span>{formData.category || 'No category'}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums">
                      <span>
                        Qty: <strong className="text-slate-900">{formData.currentStock || 0}</strong> {formData.unit || 'units'}
                      </span>
                      <span className="text-slate-400">|</span>
                      <span>
                        ETB <strong className="text-slate-900">{Number(formData.price || 0).toFixed(2)}</strong>
                      </span>
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddModal(false);
                        setEditingItem(null);
                      }}
                      className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      {t('actions.cancel')}
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-5 py-2 text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading
                        ? editingItem
                          ? 'Saving...'
                          : t('inventory.modal.adding')
                        : editingItem
                          ? 'Save Changes'
                          : t('inventory.addItem')}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Add Category Modal */}
        {showCategoryModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-modal w-full max-w-md max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between p-5 border-b border-slate-200">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">Add Category</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Create a new inventory category</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  <X size={18} className="text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreateCategory} className="p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Category Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                    placeholder="e.g. Pediatrics, Dermatology..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4353]/25 focus:border-[#1B4353] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Type <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={categoryForm.type}
                    onChange={(e) => setCategoryForm({ ...categoryForm, type: e.target.value as ItemType })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4353]/25 focus:border-[#1B4353] text-sm bg-white"
                  >
                    <option value="medicine">Medicine</option>
                    <option value="non-medicine">Other Product</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                    placeholder="Optional description"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4353]/25 focus:border-[#1B4353] text-sm"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-600">
                      Available {categoryForm.type === 'medicine' ? 'Medicine' : 'Other Product'} Categories ({modalCategories.length})
                    </span>
                  </div>
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg max-h-32 overflow-y-auto">
                    {loadingModalCategories ? (
                      <p className="text-xs text-slate-400">Loading categories...</p>
                    ) : modalCategories.length === 0 ? (
                      <p className="text-xs text-slate-400">No categories found in database.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {modalCategories.map((cat) => (
                          <span
                            key={cat._id}
                            className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-white border border-slate-200 text-slate-700"
                          >
                            {cat.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setShowCategoryModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    {t('actions.cancel')}
                  </button>
                  <button
                    type="submit"
                    disabled={savingCategory}
                    className="px-4 py-2 text-sm font-medium bg-[#1B4353] text-white rounded-lg hover:bg-[#153542] transition-colors disabled:opacity-50"
                  >
                    {savingCategory ? 'Saving...' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {deletingItem && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md overflow-hidden">
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
                <h3 className="text-base font-bold text-slate-900">
                  Delete {deletingItem.type === 'medicine' ? 'Medicine' : 'Product'}
                </h3>
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-5 space-y-2">
                <p className="text-sm text-slate-600">
                  Are you sure you want to delete <strong className="text-slate-900">{deletingItem.name}</strong>?
                </p>
                <p className="text-xs text-slate-400">
                  This action will permanently remove it from inventory.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 px-5 py-4 border-t border-slate-200 bg-slate-50">
                <button
                  type="button"
                  onClick={() => setDeletingItem(null)}
                  disabled={deletingLoading}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  {t('actions.cancel')}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deletingLoading}
                  className="px-4 py-2 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-xl transition-colors disabled:opacity-50"
                >
                  {deletingLoading ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
        {/* Stock Movement Modal (Stock In / Out / Adjustment / Damage) */}
        {showMovementModal && (() => {
          const selectedMed = medicines.find((m) => m.id === movementForm.medicineId);
          const currentQty = selectedMed?.currentStock ?? 0;
          const delta = Number(movementForm.quantity) || 0;
          const isAddition = movementForm.type === 'in' || movementForm.type === 'return';
          const projectedQty = isAddition ? currentQty + delta : Math.max(0, currentQty - delta);

          return (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200 bg-slate-50/70">
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
                      <ArrowLeftRight size={18} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900 tracking-tight">Stock In / Out</h3>
                      <p className="text-xs text-slate-500 mt-0.5">Record stock movements and view movement history</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMovementModal(false)}
                    className="p-2 hover:bg-slate-200/70 rounded-xl transition-colors text-slate-500 hover:text-slate-900"
                  >
                    <X size={18} />
                  </button>
                </div>

                {/* Modal Tabs */}
                <div className="px-6 pt-4 pb-0">
                  <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200/80 gap-1">
                    <button
                      type="button"
                      onClick={() => setMovementModalTab('record')}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${movementModalTab === 'record'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                      <ArrowLeftRight size={13} />
                      Record Stock Movement
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMovementModalTab('history');
                        loadMovementHistory();
                      }}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 ${movementModalTab === 'history'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                      <History size={13} />
                      History
                    </button>
                  </div>
                </div>

                {movementModalTab === 'record' ? (
                  <form onSubmit={handleSaveMovement} className="p-6 space-y-5">
                    {/* Medicine Select + Live Stock Preview */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3.5">
                      <div className="relative">
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Medicine <span className="text-slate-900">*</span>
                        </label>
                        <div className="relative">
                          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          <input
                            type="text"
                            value={
                              movementDropdownOpen
                                ? movementMedSearch
                                : selectedMed
                                  ? `${selectedMed.name} (Stock: ${selectedMed.currentStock})`
                                  : movementMedSearch
                            }
                            onFocus={() => {
                              setMovementMedSearch('');
                              setMovementDropdownOpen(true);
                            }}
                            onChange={(e) => {
                              setMovementMedSearch(e.target.value);
                              setMovementDropdownOpen(true);
                            }}
                            placeholder="Search medicine by name, SKU, or batch..."
                            className="w-full h-12 pl-10 pr-10 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                          />
                          {(movementMedSearch || selectedMed) && (
                            <button
                              type="button"
                              onClick={() => {
                                setMovementMedSearch('');
                                setMovementForm({ ...movementForm, medicineId: '' });
                                setMovementDropdownOpen(true);
                              }}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-lg"
                              aria-label="Clear medicine"
                            >
                              <X size={15} />
                            </button>
                          )}
                        </div>
                        {movementDropdownOpen && (() => {
                          const q = movementMedSearch.trim().toLowerCase();
                          const filteredMeds = medicines.filter((m) =>
                            !q ||
                            m.name.toLowerCase().includes(q) ||
                            m.sku.toLowerCase().includes(q) ||
                            (m.batchNumber || '').toLowerCase().includes(q)
                          );
                          return (
                            <div className="mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-52 overflow-y-auto divide-y divide-slate-100">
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
                                      setMovementForm({ ...movementForm, medicineId: m.id });
                                      setMovementMedSearch('');
                                      setMovementDropdownOpen(false);
                                    }}
                                    className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 transition-colors ${movementForm.medicineId === m.id ? 'bg-slate-100' : ''
                                      }`}
                                  >
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-slate-900 truncate">{m.name}</p>
                                      <p className="text-xs text-slate-400 truncate">
                                        {m.sku}{m.batchNumber ? ` • Batch: ${m.batchNumber}` : ''}
                                      </p>
                                    </div>
                                    <span className="text-xs font-mono font-semibold text-slate-700 flex-shrink-0">
                                      {m.currentStock} {m.unit}
                                    </span>
                                  </button>
                                ))
                              )}
                            </div>
                          );
                        })()}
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

                    {/* Movement Type Pills + Quantity */}
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Movement Type <span className="text-slate-900">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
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
                              onClick={() => setMovementForm({ ...movementForm, type: opt.id })}
                              className={`h-11 px-3 rounded-xl border text-xs font-semibold transition-all ${movementForm.type === opt.id
                                ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-2">
                            Quantity <span className="text-slate-900">*</span>
                          </label>
                          <input
                            type="number"
                            required
                            min="1"
                            value={movementForm.quantity}
                            onChange={(e) => setMovementForm({ ...movementForm, quantity: e.target.value })}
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
                            value={movementForm.reason}
                            onChange={(e) => setMovementForm({ ...movementForm, reason: e.target.value })}
                            placeholder="e.g. Damaged bottle, Audit count"
                            className="w-full h-12 px-4 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">Notes</label>
                        <textarea
                          rows={3}
                          value={movementForm.notes}
                          onChange={(e) => setMovementForm({ ...movementForm, notes: e.target.value })}
                          placeholder="Optional notes about batch, condition, or reference..."
                          className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900 resize-none"
                        />
                      </div>
                    </div>

                    {/* Footer */}
                    <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-200">
                      <button
                        type="button"
                        onClick={() => setShowMovementModal(false)}
                        className="h-11 px-5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingMovement}
                        className="h-11 px-6 text-sm font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-xl transition-colors disabled:opacity-50"
                      >
                        {savingMovement ? 'Saving...' : 'Save Movement'}
                      </button>
                    </div>
                  </form>
                ) : (() => {
                  const filteredMovements = historyTypeFilter === 'all'
                    ? movements
                    : movements.filter((mv: any) => mv.type === historyTypeFilter);

                  return (
                    <div className="p-6 space-y-4">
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
                              className={`h-9 px-3.5 rounded-xl border text-xs font-semibold transition-all ${historyTypeFilter === opt.id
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
                      <div className="border border-slate-200 rounded-xl overflow-hidden max-h-[380px] overflow-y-auto">
                        {loadingHistory ? (
                          <p className="text-center py-10 text-sm text-slate-400">Loading history...</p>
                        ) : filteredMovements.length === 0 ? (
                          <p className="text-center py-10 text-sm text-slate-400">
                            No stock movements found for this filter.
                          </p>
                        ) : (
                          <table className="w-full text-sm">
                            <thead className="bg-slate-50 sticky top-0">
                              <tr className="border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                                <th className="py-2.5 px-3">Date</th>
                                <th className="py-2.5 px-3">Medicine</th>
                                <th className="py-2.5 px-3">Type</th>
                                <th className="py-2.5 px-3">Qty</th>
                                <th className="py-2.5 px-3">Stock</th>
                                <th className="py-2.5 px-3">Reason</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filteredMovements.map((mv: any) => (
                                <tr key={mv._id} className="hover:bg-slate-50">
                                  <td className="py-2.5 px-3 text-xs text-slate-500 whitespace-nowrap">
                                    {new Date(mv.date || mv.createdAt).toLocaleDateString()}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-slate-800">
                                    {mv.medicineId?.name || 'Medicine'}
                                  </td>
                                  <td className="py-2.5 px-3">
                                    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 capitalize">
                                      {mv.type}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 font-mono text-slate-800">{mv.quantity}</td>
                                  <td className="py-2.5 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                                    {mv.previousStock} → {mv.newStock}
                                  </td>
                                  <td className="py-2.5 px-3 text-xs text-slate-600">{mv.reason}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => setShowMovementModal(false)}
                          className="h-11 px-5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          );
        })()}
      </div>
    </AppLayout>
  );
}
// Commit on 2024-06-1 at 14:11
// Commit on 2024-06-26 at 16:48
// Commit on 2024-06-7 at 13:52
