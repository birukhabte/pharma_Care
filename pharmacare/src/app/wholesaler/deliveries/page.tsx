'use client';

import React, { useEffect, useState } from 'react';
import { Truck, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerDeliveriesPage() {
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [form, setForm] = useState({ wholesaleOrderId: '', driverName: '', driverPhone: '', vehicleInfo: '', deliveryAddress: '' });

  const loadAll = async () => {
    try {
      const [dRes, oRes] = await Promise.all([
        api.get('/wholesaler/deliveries'),
        api.get('/wholesaler/orders'),
      ]);
      setDeliveries(dRes.deliveries || []);
      setOrders(oRes.orders || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load deliveries');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/deliveries', form);
      toast.success('Delivery record created');
      setForm({ wholesaleOrderId: '', driverName: '', driverPhone: '', vehicleInfo: '', deliveryAddress: '' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create delivery');
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const payload: any = { status };
    if (status === 'DELIVERED') {
      payload.receiverName = window.prompt('Receiver Name (Proof of Delivery):', 'Pharmacy Receiver') || '';
    }
    if (status === 'FAILED') {
      payload.failureReason = window.prompt('Delivery Failure Reason:', 'Recipient unavailable') || 'Failed';
    }
    try {
      await api.patch(`/wholesaler/deliveries/${id}/status`, payload);
      toast.success(`Delivery marked ${status}`);
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Update failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Truck className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Delivery & Distribution</h1>
          <p className="text-sm text-slate-500">Assign drivers/vehicles, dispatch shipments, and capture proof of delivery</p>
        </div>
      </div>

      <form onSubmit={createDelivery} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
        <select required value={form.wholesaleOrderId} onChange={(e) => setForm({ ...form, wholesaleOrderId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="">Select Order...</option>
          {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} — {o.pharmacyName}</option>)}
        </select>
        <input value={form.driverName} onChange={(e) => setForm({ ...form, driverName: e.target.value })} placeholder="Driver Name" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={form.driverPhone} onChange={(e) => setForm({ ...form, driverPhone: e.target.value })} placeholder="Driver Phone" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={form.vehicleInfo} onChange={(e) => setForm({ ...form, vehicleInfo: e.target.value })} placeholder="Vehicle Plate / Info" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={form.deliveryAddress} onChange={(e) => setForm({ ...form, deliveryAddress: e.target.value })} placeholder="Delivery Address" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus size={15} /> Create Delivery
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">Delivery #</th>
              <th className="text-left px-4 py-3">Order</th>
              <th className="text-left px-4 py-3">Driver / Vehicle</th>
              <th className="text-left px-4 py-3">Address</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deliveries.map((d) => (
              <tr key={d._id}>
                <td className="px-4 py-3 font-mono text-xs">{d.deliveryNumber}</td>
                <td className="px-4 py-3">{d.wholesaleOrderId?.orderNumber} ({d.wholesaleOrderId?.pharmacyName})</td>
                <td className="px-4 py-3 text-xs">{d.driverName || 'Unassigned'} {d.vehicleInfo ? `· ${d.vehicleInfo}` : ''}</td>
                <td className="px-4 py-3 text-xs">{d.deliveryAddress}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100">{d.status}</span></td>
                <td className="px-4 py-3 text-right space-x-2 text-xs">
                  {['PENDING', 'ASSIGNED'].includes(d.status) && (
                    <button onClick={() => updateStatus(d._id, 'DISPATCHED')} className="text-[#0C4A6E] font-semibold hover:underline cursor-pointer">Dispatch</button>
                  )}
                  {['DISPATCHED', 'IN_TRANSIT'].includes(d.status) && (
                    <>
                      <button onClick={() => updateStatus(d._id, 'DELIVERED')} className="text-emerald-700 font-semibold hover:underline cursor-pointer">Confirm Delivered</button>
                      <button onClick={() => updateStatus(d._id, 'FAILED')} className="text-rose-700 font-semibold hover:underline cursor-pointer">Mark Failed</button>
                    </>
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

