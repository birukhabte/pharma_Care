'use client';

import React, { useEffect, useState } from 'react';
import { ShoppingCart, FileText, Plus, Trash2, X } from 'lucide-react';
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

  // Manual Order Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [customers, setCustomers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [wholesaleCustomerId, setWholesaleCustomerId] = useState('');
  const [newCustomer, setNewCustomer] = useState({ pharmacyName: '', phone: '' });
  const [orderItems, setOrderItems] = useState<Array<{ wholesaleProductId: string; quantity: string }>>([
    { wholesaleProductId: '', quantity: '1' },
  ]);
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [initialStatus, setInitialStatus] = useState<'CONFIRMED' | 'PENDING'>('CONFIRMED');
  const [submitting, setSubmitting] = useState(false);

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

  const openCreateModal = async () => {
    setCreateOpen(true);
    try {
      const [cRes, pRes] = await Promise.all([
        api.get('/wholesaler/customers'),
        api.get('/wholesaler/catalog/products?status=active&limit=100'),
      ]);
      setCustomers((cRes.customers || []).filter((c: any) => c.status === 'approved'));
      setProducts((pRes.products || []).filter((p: any) => p.availableQty > 0));
    } catch {}
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = orderItems.filter((i) => i.wholesaleProductId && Number(i.quantity) >= 1);
    if (validItems.length === 0) {
      toast.error('Please add at least one product and quantity');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/wholesaler/orders', {
        ...(customerMode === 'existing'
          ? { wholesaleCustomerId }
          : { pharmacyName: newCustomer.pharmacyName, phone: newCustomer.phone }),
        items: validItems.map((i) => ({ wholesaleProductId: i.wholesaleProductId, quantity: Number(i.quantity) })),
        deliveryAddress,
        notes,
        initialStatus,
      });
      toast.success('Order registered and stock reserved');
      setCreateOpen(false);
      setOrderItems([{ wholesaleProductId: '', quantity: '1' }]);
      setDeliveryAddress('');
      setNotes('');
      loadOrders();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to register order');
    } finally {
      setSubmitting(false);
    }
  };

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
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesale Orders</h1>
            <p className="text-sm text-slate-500">Review, register manual orders, allocate batches, pack, dispatch, and invoice pharmacy bulk orders</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={openCreateModal}
            className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus size={15} /> New Order
          </button>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3.5 py-2 rounded-xl border border-[#D4E3EB] bg-white text-sm">
            {['ALL', 'PENDING', 'CONFIRMED', 'PROCESSING', 'PACKED', 'DISPATCHED', 'DELIVERED', 'COMPLETED', 'REJECTED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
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
            {orders.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">No wholesale orders yet. Click "+ New Order" to register one manually.</td></tr>
            ) : orders.map((o) => (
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

      {/* Register Manual Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#D4E3EB] w-full max-w-2xl shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2EFF5] flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Register Manual Order</h2>
                <p className="text-xs text-slate-500">Create an order for a pharmacy customer and reserve batch stock automatically</p>
              </div>
              <button onClick={() => setCreateOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateOrder} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex gap-2">
                <button type="button" onClick={() => setCustomerMode('existing')} className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${customerMode === 'existing' ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700'}`}>
                  Existing Customer
                </button>
                <button type="button" onClick={() => setCustomerMode('new')} className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${customerMode === 'new' ? 'bg-[#0C4A6E] text-white' : 'bg-slate-100 text-slate-700'}`}>
                  Quick / New Pharmacy
                </button>
              </div>

              {customerMode === 'existing' ? (
                <select required value={wholesaleCustomerId} onChange={(e) => setWholesaleCustomerId(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
                  <option value="">Select Pharmacy Customer...</option>
                  {customers.map((c) => <option key={c._id} value={c._id}>{c.pharmacyName} ({c.phone})</option>)}
                </select>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input required value={newCustomer.pharmacyName} onChange={(e) => setNewCustomer({ ...newCustomer, pharmacyName: e.target.value })} placeholder="Pharmacy Name *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
                  <input required value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} placeholder="Phone *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-slate-700">Order Items</span>
                  <button type="button" onClick={() => setOrderItems([...orderItems, { wholesaleProductId: '', quantity: '1' }])} className="text-xs font-semibold text-[#0C4A6E] inline-flex items-center gap-1 cursor-pointer">
                    <Plus size={13} /> Add Item
                  </button>
                </div>
                {orderItems.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                    <select
                      required
                      value={it.wholesaleProductId}
                      onChange={(e) => {
                        const prod = products.find((p) => p._id === e.target.value);
                        const next = [...orderItems];
                        next[idx] = {
                          wholesaleProductId: e.target.value,
                          quantity: String(prod?.moq || 1),
                        };
                        setOrderItems(next);
                      }}
                      className="col-span-8 px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs bg-white"
                    >
                      <option value="">Select Product...</option>
                      {products.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.brandName || p.medicineId?.name} ({p.unitOfMeasurement}) — {p.wholesalePrice} ETB · Stock: {p.availableQty} · MOQ: {p.moq}
                        </option>
                      ))}
                    </select>
                    <input
                      required
                      type="number"
                      min={1}
                      value={it.quantity}
                      onChange={(e) => {
                        const next = [...orderItems];
                        next[idx].quantity = e.target.value;
                        setOrderItems(next);
                      }}
                      placeholder="Qty"
                      className="col-span-3 px-3 py-2 rounded-xl border border-[#D4E3EB] text-xs"
                    />
                    {orderItems.length > 1 && (
                      <button type="button" onClick={() => setOrderItems(orderItems.filter((_, i) => i !== idx))} className="col-span-1 text-rose-600 cursor-pointer"><Trash2 size={14} /></button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Delivery Address" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
                <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as any)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
                  <option value="CONFIRMED">Status: Confirmed</option>
                  <option value="PENDING">Status: Pending</option>
                </select>
              </div>
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Order Notes (optional)" className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setCreateOpen(false)} className="px-4 py-2 rounded-xl border border-[#D4E3EB] text-xs font-semibold cursor-pointer">Cancel</button>
                <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer">
                  {submitting ? 'Creating Order...' : 'Register Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
