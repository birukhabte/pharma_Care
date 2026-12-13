'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, XCircle, PauseCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function AdminWholesalersPage() {
  const [wholesalers, setWholesalers] = useState<any[]>([]);
  const [monitoring, setMonitoring] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState<any>(null);

  const loadAll = async () => {
    try {
      const [wRes, mRes] = await Promise.all([
        api.get(`/admin/wholesalers${statusFilter !== 'ALL' ? `?status=${statusFilter}` : ''}`),
        api.get('/admin/wholesalers/monitoring'),
      ]);
      setWholesalers(wRes.wholesalers || []);
      setMonitoring(mRes);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load wholesaler admin console');
    }
  };

  useEffect(() => {
    loadAll();
  }, [statusFilter]);

  const updateStatus = async (id: string, status: string) => {
    let reason = '';
    if (status === 'REJECTED' || status === 'SUSPENDED') {
      reason = window.prompt(`Enter ${status.toLowerCase()} reason:`) || '';
      if (status === 'REJECTED' && !reason.trim()) return;
    }
    try {
      await api.patch(`/admin/wholesalers/${id}/status`, { status, reason });
      toast.success(`Wholesaler status updated to ${status}`);
      loadAll();
      if (selected?.wholesaler?._id === id) {
        const det = await api.get(`/admin/wholesalers/${id}`);
        setSelected(det);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Status update failed');
    }
  };

  const inspectWholesaler = async (id: string) => {
    try {
      const det = await api.get(`/admin/wholesalers/${id}`);
      setSelected(det);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load details');
    }
  };

  const sum = monitoring?.summary || {};

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Platform Admin — Wholesaler Management</h1>
            <p className="text-sm text-slate-500">Verify pharmaceutical licenses, approve/reject registrations, and monitor wholesale activity</p>
          </div>
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3.5 py-2 rounded-xl border border-[#D4E3EB] bg-white text-sm">
          {['ALL', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED'].map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4">
          <p className="text-xs text-slate-500">Total Wholesalers</p>
          <p className="text-xl sm:text-2xl font-bold text-slate-900">{sum.totalWholesalers ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4">
          <p className="text-xs text-slate-500">Pending Review</p>
          <p className="text-2xl font-bold text-amber-600">{(sum.byStatus?.PENDING || 0) + (sum.byStatus?.UNDER_REVIEW || 0)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4">
          <p className="text-xs text-slate-500">Total Wholesale Products</p>
          <p className="text-xl sm:text-2xl font-bold text-slate-900">{sum.totalProducts ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4">
          <p className="text-xs text-slate-500">Total B2B Order Volume</p>
          <p className="text-2xl font-bold text-[#0C4A6E]">{Number(sum.totalOrderVolume || 0).toLocaleString()} ETB</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">Business Name</th>
              <th className="text-left px-4 py-3">License #</th>
              <th className="text-left px-4 py-3">TIN</th>
              <th className="text-left px-4 py-3">Location</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {wholesalers.map((w) => (
              <tr key={w._id}>
                <td className="px-4 py-3 font-semibold">{w.businessName}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.wholesaleLicenseNumber}</td>
                <td className="px-4 py-3 font-mono text-xs">{w.tinNumber}</td>
                <td className="px-4 py-3 text-xs">{w.city}, {w.region}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100">{w.status}</span></td>
                <td className="px-4 py-3 text-right space-x-2 text-xs">
                  <button onClick={() => inspectWholesaler(w._id)} className="text-[#0C4A6E] font-semibold hover:underline cursor-pointer">Inspect</button>
                  {w.status !== 'APPROVED' && (
                    <button onClick={() => updateStatus(w._id, 'APPROVED')} className="text-emerald-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer">
                      <CheckCircle2 size={13} /> Approve
                    </button>
                  )}
                  {['PENDING', 'UNDER_REVIEW'].includes(w.status) && (
                    <button onClick={() => updateStatus(w._id, 'REJECTED')} className="text-rose-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer">
                      <XCircle size={13} /> Reject
                    </button>
                  )}
                  {w.status === 'APPROVED' && (
                    <button onClick={() => updateStatus(w._id, 'SUSPENDED')} className="text-amber-700 font-semibold inline-flex items-center gap-1 hover:underline cursor-pointer">
                      <PauseCircle size={13} /> Suspend
                    </button>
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
            <h2 className="font-bold text-slate-900">{selected.wholesaler?.businessName} — Documents & Activity</h2>
            <button onClick={() => setSelected(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">Close</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <p><span className="font-semibold">Registration #:</span> {selected.wholesaler?.registrationNumber}</p>
            <p><span className="font-semibold">Contact:</span> {selected.wholesaler?.contactPerson} ({selected.wholesaler?.businessPhone})</p>
            <p><span className="font-semibold">Staff Count:</span> {selected.staffCount}</p>
            <p><span className="font-semibold">License Document:</span> {selected.wholesaler?.licenseDocument?.url || 'Not uploaded'}</p>
          </div>
        </div>
      )}
    </div>
  );
}

