'use client';

import React, { useState, useMemo, useEffect } from 'react';
import TablePagination from '@/components/ui/TablePagination';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  Package,
  AlertTriangle,
  Clock,
  TrendingDown,
  ArrowUpDown,
  CheckCircle,
  XCircle,
  RotateCcw,
  Calendar,
  Filter
} from 'lucide-react';

interface InventoryItem {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  minStock: number;
  maxStock: number;
  expiryDate?: string;
  batchNumber?: string;
  status: 'in-stock' | 'low-stock' | 'out-of-stock' | 'expired' | 'expiring-soon';
  lastMovement: {
    type: 'in' | 'out';
    quantity: number;
    date: string;
    reason: string;
  };
}

interface StockMovement {
  id: string;
  medicine: string;
  type: string;
  quantity: number;
  date: string;
  reference: string;
  user: string;
}

export default function InventoryReports() {
  const { t, locale } = useTranslation();
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      setLoading(true);
      try {
        const [medsRes, prodsRes, movRes] = await Promise.all([
          api.getMedicines(),
          api.getProducts(),
          api.getStockMovements({ limit: 15 }),
        ]);
        if (!active) return;

        const now = Date.now();
        const soonThreshold = now + 90 * 24 * 60 * 60 * 1000;

        const computeStatus = (qty: number, min: number, exp?: string): InventoryItem['status'] => {
          if (qty === 0) return 'out-of-stock';
          if (exp) {
            const expTime = new Date(exp).getTime();
            if (!Number.isNaN(expTime)) {
              if (expTime < now) return 'expired';
              if (expTime <= soonThreshold) return 'expiring-soon';
            }
          }
          if (qty < min) return 'low-stock';
          return 'in-stock';
        };

        const meds = (medsRes?.medicines || medsRes || []).map((m: any): InventoryItem => {
          const currentStock = Number(m.stockQty ?? m.stock ?? 0);
          const minStock = Number(m.reorderLevel ?? m.minStock ?? 10);
          const maxStock = Number(m.maxStock ?? Math.max(1000, currentStock));
          const expiryDate = m.expiryDate ? new Date(m.expiryDate).toISOString().split('T')[0] : undefined;
          return {
            id: m._id || m.id,
            name: m.name,
            category: m.category || 'General',
            currentStock,
            minStock,
            maxStock,
            expiryDate,
            batchNumber: m.batchNumber || undefined,
            status: computeStatus(currentStock, minStock, expiryDate),
            lastMovement: {
              type: 'in',
              quantity: 0,
              date: m.updatedAt || new Date().toISOString(),
              reason: 'Updated',
            },
          };
        });

        const prods = (prodsRes?.products || prodsRes || []).map((p: any): InventoryItem => {
          const currentStock = Number(p.currentStock ?? 0);
          const minStock = Number(p.minStock ?? 10);
          const maxStock = Number(p.maxStock ?? Math.max(1000, currentStock));
          return {
            id: p._id || p.id,
            name: p.name,
            category: p.category || 'General',
            currentStock,
            minStock,
            maxStock,
            status: computeStatus(currentStock, minStock),
            lastMovement: {
              type: 'in',
              quantity: 0,
              date: p.lastRestocked || p.updatedAt || new Date().toISOString(),
              reason: 'Updated',
            },
          };
        });

        setInventory([...meds, ...prods]);

        const rawMovements = movRes?.movements || (Array.isArray(movRes) ? movRes : []);
        setMovements(
          rawMovements.map((mv: any): StockMovement => {
            const qty = Number(mv.quantity ?? 0);
            const isOut = ['out', 'sale', 'expired', 'damaged'].includes(mv.type);
            return {
              id: mv._id || mv.id,
              medicine: mv.medicineId?.name || mv.medicineName || 'Unknown Item',
              type: mv.type || 'adjustment',
              quantity: isOut ? -Math.abs(qty) : qty,
              date: mv.createdAt || mv.date || new Date().toISOString(),
              reference: mv.reason || mv.reference || mv.notes || 'Stock Movement',
              user: mv.performedBy?.fullName || mv.userName || 'System',
            };
          })
        );
      } catch (err) {
        console.error('Failed to load inventory report:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadData();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterCategory]);

  const categories = useMemo(
    () => Array.from(new Set(inventory.map((item) => item.category).filter(Boolean))).sort(),
    [inventory]
  );

  const inventoryStats = useMemo(() => {
    const total = inventory.length;
    const inStock = inventory.filter(item => item.status === 'in-stock').length;
    const lowStock = inventory.filter(item => item.status === 'low-stock').length;
    const outOfStock = inventory.filter(item => item.status === 'out-of-stock').length;
    const expiringSoon = inventory.filter(item => item.status === 'expiring-soon').length;
    const expired = inventory.filter(item => item.status === 'expired').length;

    return { total, inStock, lowStock, outOfStock, expiringSoon, expired };
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const statusMatch = filterStatus === 'all' || item.status === filterStatus;
      const categoryMatch = filterCategory === 'all' || item.category === filterCategory;
      return statusMatch && categoryMatch;
    });
  }, [inventory, filterStatus, filterCategory]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'in-stock':
        return <CheckCircle size={16} className="text-emerald-600" />;
      case 'low-stock':
        return <AlertTriangle size={16} className="text-amber-600" />;
      case 'out-of-stock':
        return <XCircle size={16} className="text-red-600" />;
      case 'expiring-soon':
        return <Clock size={16} className="text-orange-600" />;
      case 'expired':
        return <XCircle size={16} className="text-red-700" />;
      default:
        return <Package size={16} className="text-slate-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'in-stock': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'low-stock': 'bg-amber-100 text-amber-700 border-amber-200',
      'out-of-stock': 'bg-red-100 text-red-700 border-red-200',
      'expiring-soon': 'bg-orange-100 text-orange-700 border-orange-200',
      'expired': 'bg-red-100 text-red-800 border-red-300'
    };
    return badges[status as keyof typeof badges] || 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getMovementIcon = (type: string) => {
    switch (type) {
      case 'purchase':
        return <ArrowUpDown size={14} className="text-emerald-600 rotate-180" />;
      case 'sale':
        return <ArrowUpDown size={14} className="text-blue-600" />;
      case 'adjustment':
        return <RotateCcw size={14} className="text-amber-600" />;
      case 'return':
        return <ArrowUpDown size={14} className="text-purple-600 rotate-180" />;
      case 'expired':
        return <XCircle size={14} className="text-red-600" />;
      default:
        return <Package size={14} className="text-slate-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Inventory Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <Package size={20} className="text-slate-600" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.totalItems')}</span>
          </div>
          <p className="text-2xl font-bold text-slate-800">{inventoryStats.total}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle size={20} className="text-emerald-600" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.inStock')}</span>
          </div>
          <p className="text-2xl font-bold text-emerald-600">{inventoryStats.inStock}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <AlertTriangle size={20} className="text-amber-600" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.lowStock')}</span>
          </div>
          <p className="text-2xl font-bold text-amber-600">{inventoryStats.lowStock}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <XCircle size={20} className="text-red-600" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.outOfStock')}</span>
          </div>
          <p className="text-2xl font-bold text-red-600">{inventoryStats.outOfStock}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <Clock size={20} className="text-orange-600" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.expiringSoon')}</span>
          </div>
          <p className="text-2xl font-bold text-orange-600">{inventoryStats.expiringSoon}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <XCircle size={20} className="text-red-700" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.expired')}</span>
          </div>
          <p className="text-2xl font-bold text-red-700">{inventoryStats.expired}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.statusLabel')}</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">{t('reports.inventory.allStatus')}</option>
              <option value="in-stock">{t('reports.inventory.inStock')}</option>
              <option value="low-stock">{t('reports.inventory.lowStock')}</option>
              <option value="out-of-stock">{t('reports.inventory.outOfStock')}</option>
              <option value="expiring-soon">{t('reports.inventory.expiringSoon')}</option>
              <option value="expired">{t('reports.inventory.expired')}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-600">{t('reports.inventory.categoryLabel')}</span>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">{t('reports.inventory.allCategories')}</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Inventory Table and Stock Movements */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Current Stock Levels */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800">{t('reports.inventory.currentStockLevels')}</h3>
            <p className="text-sm text-slate-500">{t('reports.inventory.realtimeStatus')}</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px]">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.inventory.medicine')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.inventory.stockLevel')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.inventory.expiry')}</th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.inventory.status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredInventory
                  .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                  .map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-slate-800">{item.name}</p>
                        <p className="text-sm text-slate-500">{item.category}</p>
                        {item.batchNumber && (
                          <p className="text-xs text-slate-400 font-mono">{t('reports.inventory.batchPrefix', { batch: item.batchNumber })}</p>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-slate-800">
                              {item.currentStock} / {item.maxStock}
                            </span>
                            <span className="text-xs text-slate-500">
                              {t('reports.inventory.minPrefix', { min: item.minStock })}
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 rounded-full h-2">
                            <div
                              className={`h-full rounded-full transition-all ${
                                item.currentStock === 0 ? 'bg-red-500' :
                                item.currentStock < item.minStock ? 'bg-amber-500' :
                                'bg-emerald-500'
                              }`}
                              style={{ 
                                width: `${Math.min((item.currentStock / item.maxStock) * 100, 100)}%` 
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {item.expiryDate ? (
                        <div>
                          <p className="text-sm text-slate-800">
                            {new Date(item.expiryDate).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US')}
                          </p>
                          <p className="text-xs text-slate-500">
                            {t('reports.inventory.daysCount', { days: Math.ceil((new Date(item.expiryDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) })}
                          </p>
                        </div>
                      ) : (
                        <span className="text-sm text-slate-400">{t('common.na')}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(item.status)}
                        <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadge(item.status)}`}>
                          {t(`reports.inventory.statuses.${item.status}`)}
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredInventory.length > 0 && (
            <TablePagination
              currentPage={currentPage}
              totalItems={filteredInventory.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
            />
          )}
        </div>

        {/* Recent Stock Movements */}
        <div className="bg-white rounded-xl border border-slate-200">
          <div className="px-6 py-4 border-b border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800">{t('reports.inventory.recentMovements')}</h3>
            <p className="text-sm text-slate-500">{t('reports.inventory.stockInOutHistory')}</p>
          </div>
          
          <div className="p-6 space-y-4">
            {loading ? (
              <p className="text-sm text-slate-400 text-center py-6">Loading stock movements...</p>
            ) : movements.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">No stock movements recorded yet.</p>
            ) : (
              movements.map((movement) => (
                <div key={movement.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="flex-shrink-0 mt-0.5">
                    {getMovementIcon(movement.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">
                      {movement.medicine}
                    </p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {movement.type.charAt(0).toUpperCase() + movement.type.slice(1)} • {movement.reference}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {new Date(movement.date).toLocaleDateString('en-ET')} by {movement.user}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-semibold ${
                      movement.quantity > 0 ? 'text-emerald-600' : 'text-red-600'
                    }`}>
                      {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}