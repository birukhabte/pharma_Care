'use client';

import React, { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useTranslation } from '@/i18n';
import jsPDF from 'jspdf';
import { 
  FileText, 
  Plus, 
  Search, 
  Filter, 
  Calendar,
  User,
  Pill,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Eye,
  Download,
  Printer,
  Loader2
} from 'lucide-react';

interface Prescription {
  id: string;
  prescriptionNo: string;
  patientName: string;
  patientAge: number;
  patientGender: 'Male' | 'Female' | 'male' | 'female';
  doctorName: string;
  doctorLicense: string;
  date: string;
  medicines: {
    name: string;
    dosage: string;
    frequency: string;
    duration: string;
    quantity: number;
  }[];
  status: 'pending' | 'dispensed' | 'partial' | 'cancelled' | 'filled';
  notes?: string;
  dispensedBy?: string;
  dispensedAt?: string;
}

type PrescriptionStatus = 'pending' | 'dispensed' | 'partial' | 'cancelled' | 'filled';

const MOCK_PRESCRIPTIONS: Prescription[] = [
  {
    id: 'rx-001',
    prescriptionNo: 'RX-2026-0412',
    patientName: 'Alemayehu Bekele',
    patientAge: 45,
    patientGender: 'Male',
    doctorName: 'Dr. Hanna Tesfaye',
    doctorLicense: 'ETH-MD-12345',
    date: '2026-04-02',
    medicines: [
      {
        name: 'Amoxicillin 500mg',
        dosage: '500mg',
        frequency: '3 times daily',
        duration: '7 days',
        quantity: 21
      },
      {
        name: 'Paracetamol 650mg',
        dosage: '650mg',
        frequency: 'As needed',
        duration: '5 days',
        quantity: 10
      }
    ],
    status: 'dispensed',
    dispensedBy: 'Tigist Haile',
    dispensedAt: '2026-04-02 14:30'
  },
  {
    id: 'rx-002',
    prescriptionNo: 'RX-2026-0411',
    patientName: 'Mekdes Tadesse',
    patientAge: 32,
    patientGender: 'Female',
    doctorName: 'Dr. Dawit Girma',
    doctorLicense: 'ETH-MD-67890',
    date: '2026-04-01',
    medicines: [
      {
        name: 'Metformin 850mg',
        dosage: '850mg',
        frequency: '2 times daily',
        duration: '30 days',
        quantity: 60
      }
    ],
    status: 'pending',
    notes: 'Patient has diabetes, monitor blood sugar'
  },
  {
    id: 'rx-003',
    prescriptionNo: 'RX-2026-0410',
    patientName: 'Yohannes Kebede',
    patientAge: 58,
    patientGender: 'Male',
    doctorName: 'Dr. Selam Worku',
    doctorLicense: 'ETH-MD-11223',
    date: '2026-03-31',
    medicines: [
      {
        name: 'Atorvastatin 20mg',
        dosage: '20mg',
        frequency: 'Once daily at night',
        duration: '30 days',
        quantity: 30
      },
      {
        name: 'Amlodipine 5mg',
        dosage: '5mg',
        frequency: 'Once daily',
        duration: '30 days',
        quantity: 30
      }
    ],
    status: 'partial',
    dispensedBy: 'Tigist Haile',
    dispensedAt: '2026-03-31 16:45',
    notes: 'Only Atorvastatin dispensed, Amlodipine out of stock'
  }
];

