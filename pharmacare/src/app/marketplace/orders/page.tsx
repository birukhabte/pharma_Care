'use client';

import React, { useEffect, useState } from 'react';
import { ClipboardList, RotateCcw, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function PharmacyMarketplaceOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);

  const loadData = async () => {
    try {
      const [ordRes, invRes] = await Promise.all([
        api.get('/marketplace/orders'),
        api.get('/marketplace/invoices'),
      ]);
      setOrders(ordRes.orders || []);
      setInvoices(invRes.invoices || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load B2B orders');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const respondProposal = async (orderId: string, itemIndex: number, approve: boolean) => {
    try {
      await api.patch(`/marketplace/orders/${orderId}/approve-quantity`, { itemIndex, approve });
      toast.success(approve ? 'Quantity change approved' : 'Quantity change rejected');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Action failed');
    }
  };

  const requestReturn = async (order: any) => {
    const firstItem = order.items?.[0];
    if (!firstItem) return;
    const reason = window.prompt('Return reason (damaged, incorrect_product, incorrect_quantity, expired, near_expiry, other):', 'damaged');
    if (!reason) return;
    try {
      await api.post(`/marketplace/orders/${order._id}/returns`, {
        items: [{ wholesaleProductId: firstItem.wholesaleProductId, quantity: firstItem.quantity, reason }],
        notes: 'Submitted from Pharmacy B2B Orders',
      });
      toast.success('Return request submitted');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Return request failed');
    }
  };

  const payInvoice = async (inv: any) => {
    const ref = window.prompt('Enter Telebirr / Bank payment reference:', `TB-${Date.now()}`);
    if (!ref) return;
    try {
      await api.post('/marketplace/payments', {
        invoiceId: inv._id,
        amount: inv.balanceDue,
        paymentMethod: 'mobile',
        gatewayReference: ref,
      });
      toast.success('Payment submitted for wholesaler verification');
      loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Payment submission failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <ClipboardList className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">B2B Wholesale Orders & Invoices</h1>
          <p className="text-sm text-slate-500">Track wholesale orders, approve quantity proposals, pay invoices, and request returns</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">Order #</th>
              <th className="text-left px-4 py-3">Wholesaler</th>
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
                <td className="px-4 py-3">{o.wholesalerId?.businessName || 'Wholesaler'}</td>
                <td className="px-4 py-3 text-right font-semibold">{Number(o.totalAmount).toLocaleString()}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100">{o.status}</span></td>
                <td className="px-4 py-3 text-xs">{o.paymentStatus}</td>
                <td className="px-4 py-3 text-right space-x-2">
                  {(o.items || []).map((it: any, idx: number) =>
                    it.pendingQuantityProposal?.status === 'PENDING' ? (
                      <span key={idx} className="inline-flex items-center gap-1 mr-2">
                        <button onClick={() => respondProposal(o._id, idx, true)} className="px-2 py-1 rounded bg-emerald-600 text-white text-xs cursor-pointer">Approve Qty ({it.pendingQuantityProposal.proposedQty})</button>
                        <button onClick={() => respondProposal(o._id, idx, false)} className="px-2 py-1 rounded bg-rose-600 text-white text-xs cursor-pointer">Reject</button>
                      </span>
                    ) : null
                  )}
                  {['DISPATCHED', 'DELIVERED', 'COMPLETED'].includes(o.status) && (
                    <button onClick={() => requestReturn(o)} className="text-xs font-semibold text-amber-700 hover:underline inline-flex items-center gap-1 cursor-pointer">
                      <RotateCcw size={13} /> Request Return
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <div className="p-4 border-b border-slate-100 font-bold text-slate-900">Wholesale Invoices</div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">Invoice #</th>
              <th className="text-left px-4 py-3">Wholesaler</th>
              <th className="text-right px-4 py-3">Total</th>
              <th className="text-right px-4 py-3">Balance Due</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.map((inv) => (
              <tr key={inv._id}>
                <td className="px-4 py-3 font-mono text-xs">{inv.invoiceNumber}</td>
                <td className="px-4 py-3">{inv.wholesalerId?.businessName || inv.partyName}</td>
                <td className="px-4 py-3 text-right">{Number(inv.totalAmount).toLocaleString()} ETB</td>
                <td className="px-4 py-3 text-right font-semibold">{Number(inv.balanceDue).toLocaleString()} ETB</td>
                <td className="px-4 py-3 text-xs">{inv.status}</td>
                <td className="px-4 py-3 text-right">
                  {inv.balanceDue > 0 && (
                    <button onClick={() => payInvoice(inv)} className="px-3 py-1 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                      <CreditCard size={13} /> Pay (Telebirr/Mobile)
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

