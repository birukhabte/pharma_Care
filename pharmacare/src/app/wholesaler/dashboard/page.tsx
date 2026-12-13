'use client';

import React, { useEffect, useState } from 'react';
import {
  Package,
  ShoppingCart,
  Users,
  AlertTriangle,
  Clock,
  TrendingUp,
  Wallet,
  CheckCircle2,
  Truck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set('startDate', startDate);
      if (endDate) qs.set('endDate', endDate);
      const res = await api.get(`/wholesalers/dashboard${qs.toString() ? `?${qs}` : ''}`);
      setData(res);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load wholesaler dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="p-6 grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 bg-white rounded-2xl border border-[#D4E3EB] animate-pulse" />
        ))}
      </div>
    );
  }

  const m = data?.metrics || {};
  const cards = [
    { label: 'Total Products', value: m.totalProducts ?? 0, sub: `${m.activeProducts ?? 0} active`, icon: <Package size={18} /> },
    { label: 'Inventory Qty', value: m.totalInventoryQty ?? 0, sub: `${m.lowStockProducts ?? 0} low stock`, icon: <AlertTriangle size={18} /> },
    { label: 'Expiring Batches', value: m.expiringProducts ?? 0, sub: `${m.expiredProducts ?? 0} expired`, icon: <Clock size={18} /> },
    { label: 'Pharmacy Customers', value: m.totalPharmacyCustomers ?? 0, sub: 'Approved B2B buyers', icon: <Users size={18} /> },
    { label: 'Pending Orders', value: m.pendingOrders ?? 0, sub: `${m.confirmedOrders ?? 0} confirmed`, icon: <ShoppingCart size={18} /> },
    { label: 'Awaiting Delivery', value: m.awaitingDeliveryOrders ?? 0, sub: `${m.completedOrders ?? 0} completed`, icon: <Truck size={18} /> },
    { label: "Today's Sales", value: `${Number(m.todaySales || 0).toLocaleString()} ETB`, sub: `Monthly: ${Number(m.monthlySales || 0).toLocaleString()} ETB`, icon: <TrendingUp size={18} /> },
    { label: 'Outstanding Payments', value: `${Number(m.outstandingPayments || 0).toLocaleString()} ETB`, sub: 'Unpaid / partial invoices', icon: <Wallet size={18} /> },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesaler Dashboard</h1>
          <p className="text-sm text-slate-500">Real-time wholesale operations, inventory, orders, and financial overview</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] bg-white text-xs" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] bg-white text-xs" />
          <button onClick={loadDashboard} className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">
            Apply Filter
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="bg-white rounded-2xl border border-[#D4E3EB] p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wide">{c.label}</span>
              <span className="p-2 rounded-xl bg-[#E2EFF5] text-[#0C4A6E]">{c.icon}</span>
            </div>
            <p className="text-xl sm:text-2xl font-bold text-slate-900">{c.value}</p>
            <p className="text-xs text-slate-500 mt-1">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Sales & Order Trends</h2>
          <div className="h-64">
            {data?.charts?.salesTrends?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.charts.salesTrends}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2EFF5" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="sales" stroke="#0C4A6E" fill="#BAE6FD" name="Sales (ETB)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No sales trend data yet</div>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">Top-Selling Medicines</h2>
          <div className="h-64">
            {data?.charts?.topSellingMedicines?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.topSellingMedicines}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2EFF5" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#0284C7" radius={[6, 6, 0, 0]} name="Revenue (ETB)" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">No medicine sales data yet</div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
          <h2 className="text-base font-bold text-slate-900 mb-3">Recent Orders</h2>
          {data?.recentOrders?.length ? (
            <div className="divide-y divide-slate-100">
              {data.recentOrders.map((o: any) => (
                <div key={o._id} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{o.orderNumber}</p>
                    <p className="text-xs text-slate-500">{o.pharmacyName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{Number(o.totalAmount).toLocaleString()} ETB</p>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">{o.status}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No orders received yet.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
          <h2 className="text-base font-bold text-slate-900 mb-3">Low-Stock & Expiry Alerts</h2>
          <div className="space-y-2">
            {(data?.lowStockAlerts || []).map((p: any) => (
              <div key={p._id} className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs">
                <span className="font-medium text-amber-900">{p.medicineId?.name || p.sku}</span>
                <span className="font-bold text-amber-800">{p.availableQty} left</span>
              </div>
            ))}
            {(data?.expiryAlerts || []).map((b: any) => (
              <div key={b._id} className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between text-xs">
                <span className="font-medium text-rose-900">{b.medicineId?.name} (Batch {b.batchNumber})</span>
                <span className="font-bold text-rose-800">Exp: {new Date(b.expiryDate).toLocaleDateString()}</span>
              </div>
            ))}
            {!data?.lowStockAlerts?.length && !data?.expiryAlerts?.length && (
              <div className="flex items-center gap-2 text-sm text-emerald-700">
                <CheckCircle2 size={16} /> All inventory levels and expiry dates look healthy.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

