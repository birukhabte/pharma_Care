'use client';

import React, { useEffect, useState } from 'react';
import { Building2, ShieldAlert, CheckCircle2, Clock, Save, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

const STATUS_BADGES: Record<string, string> = {
  APPROVED: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  UNDER_REVIEW: 'bg-sky-100 text-sky-800 border-sky-200',
  REJECTED: 'bg-rose-100 text-rose-800 border-rose-200',
  SUSPENDED: 'bg-red-100 text-red-800 border-red-200',
};

export default function WholesalerProfilePage() {
  const [wholesaler, setWholesaler] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const data = await api.get('/wholesalers/profile');
      setWholesaler(data.wholesaler);
      // Sync localStorage status if changed by admin
      const userStr = localStorage.getItem('user');
      if (userStr && data.wholesaler) {
        const u = JSON.parse(userStr);
        u.wholesalerStatus = data.wholesaler.status;
        u.wholesalerName = data.wholesaler.businessName;
        localStorage.setItem('user', JSON.stringify(u));
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleSave = async (resubmit = false) => {
    if (!wholesaler) return;
    setSaving(true);
    try {
      const data = await api.put('/wholesalers/profile', {
        businessName: wholesaler.businessName,
        businessEmail: wholesaler.businessEmail,
        businessPhone: wholesaler.businessPhone,
        address: wholesaler.address,
        region: wholesaler.region,
        city: wholesaler.city,
        contactPerson: wholesaler.contactPerson,
        logo: wholesaler.logo,
        licenseDocument: wholesaler.licenseDocument,
        settings: wholesaler.settings,
        resubmit,
      });
      setWholesaler(data.wholesaler);
      toast.success(resubmit ? 'Application resubmitted for review' : 'Profile updated');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6"><div className="h-48 bg-white rounded-2xl animate-pulse" /></div>;
  }

  if (!wholesaler) {
    return <div className="p-6 text-slate-600">No wholesaler profile found.</div>;
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl border border-[#D4E3EB] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#0C4A6E] text-white flex items-center justify-center">
            <Building2 size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{wholesaler.businessName}</h1>
            <p className="text-sm text-slate-500">
              License: {wholesaler.wholesaleLicenseNumber} · TIN: {wholesaler.tinNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${STATUS_BADGES[wholesaler.status] || ''}`}>
            {wholesaler.status}
          </span>
          <button onClick={loadProfile} className="p-2 rounded-xl border border-[#D4E3EB] hover:bg-slate-50 cursor-pointer" title="Refresh status">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {wholesaler.status !== 'APPROVED' && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          {wholesaler.status === 'REJECTED' || wholesaler.status === 'SUSPENDED' ? (
            <ShieldAlert className="text-rose-600 shrink-0 mt-0.5" size={20} />
          ) : (
            <Clock className="text-amber-600 shrink-0 mt-0.5" size={20} />
          )}
          <div className="text-sm text-slate-800">
            <p className="font-semibold">
              {wholesaler.status === 'PENDING' && 'Your application is pending administrator review.'}
              {wholesaler.status === 'UNDER_REVIEW' && 'Your application is currently under review.'}
              {wholesaler.status === 'REJECTED' && 'Your application was rejected.'}
              {wholesaler.status === 'SUSPENDED' && 'Your wholesaler account is suspended.'}
            </p>
            {(wholesaler.rejectionReason || wholesaler.suspensionReason) && (
              <p className="mt-1 text-rose-700">
                Reason: {wholesaler.rejectionReason || wholesaler.suspensionReason}
              </p>
            )}
            <p className="mt-1 text-slate-600">
              Only APPROVED wholesalers can publish products and receive pharmacy orders.
            </p>
          </div>
        </div>
      )}

      {wholesaler.status === 'APPROVED' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-emerald-900">
          <CheckCircle2 size={20} className="text-emerald-600" />
          <span>Your wholesaler account is approved and active on the PharmaLink Marketplace.</span>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-[#D4E3EB] p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Business Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>Business Name</span>
            <input value={wholesaler.businessName} onChange={(e) => setWholesaler({ ...wholesaler, businessName: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>Contact Person</span>
            <input value={wholesaler.contactPerson} onChange={(e) => setWholesaler({ ...wholesaler, contactPerson: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>Business Email</span>
            <input value={wholesaler.businessEmail} onChange={(e) => setWholesaler({ ...wholesaler, businessEmail: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>Business Phone</span>
            <input value={wholesaler.businessPhone} onChange={(e) => setWholesaler({ ...wholesaler, businessPhone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>Region</span>
            <input value={wholesaler.region} onChange={(e) => setWholesaler({ ...wholesaler, region: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1">
            <span>City</span>
            <input value={wholesaler.city} onChange={(e) => setWholesaler({ ...wholesaler, city: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
          <label className="text-xs font-medium text-slate-600 space-y-1 md:col-span-2">
            <span>Physical Address</span>
            <input value={wholesaler.address} onChange={(e) => setWholesaler({ ...wholesaler, address: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm text-slate-900" />
          </label>
        </div>

        <div className="pt-3 flex justify-end gap-3">
          {wholesaler.status === 'REJECTED' && (
            <button
              onClick={() => handleSave(true)}
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold cursor-pointer"
            >
              Update & Resubmit for Approval
            </button>
          )}
          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-[#0C4A6E] hover:bg-[#075985] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}

