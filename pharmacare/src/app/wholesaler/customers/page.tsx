'use client';

import React, { useEffect, useState } from 'react';
import { Users, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerCustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState({ pharmacyName: '', contactPerson: '', phone: '', email: '', city: '', creditLimit: '50000' });

  const loadCustomers = async () => {
    try {
      const res = await api.get('/wholesaler/customers');
      setCustomers(res.customers || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load customers');
    }
  };

  useEffect(() => {
    loadCustomers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/customers', { ...form, creditLimit: Number(form.creditLimit || 0) });
      toast.success('Pharmacy customer added');
      setForm({ pharmacyName: '', contactPerson: '', phone: '', email: '', city: '', creditLimit: '50000' });
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add customer');
    }
  };

  const updateCustomer = async (id: string, payload: any) => {
    try {
      await api.patch(`/wholesaler/customers/${id}`, payload);
      toast.success('Customer updated');
      loadCustomers();
    } catch (err: any) {
      toast.error(err?.message || 'Update failed');
    }
  };

  const viewDetail = async (id: string) => {
    try {
      const res = await api.get(`/wholesaler/customers/${id}`);
      setSelected(res);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load details');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Users className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Pharmacy Customers</h1>
          <p className="text-sm text-slate-500">Manage registered pharmacy buyers, credit limits, payment terms, and purchase history</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
        <input required value={form.pharmacyName} onChange={(e) => setForm({ ...form, pharmacyName: e.target.value })} placeholder="Pharmacy Name *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="Contact Person *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input type="number" value={form.creditLimit} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} placeholder="Credit Limit (ETB)" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
          <Plus size={15} /> Add Pharmacy
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">Pharmacy</th>
              <th className="text-left px-4 py-3">Contact</th>
              <th className="text-right px-4 py-3">Credit Limit</th>
              <th className="text-right px-4 py-3">Balance</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.map((c) => (
              <tr key={c._id}>
                <td className="px-4 py-3 font-semibold">{c.pharmacyName}</td>
                <td className="px-4 py-3 text-xs">{c.contactPerson} · {c.phone}</td>
                <td className="px-4 py-3 text-right">{Number(c.creditLimit).toLocaleString()} ETB</td>
                <td className="px-4 py-3 text-right">{Number(c.outstandingBalance).toLocaleString()} ETB</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100 capitalize">{c.status}</span></td>
                <td className="px-4 py-3 text-right space-x-2 text-xs">
                  <button onClick={() => viewDetail(c._id)} className="text-[#0C4A6E] font-semibold hover:underline cursor-pointer">History</button>
                  {c.status !== 'approved' && (
                    <button onClick={() => updateCustomer(c._id, { status: 'approved' })} className="text-emerald-700 font-semibold hover:underline cursor-pointer">Approve</button>
                  )}
                  {c.status !== 'blocked' ? (
                    <button onClick={() => updateCustomer(c._id, { status: 'blocked' })} className="text-rose-700 font-semibold hover:underline cursor-pointer">Block</button>
                  ) : (
                    <button onClick={() => updateCustomer(c._id, { status: 'approved' })} className="text-emerald-700 font-semibold hover:underline cursor-pointer">Reactivate</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900">Purchase History — {selected.customer?.pharmacyName}</h2>
            <button onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">Close</button>
          </div>
          {selected.orders?.length ? (
            <div className="divide-y divide-slate-100 text-sm">
              {selected.orders.map((o: any) => (
                <div key={o._id} className="py-2 flex justify-between">
                  <span>{o.orderNumber} ({o.status})</span>
                  <span className="font-semibold">{Number(o.totalAmount).toLocaleString()} ETB</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400">No orders from this pharmacy yet.</p>
          )}
        </div>
      )}
    </div>
  );
}

