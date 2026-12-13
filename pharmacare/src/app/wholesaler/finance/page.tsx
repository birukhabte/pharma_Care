'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerFinancePage() {
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [creditNotes, setCreditNotes] = useState<any[]>([]);
  const [tab, setTab] = useState<'invoices' | 'payments' | 'credit-notes'>('invoices');

  const loadAll = async () => {
    try {
      const [iRes, pRes, cRes] = await Promise.all([
        api.get('/wholesaler/finance/invoices'),
        api.get('/wholesaler/finance/payments'),
        api.get('/wholesaler/finance/credit-notes'),
      ]);
      setInvoices(iRes.invoices || []);
      setPayments(pRes.payments || []);
      setCreditNotes(cRes.creditNotes || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load financial data');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const recordPayment = async (inv: any) => {
    const amtStr = window.prompt(`Enter payment amount (Balance due: ${inv.balanceDue} ETB):`, String(inv.balanceDue));
    if (!amtStr) return;
    try {
      await api.post('/wholesaler/finance/payments', {
        invoiceId: inv._id,
        direction: inv.invoiceType === 'CUSTOMER' ? 'INBOUND' : 'OUTBOUND',
        amount: Number(amtStr),
        paymentMethod: 'cash',
        autoVerify: true,
      });
      toast.success('Payment recorded');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Payment failed');
    }
  };

  const verifyPayment = async (paymentId: string, approved: boolean) => {
    try {
      await api.patch(`/wholesaler/finance/payments/${paymentId}/verify`, { approved });
      toast.success(approved ? 'Payment verified' : 'Payment marked failed');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Verification failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Wallet className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesale Finance & Payments</h1>
            <p className="text-sm text-slate-500">Customer & supplier invoices, Telebirr/bank payment verification, and credit notes</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(['invoices', 'payments', 'credit-notes'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${tab === t ? 'bg-[#0C4A6E] text-white' : 'bg-white border border-[#D4E3EB]'}`}>
              {t.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {tab === 'invoices' && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="text-left px-4 py-3">Invoice #</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="text-left px-4 py-3">Party</th>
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
                  <td className="px-4 py-3 text-xs">{inv.invoiceType}</td>
                  <td className="px-4 py-3 font-medium">{inv.partyName}</td>
                  <td className="px-4 py-3 text-right">{Number(inv.totalAmount).toLocaleString()} ETB</td>
                  <td className="px-4 py-3 text-right font-semibold">{Number(inv.balanceDue).toLocaleString()} ETB</td>
                  <td className="px-4 py-3 text-xs">{inv.status}</td>
                  <td className="px-4 py-3 text-right">
                    {inv.balanceDue > 0 && (
                      <button onClick={() => recordPayment(inv)} className="px-3 py-1 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">
                        Record Cash Payment
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payments' && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="text-left px-4 py-3">Ref</th>
                <th className="text-left px-4 py-3">Method</th>
                <th className="text-left px-4 py-3">Gateway Ref</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-right px-4 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p._id}>
                  <td className="px-4 py-3 font-mono text-xs">{p.paymentReference}</td>
                  <td className="px-4 py-3 capitalize">{p.paymentMethod}</td>
                  <td className="px-4 py-3 text-xs">{p.gatewayReference || '-'}</td>
                  <td className="px-4 py-3 text-right font-semibold">{Number(p.amount).toLocaleString()} ETB</td>
                  <td className="px-4 py-3 text-xs">{p.status}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    {p.status === 'PENDING_VERIFICATION' && (
                      <>
                        <button onClick={() => verifyPayment(p._id, true)} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs inline-flex items-center gap-1 cursor-pointer">
                          <CheckCircle2 size={13} /> Verify
                        </button>
                        <button onClick={() => verifyPayment(p._id, false)} className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs cursor-pointer">Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'credit-notes' && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="text-left px-4 py-3">Credit Note #</th>
                <th className="text-left px-4 py-3">Pharmacy</th>
                <th className="text-right px-4 py-3">Amount</th>
                <th className="text-left px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {creditNotes.map((cn) => (
                <tr key={cn._id}>
                  <td className="px-4 py-3 font-mono text-xs">{cn.creditNoteNumber}</td>
                  <td className="px-4 py-3">{cn.wholesaleCustomerId?.pharmacyName}</td>
                  <td className="px-4 py-3 text-right font-semibold">{Number(cn.amount).toLocaleString()} ETB</td>
                  <td className="px-4 py-3 text-xs">{cn.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

