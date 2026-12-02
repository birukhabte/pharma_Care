'use client';

import React, { useState, useMemo, useEffect } from 'react';
import TablePagination from '@/components/ui/TablePagination';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import {
  Clock,
  AlertTriangle,
  XCircle,
  Package,
  Calendar,
  Filter,
  Download,
  Trash2,
  RotateCcw
} from 'lucide-react';

interface ExpiryItem {
  id: string;
  name: string;
  category: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  daysToExpiry: number;
  status: 'expired' | 'expiring-soon' | 'expiring-this-month' | 'good';
  supplier: string;
  costValue: number;
  location: string;
}

interface BatchInfo {
  batchNumber: string;
  medicine: string;
  quantity: number;
  expiryDate: string;
  productionDate: string;
  supplier: string;
  status: 'active' | 'expired' | 'returned' | 'disposed';
}

export default function ExpiryReports() {
  const { t, locale } = useTranslation();
  const [expiryItems, setExpiryItems] = useState<ExpiryItem[]>([]);
  const [batches, setBatches] = useState<BatchInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'expiry' | 'value' | 'quantity'>('expiry');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    let active = true;
    const loadExpiry = async () => {
      setLoading(true);
      try {
        const res = await api.getMedicines();
        if (!active) return;
        const meds = res?.medicines || (Array.isArray(res) ? res : []);
        const nowMs = Date.now();
        const mappedItems: ExpiryItem[] = [];
        const mappedBatches: BatchInfo[] = [];

        for (const m of meds) {
          if (!m.expiryDate) continue;
          const expMs = new Date(m.expiryDate).getTime();
          if (Number.isNaN(expMs)) continue;
          const daysToExpiry = Math.ceil((expMs - nowMs) / (1000 * 60 * 60 * 24));
          let status: ExpiryItem['status'] = 'good';
          if (daysToExpiry < 0) status = 'expired';
          else if (daysToExpiry <= 15) status = 'expiring-soon';
          else if (daysToExpiry <= 30) status = 'expiring-this-month';

          const quantity = Number(m.stockQty ?? 0);
          const unitCost = Number(m.costPrice ?? m.unitPrice ?? 0);
          const expiryDate = new Date(m.expiryDate).toISOString().split('T')[0];

          mappedItems.push({
            id: m._id || m.id,
            name: m.name,
            category: m.category || 'General',
            batchNumber: m.batchNumber || 'N/A',
            quantity,
            expiryDate,
            daysToExpiry,
            status,
            supplier: m.supplier || 'Unknown',
            costValue: quantity * unitCost,
            location: m.location || 'Pharmacy',
          });

          if (m.batchNumber) {
            mappedBatches.push({
              batchNumber: m.batchNumber,
              medicine: m.name,
              quantity,
              expiryDate,
              productionDate: m.productionDate
                ? new Date(m.productionDate).toISOString().split('T')[0]
                : (m.createdAt ? new Date(m.createdAt).toISOString().split('T')[0] : expiryDate),
              supplier: m.supplier || 'Unknown',
              status: daysToExpiry < 0 ? 'expired' : 'active',
            });
          }
        }

        setExpiryItems(mappedItems);
        setBatches(mappedBatches);
      } catch (err) {
        console.error('Failed to load expiry report:', err);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadExpiry();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, filterCategory, sortBy]);

  const expiryStats = useMemo(() => {
    const expired = expiryItems.filter(item => item.status === 'expired');
    const expiringSoon = expiryItems.filter(item => item.status === 'expiring-soon');
    const expiringThisMonth = expiryItems.filter(item => item.status === 'expiring-this-month');
    
    const totalExpiredValue = expired.reduce((sum, item) => sum + item.costValue, 0);
    const totalExpiringSoonValue = expiringSoon.reduce((sum, item) => sum + item.costValue, 0);
    const totalAtRiskValue = totalExpiredValue + totalExpiringSoonValue;

    return {
      expired: expired.length,
      expiringSoon: expiringSoon.length,
      expiringThisMonth: expiringThisMonth.length,
      totalExpiredValue,
      totalExpiringSoonValue,
      totalAtRiskValue
    };
  }, [expiryItems]);

  const filteredItems = useMemo(() => {
    let filtered = expiryItems.filter(item => {
      const statusMatch = filterStatus === 'all' || item.status === filterStatus;
      const categoryMatch = filterCategory === 'all' || item.category === filterCategory;
      return statusMatch && categoryMatch;
    });

    // Sort items
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'expiry':
          return a.daysToExpiry - b.daysToExpiry;
        case 'value':
          return b.costValue - a.costValue;
        case 'quantity':
          return b.quantity - a.quantity;
        default:
          return 0;
      }
    });

    return filtered;
  }, [expiryItems, filterStatus, filterCategory, sortBy]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'expired':
        return <XCircle size={16} className="text-red-600" />;
      case 'expiring-soon':
        return <AlertTriangle size={16} className="text-orange-600" />;
      case 'expiring-this-month':
        return <Clock size={16} className="text-amber-600" />;
      default:
        return <Package size={16} className="text-emerald-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const badges = {
      'expired': 'bg-red-100 text-red-700 border-red-200',
      'expiring-soon': 'bg-orange-100 text-orange-700 border-orange-200',
      'expiring-this-month': 'bg-amber-100 text-amber-700 border-amber-200',
      'good': 'bg-emerald-100 text-emerald-700 border-emerald-200'
    };
    return badges[status as keyof typeof badges] || 'bg-slate-100 text-slate-700 border-slate-200';
  };

  const getStatusLabel = (status: string) => {
    return t(`reports.expiry.statuses.${status}`);
  };

  const getDaysText = (days: number) => {
    if (days < 0) return t('reports.expiry.expiredDaysAgo', { days: Math.abs(days) });
    if (days === 0) return t('reports.expiry.expiresToday');
    if (days === 1) return t('reports.expiry.expiresTomorrow');
    return t('reports.expiry.expiresInDays', { days });
  };

  return (
    <div className="space-y-6">
      {/* Expiry Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-red-100 flex items-center justify-center">
              <XCircle size={24} className="text-red-600" />
            </div>
            <span className="text-xs font-semibold text-red-600 bg-red-100 px-2 py-1 rounded-full">
              {t('reports.expiry.critical')}
            </span>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.expiry.expiredItems')}</h3>
          <p className="text-2xl font-bold text-red-600 mt-1">{expiryStats.expired}</p>
          <p className="text-xs text-slate-500 mt-2">
            {t('reports.expiry.valuePrefix', { amount: `${t('common.currency')} ${expiryStats.totalExpiredValue.toLocaleString()}` })}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-orange-100 flex items-center justify-center">
              <AlertTriangle size={24} className="text-orange-600" />
            </div>
            <span className="text-xs font-semibold text-orange-600 bg-orange-100 px-2 py-1 rounded-full">
              {t('reports.expiry.urgent')}
            </span>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.expiry.expiringSoon')}</h3>
          <p className="text-2xl font-bold text-orange-600 mt-1">{expiryStats.expiringSoon}</p>
          <p className="text-xs text-slate-500 mt-2">
            {t('reports.expiry.valuePrefix', { amount: `${t('common.currency')} ${expiryStats.totalExpiringSoonValue.toLocaleString()}` })}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-amber-100 flex items-center justify-center">
              <Clock size={24} className="text-amber-600" />
            </div>
            <span className="text-xs font-semibold text-amber-600 bg-amber-100 px-2 py-1 rounded-full">
              {t('reports.expiry.watch')}
            </span>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.expiry.thisMonth')}</h3>
          <p className="text-2xl font-bold text-amber-600 mt-1">{expiryStats.expiringThisMonth}</p>
          <p className="text-xs text-slate-500 mt-2">{t('reports.expiry.next30Days')}</p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center">
              <Package size={24} className="text-slate-600" />
            </div>
          </div>
          <h3 className="text-sm font-medium text-slate-500 uppercase tracking-wide">{t('reports.expiry.totalAtRisk')}</h3>
          <p className="text-2xl font-bold text-slate-800 mt-1">
            {t('common.currency')} {expiryStats.totalAtRiskValue.toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-2">{t('reports.expiry.financialImpact')}</p>
        </div>
      </div>

      {/* Filters and Actions */}
      <div className="bg-white rounded-xl border border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-slate-400" />
              <span className="text-sm font-medium text-slate-600">{t('reports.expiry.statusLabel')}</span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="all">{t('reports.expiry.allStatus')}</option>
                <option value="expired">{t('reports.expiry.statuses.expired')}</option>
                <option value="expiring-soon">{t('reports.expiry.expiringSoon')}</option>
                <option value="expiring-this-month">{t('reports.expiry.thisMonth')}</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-slate-600">{t('reports.expiry.sortByLabel')}</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="expiry">{t('reports.expiry.sortExpiry')}</option>
                <option value="value">{t('reports.expiry.sortValue')}</option>
                <option value="quantity">{t('reports.expiry.sortQuantity')}</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button className="btn-secondary flex items-center gap-2 text-sm">
              <Download size={16} />
              {t('reports.expiry.exportReport')}
            </button>
          </div>
        </div>
      </div>

      {/* Expiry Items Table */}
      <div className="bg-white rounded-xl border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.expiry.expiryTracking')}</h3>
          <p className="text-sm text-slate-500">{t('reports.expiry.immediateAttention')}</p>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.medicine')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.batchInfo')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.quantity')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.expiryDate')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.costValue')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.status')}</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">{t('reports.expiry.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredItems
                .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                .map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-slate-800">{item.name}</p>
                      <p className="text-sm text-slate-500">{item.category}</p>
                      <p className="text-xs text-slate-400">{item.location}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm font-mono text-slate-800">{item.batchNumber}</p>
                      <p className="text-xs text-slate-500">{item.supplier}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-semibold text-slate-800">
                      {t('reports.expiry.unitsCount', { count: item.quantity })}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="text-sm text-slate-800">
                        {new Date(item.expiryDate).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US')}
                      </p>
                      <p className={`text-xs font-medium ${
                        item.daysToExpiry < 0 ? 'text-red-600' :
                        item.daysToExpiry <= 7 ? 'text-orange-600' :
                        item.daysToExpiry <= 30 ? 'text-amber-600' :
                        'text-slate-500'
                      }`}>
                        {getDaysText(item.daysToExpiry)}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-semibold text-slate-800">
                      {t('common.currency')} {item.costValue.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(item.status)}
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusBadge(item.status)}`}>
                        {getStatusLabel(item.status)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {item.status === 'expired' ? (
                        <>
                          <button className="p-1.5 rounded-lg hover:bg-red-100 text-red-600 transition-colors" title={t('reports.expiry.dispose')}>
                            <Trash2 size={14} />
                          </button>
                          <button className="p-1.5 rounded-lg hover:bg-blue-100 text-blue-600 transition-colors" title={t('reports.expiry.returnToSupplier')}>
                            <RotateCcw size={14} />
                          </button>
                        </>
                      ) : (
                        <button className="p-1.5 rounded-lg hover:bg-amber-100 text-amber-600 transition-colors" title={t('reports.expiry.markDiscount')}>
                          <Package size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredItems.length > 0 && (
          <TablePagination
            currentPage={currentPage}
            totalItems={filteredItems.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
          />
        )}
      </div>

      {/* Batch Tracking */}
      <div className="bg-white rounded-xl border border-slate-200">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800">{t('reports.expiry.batchTracking')}</h3>
          <p className="text-sm text-slate-500">{t('reports.expiry.batchHistory')}</p>
        </div>
        
        <div className="p-6 space-y-4">
          {loading ? (
            <p className="text-sm text-slate-400 text-center py-6">Loading batch tracking...</p>
          ) : batches.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-6">No batches with expiry dates found.</p>
          ) : (
            batches.map((batch, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                    batch.status === 'expired' ? 'bg-red-100 text-red-600' :
                    batch.status === 'active' ? 'bg-emerald-100 text-emerald-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    <Package size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-slate-800">{batch.medicine}</p>
                    <p className="text-sm text-slate-600">{t('reports.expiry.batchLabel', { batch: batch.batchNumber })}</p>
                    <p className="text-xs text-slate-500">
                      {t('reports.expiry.producedLabel', { date: new Date(batch.productionDate).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US') })}
                      Expires: {new Date(batch.expiryDate).toLocaleDateString('en-ET')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-slate-800">{batch.quantity} units</p>
                  <p className="text-xs text-slate-500">{batch.supplier}</p>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium mt-1 ${
                    batch.status === 'expired' ? 'bg-red-100 text-red-700' :
                    batch.status === 'active' ? 'bg-emerald-100 text-emerald-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {batch.status.charAt(0).toUpperCase() + batch.status.slice(1)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}