'use client';

import React, { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const loadAll = async () => {
    try {
      const [rRes, wRes] = await Promise.all([
        api.get('/wholesaler/returns'),
        api.get('/wholesaler/inventory/warehouses'),
      ]);
      setReturns(rRes.returns || []);
      setWarehouses(wRes.warehouses || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load returns');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const reviewReturn = async (id: string, approve: boolean) => {
    try {
      await api.patch(`/wholesaler/returns/${id}/review`, { approve });
      toast.success(approve ? 'Return approved' : 'Return rejected');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Review failed');
    }
  };

  const inspectReturn = async (ret: any) => {
    const disposition = window.prompt('Inspection disposition (restock, quarantine, damaged, expired):', 'quarantine');
    if (!disposition) return;
    try {
      await api.post(`/wholesaler/returns/${ret._id}/inspect`, {
        warehouseId: warehouses[0]?._id,
        resolution: 'credit_note',
        items: (ret.items || []).map((i: any) => ({
          itemId: i._id,
          inspectedQty: i.requestedQty,
          disposition,
        })),
      });
      toast.success('Return inspected & credit note issued');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Inspection failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <RotateCcw className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Returns & Expiry Inspection</h1>
          <p className="text-sm text-slate-500">Review pharmacy return requests, inspect received goods, and issue credit notes or refunds</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">Return #</th>
              <th className="text-left px-4 py-3">Order</th>
              <th className="text-left px-4 py-3">Items</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Resolution</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {returns.map((r) => (
              <tr key={r._id}>
                <td className="px-4 py-3 font-mono text-xs">{r.returnNumber}</td>
                <td className="px-4 py-3">{r.wholesaleOrderId?.orderNumber} ({r.wholesaleOrderId?.pharmacyName})</td>
                <td className="px-4 py-3 text-xs">{(r.items || []).map((i: any) => `${i.medicineName} (${i.requestedQty})`).join(', ')}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100">{r.status}</span></td>
                <td className="px-4 py-3 text-xs">{r.resolution}</td>
                <td className="px-4 py-3 text-right space-x-2 text-xs">
                  {r.status === 'REQUESTED' && (
                    <>
                      <button onClick={() => reviewReturn(r._id, true)} className="text-emerald-700 font-semibold hover:underline cursor-pointer">Approve</button>
                      <button onClick={() => reviewReturn(r._id, false)} className="text-rose-700 font-semibold hover:underline cursor-pointer">Reject</button>
                    </>
                  )}
                  {['APPROVED', 'RECEIVED'].includes(r.status) && (
                    <button onClick={() => inspectReturn(r)} className="px-2.5 py-1 rounded bg-[#0C4A6E] text-white font-semibold cursor-pointer">Inspect & Resolve</button>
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

