'use client';

import React, { useEffect, useState } from 'react';
import AppLayout from '@/components/AppLayout';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import {
  Store,
  Plus,
  Pencil,
  Trash2,
  X,
  Upload,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';

type SectionType = 'category' | 'deal' | 'recent';

interface PublicItem {
  _id: string;
  section: SectionType;
  name: string;
  description: string;
  image: string;
  price?: number;
  originalPrice?: number;
  discount?: string;
  quantity?: string;
  sortOrder: number;
  isActive: boolean;
}

const SECTION_TABS: Array<{ id: SectionType; label: string; subtitle: string }> = [
  { id: 'category', label: 'Shop by Category', subtitle: 'Manage category cards & descriptions on the public page' },
  { id: 'deal', label: "Today's Best Deals", subtitle: 'Manage promotional deal cards, images, and descriptions' },
  { id: 'recent', label: 'Recent Products', subtitle: 'Manage recent product cards, images, and descriptions' },
];

const PRESET_IMAGES = [
  '/assets/images/prod-bottle.jpg',
  '/assets/images/prod-drops.jpg',
  '/assets/images/prod-supplement.jpg',
  '/assets/images/prod-tablets.jpg',
  '/assets/images/prod-skincare.jpg',
  '/assets/images/capsules-blue.jpg',
];

export default function StorefrontPage() {
  const [activeTab, setActiveTab] = useState<SectionType>('category');
  const [items, setItems] = useState<PublicItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingItem, setEditingItem] = useState<PublicItem | null>(null);
  const [formData, setFormData] = useState({
    section: 'category' as SectionType,
    name: '',
    description: '',
    image: PRESET_IMAGES[0],
    price: '',
    originalPrice: '',
    discount: '',
    quantity: '',
    sortOrder: '0',
    isActive: true,
  });

  const loadItems = async () => {
    try {
      setLoading(true);
      const res = await api.getAdminPublicContent();
      setItems(res.items || []);
    } catch (error: any) {
      console.error('Failed to load storefront items:', error);
      toast.error(error?.message || 'Failed to load public storefront items');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const sectionItems = items.filter((i) => i.section === activeTab);

  const openAddModal = () => {
    setEditingItem(null);
    setFormData({
      section: activeTab,
      name: '',
      description: '',
      image: PRESET_IMAGES[0],
      price: '',
      originalPrice: '',
      discount: '',
      quantity: '',
      sortOrder: String(sectionItems.length + 1),
      isActive: true,
    });
    setShowModal(true);
  };

  const openEditModal = (item: PublicItem) => {
    setEditingItem(item);
    setFormData({
      section: item.section,
      name: item.name,
      description: item.description || '',
      image: item.image,
      price: item.price !== undefined ? String(item.price) : '',
      originalPrice: item.originalPrice !== undefined ? String(item.originalPrice) : '',
      discount: item.discount || '',
      quantity: item.quantity || '',
      sortOrder: String(item.sortOrder ?? 0),
      isActive: item.isActive,
    });
    setShowModal(true);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Image must be smaller than 3 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Title is required');
      return;
    }
    if (!formData.image.trim()) {
      toast.error('Image is required');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        section: formData.section,
        name: formData.name.trim(),
        description: formData.description.trim(),
        image: formData.image.trim(),
        price: formData.price ? Number(formData.price) : 0,
        originalPrice: formData.originalPrice ? Number(formData.originalPrice) : undefined,
        discount: formData.discount.trim(),
        quantity: formData.quantity.trim(),
        sortOrder: Number(formData.sortOrder) || 0,
        isActive: formData.isActive,
      };

      if (editingItem) {
        await api.updatePublicItem(editingItem._id, {
          ...payload,
          originalPrice: formData.originalPrice ? Number(formData.originalPrice) : null,
        });
        toast.success('Card updated');
      } else {
        await api.createPublicItem(payload);
        toast.success('Card added');
      }
      setShowModal(false);
      await loadItems();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to save card');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: PublicItem) => {
    try {
      await api.updatePublicItem(item._id, { isActive: !item.isActive });
      toast.success(item.isActive ? 'Hidden from public page' : 'Visible on public page');
      await loadItems();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update visibility');
    }
  };

  const handleDelete = async (item: PublicItem) => {
    if (!confirm(`Delete "${item.name}"?`)) return;
    try {
      await api.deletePublicItem(item._id);
      toast.success('Card deleted');
      await loadItems();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to delete card');
    }
  };

  const activeMeta = SECTION_TABS.find((t) => t.id === activeTab)!;

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#1C4353] text-white flex items-center justify-center">
              <Store size={22} />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Public Storefront Manager</h1>
              <p className="text-sm text-slate-500">
                Control cards, images, and descriptions shown on the public homepage
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-xl transition-colors"
            >
              <ExternalLink size={16} />
              View Public Page
            </a>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C4353] hover:bg-[#153542] text-white text-sm font-semibold rounded-xl transition-colors"
            >
              <Plus size={16} />
              Add Card
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap gap-2">
          {SECTION_TABS.map((tab) => {
            const count = items.filter((i) => i.section === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[180px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                  activeTab === tab.id
                    ? 'bg-[#1C4353] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Section Description */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">{activeMeta.subtitle}</p>
        </div>

        {/* Cards Grid */}
        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-400">
            Loading storefront cards...
          </div>
        ) : sectionItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <p className="text-sm text-slate-500 mb-4">No cards in {activeMeta.label} yet.</p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1C4353] text-white text-sm font-semibold rounded-xl"
            >
              <Plus size={16} />
              Add First Card
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {sectionItems.map((item) => (
              <div
                key={item._id}
                className={`bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col transition-shadow hover:shadow-md ${
                  !item.isActive ? 'opacity-60' : ''
                }`}
              >
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  {item.discount && (
                    <span className="absolute top-3 left-3 bg-[#C4F14D] text-[#1C4353] text-xs font-bold px-2.5 py-1 rounded-full">
                      {item.discount}
                    </span>
                  )}
                  <span
                    className={`absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                      item.isActive
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {item.isActive ? 'Visible' : 'Hidden'}
                  </span>
                </div>

                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{item.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-3 flex-1">
                    {item.description || 'No description entered'}
                  </p>

                  {item.section !== 'category' && (
                    <div className="flex items-center gap-2 mt-3">
                      <span className="text-sm font-bold text-[#1C4353]">
                        ETB {(item.price || 0).toFixed(2)}
                      </span>
                      {item.originalPrice ? (
                        <span className="text-xs text-slate-400 line-through">
                          ETB {item.originalPrice.toFixed(2)}
                        </span>
                      ) : null}
                      {item.quantity && (
                        <span className="ml-auto text-[11px] text-slate-500">{item.quantity}</span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1C4353] bg-[#E2EFF5] hover:bg-[#d2e6f0] rounded-lg transition-colors"
                    >
                      <Pencil size={13} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(item)}
                      title={item.isActive ? 'Hide card' : 'Show card'}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                    >
                      {item.isActive ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      title="Delete card"
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingItem ? 'Edit Card' : 'Add Card'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {SECTION_TABS.find((t) => t.id === formData.section)?.label}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 hover:bg-slate-100 rounded-lg"
              >
                <X size={18} className="text-slate-500" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Title / Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter card title"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1C4353]/25 focus:border-[#1C4353]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description <span className="text-xs text-slate-400">(shown on public page)</span>
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Enter product or category description..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1C4353]/25 focus:border-[#1C4353]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Card Image <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                    {formData.image && (
                      <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="Image URL or /assets/images/..."
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-[#1C4353]/25 focus:border-[#1C4353]"
                    />
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg cursor-pointer transition-colors">
                      <Upload size={13} />
                      Upload Image File
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_IMAGES.map((imgPath) => (
                    <button
                      key={imgPath}
                      type="button"
                      onClick={() => setFormData({ ...formData, image: imgPath })}
                      className={`w-9 h-9 rounded-lg overflow-hidden border-2 transition-all ${
                        formData.image === imgPath ? 'border-[#1C4353]' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={imgPath} alt={imgPath} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {formData.section !== 'category' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Price (ETB)</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Original Price</label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.originalPrice}
                      onChange={(e) => setFormData({ ...formData, originalPrice: e.target.value })}
                      placeholder="Optional"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Discount Badge</label>
                    <input
                      type="text"
                      value={formData.discount}
                      onChange={(e) => setFormData({ ...formData, discount: e.target.value })}
                      placeholder="e.g. Save 10%"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Pack / Quantity</label>
                    <input
                      type="text"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                      placeholder="e.g. 100 mg"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Sort Order</label>
                  <input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
                <label className="flex items-center gap-2 pt-5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="rounded border-slate-300 text-[#1C4353]"
                  />
                  Visible on public page
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-semibold bg-[#1C4353] hover:bg-[#153542] text-white rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Card'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

