'use client';

import React, { useEffect, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

const STAFF_ROLES = [
  { value: 'warehouse_manager', label: 'Warehouse Manager' },
  { value: 'inventory_officer', label: 'Inventory Officer' },
  { value: 'sales_officer', label: 'Sales Officer' },
  { value: 'order_manager', label: 'Order Manager' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'delivery_manager', label: 'Delivery Manager' },
];

export default function WholesalerStaffPage() {
  const [staff, setStaff] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', role: 'inventory_officer', password: '' });

  const loadStaff = async () => {
    setLoading(true);
    try {
      const res = await api.get('/wholesalers/staff');
      setStaff(res.staff || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesalers/staff', form);
      toast.success('Staff member created');
      setForm({ fullName: '', email: '', phone: '', role: 'inventory_officer', password: '' });
      loadStaff();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create staff');
    }
  };

  const toggleStatus = async (member: any) => {
    try {
      const nextStatus = member.status === 'active' ? 'inactive' : 'active';
      await api.patch(`/wholesalers/staff/${member._id}`, { status: nextStatus });
      toast.success(`Staff status set to ${nextStatus}`);
      loadStaff();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update staff');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Users className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesaler Staff & Permissions</h1>
          <p className="text-sm text-slate-500">Create role-scoped accounts for your warehouse, inventory, sales, order, finance, and delivery teams</p>
        </div>
      </div>

      <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end">
        <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Full Name" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="Email" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          {STAFF_ROLES.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
        <input required minLength={8} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Password (8+ chars)" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
          <UserPlus size={16} /> Add Staff
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
            <tr>
              <th className="text-left px-4 py-3">Name</th>
              <th className="text-left px-4 py-3">Email</th>
              <th className="text-left px-4 py-3">Role</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Loading staff...</td></tr>
            ) : staff.map((s) => (
              <tr key={s._id}>
                <td className="px-4 py-3 font-medium text-slate-900">{s.fullName}</td>
                <td className="px-4 py-3 text-slate-600">{s.email}</td>
                <td className="px-4 py-3 capitalize">{String(s.role).replace(/_/g, ' ')}</td>
                <td className="px-4 py-3">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${s.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}`}>
                    {s.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  {s.role !== 'wholesaler_owner' && (
                    <button onClick={() => toggleStatus(s)} className="text-xs font-semibold text-[#0C4A6E] hover:underline cursor-pointer">
                      {s.status === 'active' ? 'Deactivate' : 'Activate'}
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