export default function PrescriptionPage() {
  const { t, locale } = useTranslation();
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [dispensing, setDispensing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [savingRx, setSavingRx] = useState(false);
  const [availableMeds, setAvailableMeds] = useState<Array<{ _id: string; name: string; stockQty: number }>>([]);
  const [rxForm, setRxForm] = useState({
    patientName: '',
    patientAge: '',
    patientGender: 'male' as 'male' | 'female' | 'other',
    patientPhone: '',
    doctorName: '',
    doctorLicense: '',
    diagnosis: '',
    medicineId: '',
    dosage: '1 tablet',
    frequency: 'Twice daily',
    duration: '5 days',
    quantity: '10',
  });

  useEffect(() => {
    loadPrescriptions();
    api.getMedicines()
      .then((res) => setAvailableMeds(res?.medicines || (Array.isArray(res) ? res : [])))
      .catch(() => setAvailableMeds([]));
  }, []);

  const loadPrescriptions = async () => {
    try {
      setLoading(true);
      const response = await api.getPrescriptions();
      // The API returns { prescriptions: [...], totalPages, currentPage, total }
      const data = response.prescriptions || response;
      setPrescriptions(data.map((p: any) => ({
        id: p._id,
        prescriptionNo: p.prescriptionNumber,
        patientName: p.patientName,
        patientAge: p.patientAge,
        patientGender: p.patientGender === 'female' ? 'Female' : 'Male',
        doctorName: p.doctorName,
        doctorLicense: p.doctorLicense,
        date: new Date(p.issueDate).toISOString().split('T')[0],
        medicines: p.medicines.map((m: any) => ({
          name: m.medicineName,
          dosage: m.dosage,
          frequency: m.frequency,
          duration: m.duration,
          quantity: m.quantity,
        })),
        status: p.status === 'filled' ? 'dispensed' : p.status === 'partially_filled' ? 'partial' : p.status,
        notes: p.diagnosis,
        dispensedBy: p.filledBy?.fullName,
        dispensedAt: p.filledDate ? new Date(p.filledDate).toLocaleString() : undefined,
      })));
    } catch (error: any) {
      toast.error(t('prescriptions.offlineWarning', { error: error.message || t('prescriptions.loadFailed') }));
      setPrescriptions(MOCK_PRESCRIPTIONS);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    const med = availableMeds.find((m) => m._id === rxForm.medicineId);
    if (!med) {
      toast.error('Please select a medicine');
      return;
    }
    setSavingRx(true);
    try {
      await api.createPrescription({
        patientName: rxForm.patientName.trim(),
        patientAge: rxForm.patientAge ? Number(rxForm.patientAge) : undefined,
        patientGender: rxForm.patientGender,
        patientPhone: rxForm.patientPhone.trim() || undefined,
        doctorName: rxForm.doctorName.trim(),
        doctorLicense: rxForm.doctorLicense.trim() || undefined,
        diagnosis: rxForm.diagnosis.trim() || undefined,
        medicines: [
          {
            medicineId: med._id,
            medicineName: med.name,
            dosage: rxForm.dosage.trim(),
            frequency: rxForm.frequency.trim(),
            duration: rxForm.duration.trim(),
            quantity: Number(rxForm.quantity) || 1,
          },
        ],
      });
      toast.success('Prescription created');
      setShowCreateModal(false);
      setRxForm({
        patientName: '',
        patientAge: '',
        patientGender: 'male',
        patientPhone: '',
        doctorName: '',
        doctorLicense: '',
        diagnosis: '',
        medicineId: '',
        dosage: '1 tablet',
        frequency: 'Twice daily',
        duration: '5 days',
        quantity: '10',
      });
      await loadPrescriptions();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create prescription');
    } finally {
      setSavingRx(false);
    }
  };

  const handleFillPrescription = async (targetStatus: 'filled' | 'partially_filled') => {
    if (!selectedPrescription) return;
    setDispensing(true);
    try {
      await api.fillPrescription(selectedPrescription.id, { status: targetStatus });
      toast.success(targetStatus === 'filled' ? 'Prescription dispensed & stock updated' : 'Marked as partially dispensed');
      setSelectedPrescription(null);
      await loadPrescriptions();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update prescription');
    } finally {
      setDispensing(false);
    }
  };

  const handleDownloadPrescription = (rx: Prescription) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`Prescription ${rx.prescriptionNo}`, 14, 18);
    doc.setFontSize(10);
    doc.text(`Patient: ${rx.patientName} (${rx.patientGender || '-'}, Age: ${rx.patientAge ?? '-'})`, 14, 28);
    doc.text(`Doctor: ${rx.doctorName} (${rx.doctorLicense || 'N/A'})`, 14, 35);
    doc.text(`Date: ${rx.date} | Status: ${rx.status}`, 14, 42);
    let y = 54;
    doc.setFontSize(11);
    doc.text('Prescribed Medicines:', 14, y);
    y += 8;
    doc.setFontSize(10);
    rx.medicines.forEach((m, i) => {
      doc.text(`${i + 1}. ${m.name} - ${m.dosage} | ${m.frequency} | ${m.duration} (Qty: ${m.quantity})`, 14, y);
      y += 7;
    });
    if (rx.notes) {
      y += 4;
      doc.text(`Notes: ${rx.notes}`, 14, y);
    }
    doc.save(`${rx.prescriptionNo}.pdf`);
  };

  const filteredPrescriptions = prescriptions.filter(rx => {
    const matchesSearch = 
      rx.prescriptionNo.toLowerCase().includes(search.toLowerCase()) ||
      rx.patientName.toLowerCase().includes(search.toLowerCase()) ||
      rx.doctorName.toLowerCase().includes(search.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || rx.status === statusFilter.toLowerCase();
    
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: PrescriptionStatus) => {
    const badges: Record<PrescriptionStatus, string> = {
      pending: 'bg-amber-100 text-amber-700 border-amber-200',
      dispensed: 'bg-emerald-100 text-emerald-700 border-emerald-200',
      partial: 'bg-blue-100 text-blue-700 border-blue-200',
      cancelled: 'bg-red-100 text-red-700 border-red-200',
      filled: 'bg-green-100 text-green-700 border-green-200'
    };
    
    const icons: Record<PrescriptionStatus, React.ReactNode> = {
      pending: <Clock size={12} />,
      dispensed: <CheckCircle size={12} />,
      partial: <AlertCircle size={12} />,
      cancelled: <XCircle size={12} />,
      filled: <CheckCircle size={12} />
    };
    
    const labels: Record<PrescriptionStatus, string> = {
      pending: 'Pending',
      dispensed: 'Dispensed',
      partial: 'Partial',
      cancelled: 'Cancelled',
      filled: 'Filled'
    };

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border ${badges[status] || 'bg-gray-100 text-gray-700 border-gray-200'}`}>
        {icons[status] || <Clock size={12} />}
        {t(`prescriptions.statuses.${status}`)}
      </span>
    );
  };

  return (
    <AppLayout>
      <div className="p-1 sm:p-4 lg:p-6 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('prescriptions.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              {t('prescriptions.summary', {
                total: prescriptions.length,
                pending: prescriptions.filter(p => p.status === 'pending').length,
              })}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={16} />
            {t('prescriptions.newPrescription')}
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-card p-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full sm:min-w-[240px] sm:max-w-md">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={t('prescriptions.searchPlaceholder')}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input pl-9 py-2 text-sm w-full"
              />
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-2 flex-wrap">
              {['All', 'Pending', 'Dispensed', 'Partial', 'Cancelled', 'Filled'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    statusFilter === status
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t(`prescriptions.statuses.${status.toLowerCase()}`)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Prescriptions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredPrescriptions.map((rx) => (
            <div
              key={rx.id}
              className="bg-white rounded-xl border border-slate-200 shadow-card hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => setSelectedPrescription(rx)}
            >
              <div className="p-5">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <FileText size={16} className="text-teal-600" />
                      <span className="font-mono text-sm font-semibold text-slate-800">
                        {rx.prescriptionNo}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {new Date(rx.date).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', { 
                        year: 'numeric', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </p>
                  </div>
                  {getStatusBadge(rx.status)}
                </div>

                {/* Patient Info */}
                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2">
                    <User size={14} className="text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">{rx.patientName}</span>
                    <span className="text-xs text-slate-400">
                      {t('prescriptions.ageYearsShort', { age: rx.patientAge })}, {rx.patientGender.toLowerCase() === 'female' ? t('prescriptions.modal.genderFemale') : t('prescriptions.modal.genderMale')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText size={14} className="text-slate-400" />
                    <span className="text-xs text-slate-600">{rx.doctorName}</span>
                    <span className="text-xs text-slate-400">({rx.doctorLicense})</span>
                  </div>
                </div>

                {/* Medicines */}
                <div className="bg-slate-50 rounded-lg p-3 mb-3">
                  <div className="flex items-center gap-2 mb-2">
                    <Pill size={14} className="text-teal-600" />
                    <span className="text-xs font-semibold text-slate-700">
                      {rx.medicines.length > 1
                        ? t('prescriptions.medicineCountPlural', { count: rx.medicines.length })
                        : t('prescriptions.medicineCount', { count: rx.medicines.length })}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {rx.medicines.slice(0, 2).map((med, idx) => (
                      <div key={idx} className="text-xs text-slate-600">
                        • {med.name} - {med.frequency} × {med.duration}
                      </div>
                    ))}
                    {rx.medicines.length > 2 && (
                      <div className="text-xs text-teal-600 font-medium">
                        {t('prescriptions.moreMedicines', { count: rx.medicines.length - 2 })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer */}
                {rx.status === 'dispensed' && rx.dispensedBy && (
                  <div className="text-xs text-slate-500 border-t border-slate-100 pt-3">
                    {t('prescriptions.dispensedBy', { name: rx.dispensedBy, date: rx.dispensedAt || '' })}
                  </div>
                )}
                {rx.notes && (
                  <div className="text-xs text-amber-600 bg-amber-50 rounded p-2 border border-amber-200">
                    <AlertCircle size={12} className="inline mr-1" />
                    {rx.notes}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredPrescriptions.length === 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-card p-12 text-center">
            <FileText size={48} className="mx-auto text-slate-300 mb-4" />
            <h3 className="text-lg font-semibold text-slate-700 mb-2">{t('prescriptions.emptyTitle')}</h3>
            <p className="text-sm text-slate-500">
              {t('prescriptions.emptySubtitle')}
            </p>
          </div>
        )}

        {/* Prescription Detail Modal */}
        {selectedPrescription && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setSelectedPrescription(null)}
            />
            <div className="relative bg-white rounded-2xl shadow-modal w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">{t('prescriptions.modal.title')}</h2>
                  <p className="text-sm text-slate-500">{selectedPrescription.prescriptionNo}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                    title={t('prescriptions.modal.print')}
                  >
                    <Printer size={18} className="text-slate-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadPrescription(selectedPrescription)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                    title={t('prescriptions.modal.download')}
                  >
                    <Download size={18} className="text-slate-600" />
                  </button>
                  <button
                    onClick={() => setSelectedPrescription(null)}
                    className="p-2 rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <XCircle size={18} className="text-slate-600" />
                  </button>
                </div>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-6">
                {/* Status */}
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-600">{t('prescriptions.modal.status')}</span>
                  {getStatusBadge(selectedPrescription.status)}
                </div>

                {/* Patient Information */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('prescriptions.modal.patientInfo')}</h3>
                  <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.name')}</span>
                      <span className="text-sm font-medium text-slate-800">{selectedPrescription.patientName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.age')}</span>
                      <span className="text-sm font-medium text-slate-800">{t('prescriptions.modal.ageYears', { age: selectedPrescription.patientAge })}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.gender')}</span>
                      <span className="text-sm font-medium text-slate-800">
                        {selectedPrescription.patientGender.toLowerCase() === 'female' ? t('prescriptions.modal.genderFemale') : t('prescriptions.modal.genderMale')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Doctor Information */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('prescriptions.modal.prescribingDoctor')}</h3>
                  <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.name')}</span>
                      <span className="text-sm font-medium text-slate-800">{selectedPrescription.doctorName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.licenseNo')}</span>
                      <span className="text-sm font-mono text-slate-800">{selectedPrescription.doctorLicense}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-slate-600">{t('prescriptions.modal.date')}</span>
                      <span className="text-sm font-medium text-slate-800">
                        {new Date(selectedPrescription.date).toLocaleDateString(locale === 'am' ? 'am-ET' : 'en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Medicines */}
                <div>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('prescriptions.modal.prescribedMedicines')}</h3>
                  <div className="space-y-3">
                    {selectedPrescription.medicines.map((med, idx) => (
                      <div key={idx} className="border border-slate-200 rounded-lg p-4">
                        <div className="flex items-start justify-between mb-2">
                          <h4 className="font-semibold text-slate-800">{med.name}</h4>
                          <span className="text-sm font-mono text-teal-600">{t('prescriptions.modal.qty', { qty: med.quantity })}</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-slate-500">{t('prescriptions.modal.dosage')}</span>
                            <span className="ml-2 text-slate-700">{med.dosage}</span>
                          </div>
                          <div>
                            <span className="text-slate-500">{t('prescriptions.modal.frequency')}</span>
                            <span className="ml-2 text-slate-700">{med.frequency}</span>
                          </div>
                          <div className="sm:col-span-2">
                            <span className="text-slate-500">{t('prescriptions.modal.duration')}</span>
                            <span className="ml-2 text-slate-700">{med.duration}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Notes */}
                {selectedPrescription.notes && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('prescriptions.modal.notes')}</h3>
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <p className="text-sm text-amber-800">{selectedPrescription.notes}</p>
                    </div>
                  </div>
                )}

                {/* Dispensing Info */}
                {selectedPrescription.status === 'dispensed' && selectedPrescription.dispensedBy && (
                  <div>
                    <h3 className="text-sm font-semibold text-slate-700 mb-3">{t('prescriptions.modal.dispensingInfo')}</h3>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-emerald-700">{t('prescriptions.modal.dispensedByLabel')}</span>
                        <span className="text-sm font-medium text-emerald-800">{selectedPrescription.dispensedBy}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-emerald-700">{t('prescriptions.modal.dateTime')}</span>
                        <span className="text-sm font-medium text-emerald-800">{selectedPrescription.dispensedAt}</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                {(selectedPrescription.status === 'pending' || selectedPrescription.status === 'partial') && (
                  <div className="flex gap-3 pt-4 border-t border-slate-200">
                    <button
                      type="button"
                      disabled={dispensing}
                      onClick={() => handleFillPrescription('filled')}
                      className="btn-primary flex-1 disabled:opacity-50"
                    >
                      {dispensing ? 'Processing...' : t('prescriptions.modal.dispenseButton')}
                    </button>
                    {selectedPrescription.status === 'pending' && (
                      <button
                        type="button"
                        disabled={dispensing}
                        onClick={() => handleFillPrescription('partially_filled')}
                        className="btn-secondary disabled:opacity-50"
                      >
                        {t('prescriptions.modal.markPartialButton')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* New Prescription Modal */}
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800">{t('prescriptions.newPrescription')}</h2>
                <button type="button" onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <XCircle size={18} className="text-slate-500" />
                </button>
              </div>
              <form onSubmit={handleCreatePrescription} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Patient Name *</label>
                    <input type="text" required value={rxForm.patientName} onChange={(e) => setRxForm({ ...rxForm, patientName: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Age</label>
                    <input type="number" min="0" value={rxForm.patientAge} onChange={(e) => setRxForm({ ...rxForm, patientAge: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                    <select value={rxForm.patientGender} onChange={(e) => setRxForm({ ...rxForm, patientGender: e.target.value as any })} className="form-input w-full text-sm">
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor Name *</label>
                    <input type="text" required value={rxForm.doctorName} onChange={(e) => setRxForm({ ...rxForm, doctorName: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Doctor License</label>
                    <input type="text" value={rxForm.doctorLicense} onChange={(e) => setRxForm({ ...rxForm, doctorLicense: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Medicine *</label>
                    <select required value={rxForm.medicineId} onChange={(e) => setRxForm({ ...rxForm, medicineId: e.target.value })} className="form-input w-full text-sm">
                      <option value="">Select medicine</option>
                      {availableMeds.map((m) => (
                        <option key={m._id} value={m._id}>{m.name} (Stock: {m.stockQty})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Dosage</label>
                    <input type="text" required value={rxForm.dosage} onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Frequency</label>
                    <input type="text" required value={rxForm.frequency} onChange={(e) => setRxForm({ ...rxForm, frequency: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Duration</label>
                    <input type="text" required value={rxForm.duration} onChange={(e) => setRxForm({ ...rxForm, duration: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity *</label>
                    <input type="number" required min="1" value={rxForm.quantity} onChange={(e) => setRxForm({ ...rxForm, quantity: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Diagnosis / Notes</label>
                    <input type="text" value={rxForm.diagnosis} onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })} className="form-input w-full text-sm" />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                  <button type="button" onClick={() => setShowCreateModal(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" disabled={savingRx} className="btn-primary disabled:opacity-50">
                    {savingRx ? 'Saving...' : 'Create Prescription'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
// Commit on 2024-06-12 at 15:55
// Commit on 2024-06-27 at 10:8
// Commit on 2024-06-30 at 13:2
// Commit on 2024-06-6 at 15:34
// Commit on 2024-06-12 at 12:45
// Commit on 2024-06-12 at 10:40
