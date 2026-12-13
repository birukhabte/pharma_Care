'use client';

import React, { useEffect, useState } from 'react';
import { ShoppingCart, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

const NEXT_STATUS_ACTIONS: Record<string, Array<{ status: string; label: string; color: string }>> = {
  PENDING: [
    { status: 'CONFIRMED', label: 'Confirm Order', color: 'bg-emerald-600 text-white' },
    { status: 'REJECTED', label: 'Reject', color: 'bg-rose-600 text-white' },
  ],
  CONFIRMED: [{ status: 'PROCESSING', label: 'Start Processing', color: 'bg-[#0C4A6E] text-white' }],
  PROCESSING: [{ status: 'PACKED', label: 'Mark Packed', color: 'bg-[#0C4A6E] text-white' }],
  PACKED: [{ status: 'DISPATCHED', label: 'Dispatch', color: 'bg-sky-700 text-white' }],
  DISPATCHED: [{ status: 'DELIVERED', label: 'Mark Delivered', color: 'bg-emerald-700 text-white' }],
  DELIVERED: [{ status: 'COMPLETED', label: 'Complete', color: 'bg-slate-900 text-white' }],
};

export default function WholesalerOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);

  const loadOrders = async () => {
    try {
      const res = await api.get(`/wholesaler/orders${statusFilter !== 'ALL' ? `?status=${statusFilter}` : ''}`);
      setOrders(res.orders || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load orders');
    }
  };

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const updateStatus = async (orderId: string, status: string) => {
    let reason = '';
    if (status === 'REJECTED') {
      reason = window.prompt('Enter rejection reason:') || '';
      if (!reason.trim()) return;
    }
    try {
      await api.patch(`/wholesaler/orders/${orderId}/status`, { status, reason });
      toast.success(`Order updated to ${status}`);
      loadOrders();
      if (selectedOrder?._id === orderId) {
        const res = await api.get(`/wholesaler/orders/${orderId}`);
        setSelectedOrder(res.order);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update order');
    }
  };

  const generateInvoice = async (orderId: string) => {
    try {
      const res = await api.post('/wholesaler/finance/invoices', { wholesaleOrderId: orderId });
      toast.success(`Invoice ${res.invoice?.invoiceNumber} ready`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate invoice');
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Wholesale Orders</h1>
            <p className="text-sm text-slate-500">Review, allocate batches, pack, dispatch, and invoice pharmacy bulk orders</p>
          </div>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3.5 py-2 rounded-xl border border-[#D4E3EB] bg-white text-sm">
          {['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">Order #</th>
              <th className="text-left px-4 py-3">Pharmacy</th>
              <th className="text-right px-4 py-3">Items</th>
              <th className="text-right px-4 py-3">Total (ETB)</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Payment</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {orders.map((o) => (
              <tr key={o._id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{o.orderNumber}</td>
                <td className="px-4 py-3">{o.pharmacyName}</td>
                <td className="px-4 py-3 text-right">{o.items?.length || 0}</td>
                <td className="px-4 py-3 text-right font-semibold">{Number(o.totalAmount).toLocaleString()}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100">{o.status}</span></td>
                <td className="px-4 py-3 text-xs">{o.paymentStatus}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  <button onClick={() => setSelectedOrder(o)} className="text-xs font-semibold text-[#0C4A6E] hover:underline cursor-pointer">Details</button>
                  <button onClick={() => generateInvoice(o._id)} className="text-xs font-semibold text-slate-700 hover:underline inline-flex items-center gap-1 cursor-pointer">
                    <FileText size={13} /> Invoice
                  </button>
                  {(NEXT_STATUS_ACTIONS[o.status] || []).map((act) => (
                    <button key={act.status} onClick={() => updateStatus(o._id, act.status)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${act.color}`}>
                      {act.label}
                    </button>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedOrder && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900">Order {selectedOrder.orderNumber} — {selectedOrder.pharmacyName}</h2>
            <button onClick={() => setSelectedOrder(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">Close</button>
          </div>
          <div className="space-y-2 text-sm">
            {selectedOrder.items?.map((item: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 flex flex-wrap justify-between gap-2">
                <div>
                  <p className="font-semibold">{item.medicineName} ({item.sku})</p>
                  <p className="text-xs text-slate-500">
                    Batches: {(item.batchAllocations || []).map((b: any) => `${b.batchNumber} (${b.quantity})`).join(', ')}
                  </p>
                </div>
                <div className="text-right">
                  <p>{item.quantity} × {item.unitPrice} ETB = <span className="font-bold">{item.lineTotal} ETB</span></p>
                </div>
              </div>
            ))}
          </div>
          <div>
            <h3 className="text-xs font-bold uppercase text-slate-500 mb-2">Order Audit History</h3>
            <div className="space-y-1 text-xs text-slate-600">
              {(selectedOrder.history || []).map((h: any, i: number) => (
                <p key={i}>• [{new Date(h.timestamp).toLocaleString()}] {h.action} by {h.performedByName} {h.note ? `— ${h.note}` : ''}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

