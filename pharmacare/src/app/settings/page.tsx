'use client';

import { useState, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import { useTranslation } from '@/i18n';
import LanguageSwitcher from '@/components/LanguageSwitcher';
import { api } from '@/lib/api';
import {
  Settings,
  Building2,
  Bell,
  Shield,
  Database,
  Printer,
  Mail,
  DollarSign,
  Percent,
  Plus,
  Clock,
  Users,
  FileText,
  Save,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Upload,
  Download,
  Trash2,
  RefreshCw,
} from 'lucide-react';

// Types
interface PharmacySettings {
  name: string;
  licenseNumber: string;
  address: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  email: string;
  website: string;
  taxId: string;
  logo?: string;
}

interface NotificationSettings {
  emailNotifications: boolean;
  smsNotifications: boolean;
  lowStockAlerts: boolean;
  expiryAlerts: boolean;
  expiryDaysThreshold: number;
  lowStockThreshold: number;
  dailyReports: boolean;
  weeklyReports: boolean;
  monthlyReports: boolean;
}

interface SecuritySettings {
  twoFactorAuth: boolean;
  sessionTimeout: number;
  passwordExpiry: number;
  loginAttempts: number;
  ipWhitelist: string[];
  auditLog: boolean;
}

interface BusinessSettings {
  currency: string;
  taxRate: number;
  invoicePrefix: string;
  invoiceStartNumber: number;
  fiscalYearStart: string;
  businessHours: {
    monday: { open: string; close: string; closed: boolean };
    tuesday: { open: string; close: string; closed: boolean };
    wednesday: { open: string; close: string; closed: boolean };
    thursday: { open: string; close: string; closed: boolean };
    friday: { open: string; close: string; closed: boolean };
    saturday: { open: string; close: string; closed: boolean };
    sunday: { open: string; close: string; closed: boolean };
  };
}

interface PrintSettings {
  receiptTemplate: 'standard' | 'compact' | 'detailed';
  autoprint: boolean;
  printerName: string;
  paperSize: 'A4' | 'Letter' | 'Thermal';
  includeBarcode: boolean;
  includeLogo: boolean;
}

type SettingsTab = 'pharmacy' | 'tax' | 'notifications' | 'security' | 'business' | 'print' | 'backup';

export default function SettingsPage() {
  const { t, locale } = useTranslation();
  const [activeTab, setActiveTab] = useState<SettingsTab>('pharmacy');
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [currentDate, setCurrentDate] = useState('');
  const [currentDateTime, setCurrentDateTime] = useState('');

  useEffect(() => {
    setMounted(true);
    const now = new Date();
    const loc = locale === 'am' ? 'am-ET' : 'en-US';
    setCurrentDate(now.toLocaleDateString(loc));
    setCurrentDateTime(`${now.toLocaleDateString(loc)} ${now.toLocaleTimeString(loc)}`);
  }, [locale]);

  // Pharmacy Settings
  const [pharmacySettings, setPharmacySettings] = useState<PharmacySettings>({
    name: 'PharmaCare Medical Store',
    licenseNumber: 'PH-2024-12345',
    address: '123 Healthcare Avenue',
    city: 'Mumbai',
    state: 'Maharashtra',
    zipCode: '400001',
    phone: '+91 22 1234 5678',
    email: 'contact@pharmacare.com',
    website: 'www.pharmacare.com',
    taxId: 'GSTIN123456789',
  });

  // Notification Settings
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    emailNotifications: true,
    smsNotifications: false,
    lowStockAlerts: true,
    expiryAlerts: true,
    expiryDaysThreshold: 30,
    lowStockThreshold: 10,
    dailyReports: true,
    weeklyReports: true,
    monthlyReports: false,
  });

  // Security Settings
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>({
    twoFactorAuth: false,
    sessionTimeout: 30,
    passwordExpiry: 90,
    loginAttempts: 5,
    ipWhitelist: [],
    auditLog: true,
  });

  // Business Settings
  const [businessSettings, setBusinessSettings] = useState<BusinessSettings>({
    currency: 'INR',
    taxRate: 18,
    invoicePrefix: 'INV',
    invoiceStartNumber: 1001,
    fiscalYearStart: '04-01',
    businessHours: {
      monday: { open: '09:00', close: '21:00', closed: false },
      tuesday: { open: '09:00', close: '21:00', closed: false },
      wednesday: { open: '09:00', close: '21:00', closed: false },
      thursday: { open: '09:00', close: '21:00', closed: false },
      friday: { open: '09:00', close: '21:00', closed: false },
      saturday: { open: '09:00', close: '18:00', closed: false },
      sunday: { open: '10:00', close: '18:00', closed: false },
    },
  });

  // Print Settings
  const [printSettings, setPrintSettings] = useState<PrintSettings>({
    receiptTemplate: 'standard',
    autoprint: false,
    printerName: 'Default Printer',
    paperSize: 'A4',
    includeBarcode: true,
    includeLogo: true,
  });

  // Tax Configuration
  const [taxSettings, setTaxSettings] = useState<{
    taxEnabled: boolean;
    taxName: string;
    taxRate: number;
    taxIncluded: boolean;
    taxId: string;
    taxes: Array<{
      _id?: string;
      name: string;
      rate: number;
      appliesTo: 'all' | 'medicine' | 'non-medicine';
      includedInPrice: boolean;
      isActive: boolean;
    }>;
  }>({
    taxEnabled: true,
    taxName: 'VAT',
    taxRate: 15,
    taxIncluded: false,
    taxId: '',
    taxes: [
      { name: 'VAT', rate: 15, appliesTo: 'all', includedInPrice: false, isActive: true },
    ],
  });
  const [newTax, setNewTax] = useState<{
    name: string;
    rate: string;
    appliesTo: 'all' | 'medicine' | 'non-medicine';
    includedInPrice: boolean;
  }>({
    name: '',
    rate: '',
    appliesTo: 'all',
    includedInPrice: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getSettings()
      .then((s) => {
        if (!s) return;
        const loadedTaxes = Array.isArray(s.taxes) && s.taxes.length > 0
          ? s.taxes
          : [
              {
                name: s.taxName || 'VAT',
                rate: Number(s.taxRate ?? 15),
                appliesTo: 'all' as const,
                includedInPrice: Boolean(s.taxIncluded),
                isActive: true,
              },
            ];
        setTaxSettings({
          taxEnabled: s.taxEnabled !== false,
          taxName: s.taxName || 'VAT',
          taxRate: Number(s.taxRate ?? 15),
          taxIncluded: Boolean(s.taxIncluded),
          taxId: s.taxId || '',
          taxes: loadedTaxes,
        });
        setBusinessSettings((prev) => ({
          ...prev,
          currency: s.currency || prev.currency,
          taxRate: Number(s.taxRate ?? prev.taxRate),
          invoicePrefix: s.receiptPrefix || prev.invoicePrefix,
          fiscalYearStart: s.fiscalYearStart || prev.fiscalYearStart,
        }));
        setPharmacySettings((prev) => ({
          ...prev,
          name: s.pharmacyName || prev.name,
          licenseNumber: s.pharmacyLicense || prev.licenseNumber,
          taxId: s.taxId || prev.taxId,
          address: s.address || prev.address,
          phone: s.phone || prev.phone,
          email: s.email || prev.email,
          website: s.website || prev.website,
        }));
        setNotificationSettings((prev) => ({
          ...prev,
          lowStockAlerts: s.lowStockAlerts !== undefined ? Boolean(s.lowStockAlerts) : prev.lowStockAlerts,
          lowStockThreshold: Number(s.lowStockThreshold ?? prev.lowStockThreshold),
          expiryAlerts: s.expiryAlerts !== undefined ? Boolean(s.expiryAlerts) : prev.expiryAlerts,
          expiryDaysThreshold: Number(s.expiryAlertDays ?? prev.expiryDaysThreshold),
          emailNotifications: s.emailNotifications !== undefined ? Boolean(s.emailNotifications) : prev.emailNotifications,
          smsNotifications: s.smsNotifications !== undefined ? Boolean(s.smsNotifications) : prev.smsNotifications,
        }));
        setSecuritySettings((prev) => ({
          ...prev,
          sessionTimeout: Number(s.sessionTimeout ?? prev.sessionTimeout),
        }));
      })
      .catch(() => {});
  }, []);

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const primaryTax = taxSettings.taxes.find((t) => t.isActive) || taxSettings.taxes[0];
      const saved = await api.updateSettings({
        pharmacyName: pharmacySettings.name,
        pharmacyLicense: pharmacySettings.licenseNumber,
        taxId: taxSettings.taxId || pharmacySettings.taxId,
        address: pharmacySettings.address,
        phone: pharmacySettings.phone,
        email: pharmacySettings.email,
        website: pharmacySettings.website,
        currency: businessSettings.currency,
        fiscalYearStart: businessSettings.fiscalYearStart,
        receiptPrefix: businessSettings.invoicePrefix,
        lowStockAlerts: notificationSettings.lowStockAlerts,
        lowStockThreshold: Number(notificationSettings.lowStockThreshold) || 10,
        expiryAlerts: notificationSettings.expiryAlerts,
        expiryAlertDays: Number(notificationSettings.expiryDaysThreshold) || 30,
        emailNotifications: notificationSettings.emailNotifications,
        smsNotifications: notificationSettings.smsNotifications,
        sessionTimeout: Number(securitySettings.sessionTimeout) || 30,
        taxEnabled: taxSettings.taxEnabled,
        taxName: primaryTax?.name || taxSettings.taxName.trim() || 'VAT',
        taxRate: Number(primaryTax?.rate ?? taxSettings.taxRate) || 0,
        taxIncluded: Boolean(primaryTax?.includedInPrice ?? taxSettings.taxIncluded),
        taxes: taxSettings.taxes,
      });
      if (Array.isArray(saved?.taxes)) {
        setTaxSettings((prev) => ({ ...prev, taxes: saved.taxes }));
      }
      showNotification('success', t('settings.messages.saved'));
      setHasChanges(false);
    } catch (error: any) {
      showNotification('error', error?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    showNotification('success', t('settings.messages.resetDefaults'));
    setHasChanges(false);
  };

  const handleBackup = () => {
    const data = {
      pharmacySettings,
      notificationSettings,
      securitySettings,
      businessSettings,
      printSettings,
      timestamp: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmacare-settings-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotification('success', t('settings.messages.backupDownloaded'));
  };

  const tabs = [
    { id: 'pharmacy' as SettingsTab, label: t('settings.tabs.pharmacy'), icon: <Building2 size={16} /> },
    { id: 'tax' as SettingsTab, label: 'Tax Configuration', icon: <Percent size={16} /> },
    { id: 'notifications' as SettingsTab, label: t('settings.tabs.notifications'), icon: <Bell size={16} /> },
    { id: 'security' as SettingsTab, label: t('settings.tabs.security'), icon: <Shield size={16} /> },
    { id: 'business' as SettingsTab, label: t('settings.tabs.business'), icon: <DollarSign size={16} /> },
    { id: 'print' as SettingsTab, label: t('settings.tabs.print'), icon: <Printer size={16} /> },
    { id: 'backup' as SettingsTab, label: t('settings.tabs.backup'), icon: <Database size={16} /> },
  ];

  return (
    <AppLayout>
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('settings.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('settings.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2">
            {hasChanges && (
              <button
                onClick={handleReset}
                className="flex items-center gap-2 px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors"
              >
                <RefreshCw size={16} />
                {t('settings.reset')}
              </button>
            )}
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              className="flex items-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              <Save size={16} />
              {saving ? 'Saving...' : t('settings.saveChanges')}
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 bg-white border border-slate-200 rounded-xl p-4 sm:p-6 overflow-y-auto">
          {/* Pharmacy Info Tab */}
          {activeTab === 'pharmacy' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.pharmacy.title')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.name')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.name}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, name: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.licenseNumber')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.licenseNumber}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, licenseNumber: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.address')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.address}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, address: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.city')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.city}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, city: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.state')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.state}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, state: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.zipCode')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.zipCode}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, zipCode: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.phone')}</label>
                    <input
                      type="tel"
                      value={pharmacySettings.phone}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, phone: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.email')}</label>
                    <input
                      type="email"
                      value={pharmacySettings.email}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, email: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.website')}</label>
                    <input
                      type="url"
                      value={pharmacySettings.website}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, website: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.pharmacy.taxId')}</label>
                    <input
                      type="text"
                      value={pharmacySettings.taxId}
                      onChange={(e) => {
                        setPharmacySettings({ ...pharmacySettings, taxId: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-800">{t('settings.pharmacy.languageTitle')}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{t('settings.pharmacy.languageDesc')}</p>
                  </div>
                  <LanguageSwitcher variant="light" />
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('settings.pharmacy.logo')}</h3>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 bg-slate-100 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-300">
                    <Building2 size={32} className="text-slate-400" />
                  </div>
                  <div className="flex flex-col gap-2">
                    <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors">
                      <Upload size={14} />
                      {t('settings.pharmacy.uploadLogo')}
                    </button>
                    <p className="text-xs text-slate-400">{t('settings.pharmacy.logoHint')}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tax Configuration Tab */}
          {activeTab === 'tax' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Tax Configuration</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Add and manage multiple tax types (VAT, TOT, Excise, Exempt) applied in Sales / POS
                </p>
              </div>

              {/* Enable Tax Toggle & TIN */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Enable Tax Calculation</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Apply active tax rules automatically on Sales / POS
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taxSettings.taxEnabled}
                      onChange={(e) => {
                        setTaxSettings({ ...taxSettings, taxEnabled: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#1B4353]"></div>
                  </label>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/60">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Tax Registration / TIN
                  </label>
                  <input
                    type="text"
                    value={taxSettings.taxId}
                    onChange={(e) => {
                      setTaxSettings({ ...taxSettings, taxId: e.target.value });
                      setPharmacySettings((prev) => ({ ...prev, taxId: e.target.value }));
                      setHasChanges(true);
                    }}
                    placeholder="e.g. TIN-0012345678"
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4353]/20 focus:border-[#1B4353]"
                  />
                </div>
              </div>

              {/* Add New Tax Type */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Add Tax Type
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Tax Name *</label>
                    <input
                      type="text"
                      value={newTax.name}
                      onChange={(e) => setNewTax({ ...newTax, name: e.target.value })}
                      placeholder="e.g. VAT, TOT, Excise"
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Rate (%) *</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={newTax.rate}
                      onChange={(e) => setNewTax({ ...newTax, rate: e.target.value })}
                      placeholder="15"
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Applies To</label>
                    <select
                      value={newTax.appliesTo}
                      onChange={(e) => setNewTax({ ...newTax, appliesTo: e.target.value as any })}
                      className="w-full h-10 px-3 text-sm bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="all">All Items</option>
                      <option value="medicine">Medicines Only</option>
                      <option value="non-medicine">Other Products</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <select
                      value={newTax.includedInPrice ? 'inclusive' : 'exclusive'}
                      onChange={(e) => setNewTax({ ...newTax, includedInPrice: e.target.value === 'inclusive' })}
                      className="flex-1 h-10 px-2.5 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      <option value="exclusive">Exclusive</option>
                      <option value="inclusive">Inclusive</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const rateNum = Number(newTax.rate);
                        if (!newTax.name.trim() || !Number.isFinite(rateNum) || rateNum < 0 || rateNum > 100) {
                          showNotification('error', 'Enter a valid tax name and rate (0-100%)');
                          return;
                        }
                        setTaxSettings((prev) => ({
                          ...prev,
                          taxes: [
                            ...prev.taxes,
                            {
                              name: newTax.name.trim(),
                              rate: rateNum,
                              appliesTo: newTax.appliesTo,
                              includedInPrice: newTax.includedInPrice,
                              isActive: true,
                            },
                          ],
                        }));
                        setNewTax({ name: '', rate: '', appliesTo: 'all', includedInPrice: false });
                        setHasChanges(true);
                      }}
                      className="h-10 px-3.5 bg-[#1B4353] hover:bg-[#153542] text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 flex-shrink-0"
                    >
                      <Plus size={14} />
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Configured Tax Types Table */}
              <div className="border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-left text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="py-3 px-4">Tax Name</th>
                      <th className="py-3 px-4">Rate (%)</th>
                      <th className="py-3 px-4">Applies To</th>
                      <th className="py-3 px-4">Mode</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {taxSettings.taxes.map((tax, idx) => (
                      <tr key={tax._id || `${tax.name}-${idx}`} className="hover:bg-slate-50">
                        <td className="py-2.5 px-4 font-semibold text-slate-800">{tax.name}</td>
                        <td className="py-2.5 px-4 font-mono text-slate-700">{tax.rate}%</td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 capitalize">
                          {tax.appliesTo === 'all' ? 'All Items' : tax.appliesTo === 'medicine' ? 'Medicines Only' : 'Other Products'}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600">
                          {tax.includedInPrice ? 'Inclusive' : 'Exclusive'}
                        </td>
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => {
                              setTaxSettings((prev) => ({
                                ...prev,
                                taxes: prev.taxes.map((item, i) =>
                                  i === idx ? { ...item, isActive: !item.isActive } : item
                                ),
                              }));
                              setHasChanges(true);
                            }}
                            className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              tax.isActive
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {tax.isActive ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setTaxSettings((prev) => ({
                                ...prev,
                                taxes: prev.taxes.filter((_, i) => i !== idx),
                              }));
                              setHasChanges(true);
                            }}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                            title="Remove tax type"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Live Tax Calculation Preview */}
              {(() => {
                const activeTaxes = taxSettings.taxEnabled
                  ? taxSettings.taxes.filter((t) => t.isActive && t.rate > 0)
                  : [];
                const exclusiveTotal = activeTaxes
                  .filter((t) => !t.includedInPrice)
                  .reduce((sum, t) => sum + (100 * t.rate) / 100, 0);

                return (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Live Calculation Preview (on {businessSettings.currency} 100.00)
                    </p>
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-mono">{businessSettings.currency} 100.00</span>
                    </div>
                    {activeTaxes.map((t, i) => {
                      const amt = t.includedInPrice
                        ? 100 - 100 / (1 + t.rate / 100)
                        : (100 * t.rate) / 100;
                      return (
                        <div key={`preview-${i}`} className="flex justify-between text-slate-600">
                          <span>
                            {t.name} ({t.rate}%{t.includedInPrice ? ' incl.' : ''})
                          </span>
                          <span className="font-mono">
                            {businessSettings.currency} {amt.toFixed(2)}
                          </span>
                        </div>
                      );
                    })}
                    <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200">
                      <span>Customer Total</span>
                      <span className="font-mono">
                        {businessSettings.currency} {(100 + exclusiveTotal).toFixed(2)}
                      </span>
                    </div>
                  </div>
                );
              })()}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1B4353] hover:bg-[#153542] text-white text-sm font-semibold rounded-xl transition-colors disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? 'Saving...' : 'Save Tax Configuration'}
                </button>
              </div>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.notifications.title')}</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.notifications.emailNotifications')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.notifications.emailDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.emailNotifications}
                        onChange={(e) => {
                          setNotificationSettings({ ...notificationSettings, emailNotifications: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.notifications.smsNotifications')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.notifications.smsDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.smsNotifications}
                        onChange={(e) => {
                          setNotificationSettings({ ...notificationSettings, smsNotifications: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.notifications.lowStockAlerts')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.notifications.lowStockDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.lowStockAlerts}
                        onChange={(e) => {
                          setNotificationSettings({ ...notificationSettings, lowStockAlerts: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.notifications.expiryAlerts')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.notifications.expiryDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notificationSettings.expiryAlerts}
                        onChange={(e) => {
                          setNotificationSettings({ ...notificationSettings, expiryAlerts: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.notifications.alertThresholds')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.notifications.expiryDaysThreshold')}</label>
                    <input
                      type="number"
                      value={notificationSettings.expiryDaysThreshold}
                      onChange={(e) => {
                        setNotificationSettings({ ...notificationSettings, expiryDaysThreshold: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.notifications.lowStockThreshold')}</label>
                    <input
                      type="number"
                      value={notificationSettings.lowStockThreshold}
                      onChange={(e) => {
                        setNotificationSettings({ ...notificationSettings, lowStockThreshold: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.notifications.reportSchedule')}</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationSettings.dailyReports}
                      onChange={(e) => {
                        setNotificationSettings({ ...notificationSettings, dailyReports: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <span className="text-sm text-slate-700">{t('settings.notifications.dailyReports')}</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationSettings.weeklyReports}
                      onChange={(e) => {
                        setNotificationSettings({ ...notificationSettings, weeklyReports: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <span className="text-sm text-slate-700">{t('settings.notifications.weeklyReports')}</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notificationSettings.monthlyReports}
                      onChange={(e) => {
                        setNotificationSettings({ ...notificationSettings, monthlyReports: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <span className="text-sm text-slate-700">{t('settings.notifications.monthlyReports')}</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Security Tab */}
          {activeTab === 'security' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.security.title')}</h2>
                <div className="space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.security.twoFactor')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.security.twoFactorDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={securitySettings.twoFactorAuth}
                        onChange={(e) => {
                          setSecuritySettings({ ...securitySettings, twoFactorAuth: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>

                  <div className="flex items-center justify-between py-3 border-b border-slate-100">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.security.auditLog')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{t('settings.security.auditLogDesc')}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={securitySettings.auditLog}
                        onChange={(e) => {
                          setSecuritySettings({ ...securitySettings, auditLog: e.target.checked });
                          setHasChanges(true);
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-teal-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.security.sessionPassword')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.security.sessionTimeout')}</label>
                    <input
                      type="number"
                      value={securitySettings.sessionTimeout}
                      onChange={(e) => {
                        setSecuritySettings({ ...securitySettings, sessionTimeout: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.security.passwordExpiry')}</label>
                    <input
                      type="number"
                      value={securitySettings.passwordExpiry}
                      onChange={(e) => {
                        setSecuritySettings({ ...securitySettings, passwordExpiry: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.security.loginAttempts')}</label>
                    <input
                      type="number"
                      value={securitySettings.loginAttempts}
                      onChange={(e) => {
                        setSecuritySettings({ ...securitySettings, loginAttempts: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Business Tab */}
          {activeTab === 'business' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.business.title')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.business.currency')}</label>
                    <select
                      value={businessSettings.currency}
                      onChange={(e) => {
                        setBusinessSettings({ ...businessSettings, currency: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="ETB">ETB (Birr)</option>
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.business.taxRate')}</label>
                    <input
                      type="number"
                      step="0.01"
                      value={businessSettings.taxRate}
                      onChange={(e) => {
                        setBusinessSettings({ ...businessSettings, taxRate: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.business.invoicePrefix')}</label>
                    <input
                      type="text"
                      value={businessSettings.invoicePrefix}
                      onChange={(e) => {
                        setBusinessSettings({ ...businessSettings, invoicePrefix: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.business.invoiceStartNumber')}</label>
                    <input
                      type="number"
                      value={businessSettings.invoiceStartNumber}
                      onChange={(e) => {
                        setBusinessSettings({ ...businessSettings, invoiceStartNumber: Number(e.target.value) });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.business.fiscalYearStart')}</label>
                    <input
                      type="text"
                      value={businessSettings.fiscalYearStart}
                      onChange={(e) => {
                        setBusinessSettings({ ...businessSettings, fiscalYearStart: e.target.value });
                        setHasChanges(true);
                      }}
                      placeholder="04-01"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.business.businessHours')}</h3>
                <div className="space-y-3">
                  {Object.entries(businessSettings.businessHours).map(([day, hours]) => (
                    <div key={day} className="flex items-center gap-4 flex-wrap">
                      <div className="w-24">
                        <p className="text-sm font-medium text-slate-700 capitalize">{t(`settings.business.days.${day}`)}</p>
                      </div>
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={!hours.closed}
                          onChange={(e) => {
                            setBusinessSettings({
                              ...businessSettings,
                              businessHours: {
                                ...businessSettings.businessHours,
                                [day]: { ...hours, closed: !e.target.checked },
                              },
                            });
                            setHasChanges(true);
                          }}
                          className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                        />
                        <span className="text-xs text-slate-600">{t('settings.business.open')}</span>
                      </label>
                      {!hours.closed && (
                        <>
                          <input
                            type="time"
                            value={hours.open}
                            onChange={(e) => {
                              setBusinessSettings({
                                ...businessSettings,
                                businessHours: {
                                  ...businessSettings.businessHours,
                                  [day]: { ...hours, open: e.target.value },
                                },
                              });
                              setHasChanges(true);
                            }}
                            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                          <span className="text-slate-400">{t('settings.business.to')}</span>
                          <input
                            type="time"
                            value={hours.close}
                            onChange={(e) => {
                              setBusinessSettings({
                                ...businessSettings,
                                businessHours: {
                                  ...businessSettings.businessHours,
                                  [day]: { ...hours, close: e.target.value },
                                },
                              });
                              setHasChanges(true);
                            }}
                            className="px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                          />
                        </>
                      )}
                      {hours.closed && <span className="text-sm text-slate-400">{t('settings.business.closed')}</span>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Print Tab */}
          {activeTab === 'print' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.print.title')}</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.print.receiptTemplate')}</label>
                    <select
                      value={printSettings.receiptTemplate}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, receiptTemplate: e.target.value as any });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="standard">{t('settings.print.templates.standard')}</option>
                      <option value="compact">{t('settings.print.templates.compact')}</option>
                      <option value="detailed">{t('settings.print.templates.detailed')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.print.paperSize')}</label>
                    <select
                      value={printSettings.paperSize}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, paperSize: e.target.value as any });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    >
                      <option value="A4">{t('settings.print.paperSizes.A4')}</option>
                      <option value="Letter">{t('settings.print.paperSizes.Letter')}</option>
                      <option value="Thermal">{t('settings.print.paperSizes.Thermal')}</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.print.printerName')}</label>
                    <input
                      type="text"
                      value={printSettings.printerName}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, printerName: e.target.value });
                        setHasChanges(true);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.print.printOptions')}</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printSettings.autoprint}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, autoprint: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">{t('settings.print.autoPrint')}</p>
                      <p className="text-xs text-slate-500">{t('settings.print.autoPrintDesc')}</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printSettings.includeBarcode}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, includeBarcode: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">{t('settings.print.includeBarcode')}</p>
                      <p className="text-xs text-slate-500">{t('settings.print.includeBarcodeDesc')}</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={printSettings.includeLogo}
                      onChange={(e) => {
                        setPrintSettings({ ...printSettings, includeLogo: e.target.checked });
                        setHasChanges(true);
                      }}
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">{t('settings.print.includeLogo')}</p>
                      <p className="text-xs text-slate-500">{t('settings.print.includeLogoDesc')}</p>
                    </div>
                  </label>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-3">{t('settings.print.preview')}</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-6 max-w-md">
                  <div className="text-center mb-4">
                    <p className="text-sm font-bold text-slate-800">{pharmacySettings.name}</p>
                    <p className="text-xs text-slate-600">{pharmacySettings.address}</p>
                    <p className="text-xs text-slate-600">{pharmacySettings.phone}</p>
                  </div>
                  <div className="border-t border-slate-300 my-3"></div>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span>{t('settings.print.invoiceNo')}</span>
                      <span className="font-medium">{businessSettings.invoicePrefix}-{businessSettings.invoiceStartNumber}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('settings.print.dateLabel')}</span>
                      <span className="font-medium">{mounted ? currentDate : '...'}</span>
                    </div>
                  </div>
                  <div className="border-t border-slate-300 my-3"></div>
                  <p className="text-xs text-center text-slate-500">{t('settings.print.thankYou')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Backup Tab */}
          {activeTab === 'backup' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-slate-800 mb-4">{t('settings.backup.title')}</h2>
                <p className="text-sm text-slate-600 mb-6">
                  {t('settings.backup.subtitle')}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Download size={20} className="text-blue-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{t('settings.backup.exportSettings')}</p>
                        <p className="text-xs text-slate-500">{t('settings.backup.exportDesc')}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleBackup}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
                    >
                      <Download size={14} />
                      {t('settings.backup.exportButton')}
                    </button>
                  </div>

                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                        <Upload size={20} className="text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{t('settings.backup.importSettings')}</p>
                        <p className="text-xs text-slate-500">{t('settings.backup.importDesc')}</p>
                      </div>
                    </div>
                    <button className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors">
                      <Upload size={14} />
                      {t('settings.backup.importButton')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.backup.databaseBackup')}</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{t('settings.backup.lastBackup')}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {mounted ? currentDateTime : t('common.loading')}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                      {t('settings.backup.upToDate')}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const snapshot = await api.exportDatabaseBackup();
                          const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `pharmacare-db-backup-${new Date().toISOString().split('T')[0]}.json`;
                          a.click();
                          URL.revokeObjectURL(url);
                          showNotification('success', 'Database backup downloaded');
                        } catch (err: any) {
                          showNotification('error', err?.message || 'Backup export failed');
                        }
                      }}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors"
                    >
                      <Database size={14} />
                      {t('settings.backup.backupNow')}
                    </button>
                    <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors cursor-pointer">
                      <RefreshCw size={14} />
                      {t('settings.backup.restore')}
                      <input
                        type="file"
                        accept=".json"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const text = await file.text();
                            const parsed = JSON.parse(text);
                            const res = await api.restoreDatabaseBackup(parsed.collections || {});
                            showNotification('success', `Restored missing records (${Object.values(res.insertedCounts || {}).reduce((a: number, b: any) => a + Number(b || 0), 0)} inserted)`);
                          } catch (err: any) {
                            showNotification('error', err?.message || 'Backup restore failed');
                          }
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-sm font-semibold text-slate-800 mb-4">{t('settings.backup.automaticBackups')}</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-2 focus:ring-teal-500"
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">{t('settings.backup.enableAuto')}</p>
                      <p className="text-xs text-slate-500">{t('settings.backup.enableAutoDesc')}</p>
                    </div>
                  </label>
                  <div className="ml-7">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">{t('settings.backup.retentionPeriod')}</label>
                    <input
                      type="number"
                      defaultValue={30}
                      className="w-32 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-6">
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-red-800 mb-1">{t('settings.backup.dangerZone')}</p>
                      <p className="text-xs text-red-700 mb-3">
                        {t('settings.backup.dangerDesc')}
                      </p>
                      <button className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors">
                        <Trash2 size={14} />
                        {t('settings.backup.resetAll')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="fixed bottom-6 right-6 z-50 animate-fade-in">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg ${
              notification.type === 'success'
                ? 'bg-emerald-600 text-white'
                : 'bg-red-600 text-white'
            }`}
          >
            {notification.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span className="text-sm font-medium">{notification.message}</span>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
// Commit on 2024-06-20 at 13:18
// Commit on 2024-06-3 at 18:15
// Commit on 2024-06-7 at 10:53
