'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Building2, FileText, ArrowLeft, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerRegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    businessName: '',
    registrationNumber: '',
    wholesaleLicenseNumber: '',
    tinNumber: '',
    businessEmail: '',
    businessPhone: '',
    address: '',
    region: '',
    city: '',
    contactPerson: '',
    ownerFullName: '',
    ownerEmail: '',
    password: '',
    licenseDocName: 'Wholesale_License.pdf',
    licenseDocUrl: '',
    logo: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        businessName: form.businessName,
        registrationNumber: form.registrationNumber,
        wholesaleLicenseNumber: form.wholesaleLicenseNumber,
        tinNumber: form.tinNumber,
        businessEmail: form.businessEmail,
        businessPhone: form.businessPhone,
        address: form.address,
        region: form.region,
        city: form.city,
        contactPerson: form.contactPerson,
        ownerFullName: form.ownerFullName,
        ownerEmail: form.ownerEmail,
        password: form.password,
        logo: form.logo,
        licenseDocument: form.licenseDocUrl
          ? { name: form.licenseDocName || 'License', url: form.licenseDocUrl }
          : null,
      };
      const data = await api.post('/wholesalers/register', payload);
      if (data.token) {
        localStorage.setItem('auth_token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        document.cookie = `auth_token=${data.token}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
      }
      toast.success('Wholesaler application submitted! Awaiting platform admin approval.');
      router.push('/wholesaler/profile');
    } catch (err: any) {
      toast.error(err?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E2EFF5] py-10 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/login" className="inline-flex items-center gap-2 text-sm font-medium text-[#0C4A6E] hover:underline">
            <ArrowLeft size={16} /> Back to Sign In
          </Link>
          <span className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full bg-white border border-[#D4E3EB] text-[#0C4A6E]">
            PharmaLink B2B Wholesaler Onboarding
          </span>
        </div>

        <div className="bg-white rounded-2xl border border-[#D4E3EB] shadow-sm p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-[#E2EFF5]">
            <div className="w-11 h-11 rounded-xl bg-[#0C4A6E] text-white flex items-center justify-center">
              <Building2 size={22} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Register Pharmaceutical Wholesaler</h1>
              <p className="text-sm text-slate-500">
                Submit your company & license details. Your account will be reviewed by a platform administrator before publishing products.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <h2 className="text-sm font-semibold text-[#0C4A6E] uppercase tracking-wide mb-3">Business & Regulatory Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="businessName" required value={form.businessName} onChange={handleChange} placeholder="Business / Company Name *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="registrationNumber" required value={form.registrationNumber} onChange={handleChange} placeholder="Business Registration Number *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="wholesaleLicenseNumber" required value={form.wholesaleLicenseNumber} onChange={handleChange} placeholder="Pharmaceutical Wholesale License No. *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="tinNumber" required value={form.tinNumber} onChange={handleChange} placeholder="Tax Identification Number (TIN) *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="businessEmail" type="email" required value={form.businessEmail} onChange={handleChange} placeholder="Business Email *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="businessPhone" required value={form.businessPhone} onChange={handleChange} placeholder="Business Phone *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="region" required value={form.region} onChange={handleChange} placeholder="Region (e.g., Addis Ababa) *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="city" required value={form.city} onChange={handleChange} placeholder="City *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="address" required value={form.address} onChange={handleChange} placeholder="Physical Business Address *" className="md:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="contactPerson" required value={form.contactPerson} onChange={handleChange} placeholder="Primary Contact Person *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="logo" value={form.logo} onChange={handleChange} placeholder="Business Logo URL (optional)" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-[#0C4A6E] uppercase tracking-wide mb-3 flex items-center gap-2">
                <FileText size={16} /> License & Supporting Documents
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input name="licenseDocName" value={form.licenseDocName} onChange={handleChange} placeholder="License Document Title" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="licenseDocUrl" value={form.licenseDocUrl} onChange={handleChange} placeholder="License Document URL / Reference" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-[#0C4A6E] uppercase tracking-wide mb-3">Owner Account Credentials</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input name="ownerFullName" required value={form.ownerFullName} onChange={handleChange} placeholder="Owner Full Name *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="ownerEmail" type="email" required value={form.ownerEmail} onChange={handleChange} placeholder="Owner Login Email *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
                <input name="password" type="password" required minLength={8} value={form.password} onChange={handleChange} placeholder="Password (min 8 chars) *" className="px-3.5 py-2.5 rounded-xl border border-[#D4E3EB] text-sm" />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={loading}
                className="px-6 py-2.5 rounded-xl bg-[#0C4A6E] hover:bg-[#075985] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                {loading ? 'Submitting Application...' : 'Submit Wholesaler Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

