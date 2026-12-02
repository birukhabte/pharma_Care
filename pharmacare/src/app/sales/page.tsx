'use client';

import React, { useState, useRef, useEffect } from 'react';
import AppLayout from '@/components/AppLayout';
import TablePagination from '@/components/ui/TablePagination';
import { getUserRole } from '@/lib/permissions';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import { useTranslation } from '@/i18n';
import { 
  ShoppingCart, Search, Plus, Minus, CreditCard, Banknote, 
  Smartphone, X, CheckCircle, Printer, Download, RotateCcw, Ban, FileText, User, Clock,
  AlertCircle, Package, DollarSign, Loader2
} from 'lucide-react';

interface Medicine {
  id: string;
  name: string;
  generic: string;
  price: number;
  stock: number;
  category: string;
  type: 'medicine' | 'product';
}

interface CartItem extends Medicine {
  quantity: number;
}

interface PendingOrder {
  id: string;
  orderNumber: string;
  createdAt: string;
  createdBy: string;
  customerName: string;
  customerPhone: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  tax?: number;
  taxes?: Array<{ name: string; rate: number; amount: number; includedInPrice?: boolean }>;
  total: number;
  status: 'pending' | 'completed' | 'cancelled' | 'returned';
  completedBy?: string;
  completedAt?: string;
  paymentMethod?: 'cash' | 'card' | 'mobile';
}

const paymentMethods = [
  { id: 'cash', label: 'Cash', icon: <Banknote size={18} /> },
  { id: 'card', label: 'Card', icon: <CreditCard size={18} /> },
  { id: 'mobile', label: 'Mobile', icon: <Smartphone size={18} /> },
];

// Mock pending orders - in real app, fetch from database
const mockPendingOrders: PendingOrder[] = [
  {
    id: 'ord1',
    orderNumber: 'ORD-001',
    createdAt: new Date().toISOString(),
    createdBy: 'Tigist Bekele (Pharmacist)',
    customerName: 'Abebe Kebede',
    customerPhone: '+251-911-234567',
    items: [
      { id: 'm1', name: 'Paracetamol 500mg', generic: 'Acetaminophen', price: 12.5, stock: 240, category: 'Analgesic', type: 'medicine', quantity: 2 },
      { id: 'm2', name: 'Amoxicillin 250mg', generic: 'Amoxicillin', price: 45.0, stock: 120, category: 'Antibiotic', type: 'medicine', quantity: 1 },
    ],
    subtotal: 70.0,
    discount: 0,
    total: 70.0,
    status: 'pending'
  },
  {
    id: 'ord2',
    orderNumber: 'ORD-002',
    createdAt: new Date(Date.now() - 300000).toISOString(),
    createdBy: 'Tigist Bekele (Pharmacist)',
    customerName: 'Meron Tesfaye',
    customerPhone: '+251-911-345678',
    items: [
      { id: 'm3', name: 'Metformin 500mg', generic: 'Metformin HCl', price: 28.0, stock: 180, category: 'Antidiabetic', type: 'medicine', quantity: 3 },
    ],
    subtotal: 84.0,
    discount: 8.4,
    total: 75.6,
    status: 'pending'
  },
];

export default function SalesPage() {
  const { t } = useTranslation();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [adminViewMode, setAdminViewMode] = useState<'pos' | 'cashier'>('pos');

  useEffect(() => {
    setMounted(true);
    const role = getUserRole();
    setUserRole(role);
  }, []);

  if (!mounted) {
    return <AppLayout><div className="p-6">{t('common.loading')}</div></AppLayout>;
  }

  // Cashiers see pending orders view
  if (userRole === 'cashier') {
    return <CashierView />;
  }

  const adminModeSwitcher = userRole === 'admin' ? (
    <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
      <button
        type="button"
        onClick={() => setAdminViewMode('pos')}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          adminViewMode === 'pos'
            ? 'bg-white text-[#1B4353] shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Create Order
      </button>
      <button
        type="button"
        onClick={() => setAdminViewMode('cashier')}
        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
          adminViewMode === 'cashier'
            ? 'bg-white text-[#1B4353] shadow-xs'
            : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Complete Payments
      </button>
    </div>
  ) : null;

  if (userRole === 'admin' && adminViewMode === 'cashier') {
    return <CashierView headerExtra={adminModeSwitcher} />;
  }

  // Pharmacists and admins see order creation view
  return <PharmacistView headerExtra={adminModeSwitcher} isAdmin={userRole === 'admin'} />;
}

// Pharmacist View - Create Orders
function PharmacistView({ headerExtra, isAdmin = false }: { headerExtra?: React.ReactNode; isAdmin?: boolean }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<'all' | 'medicine' | 'product'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [taxConfig, setTaxConfig] = useState<{
    taxEnabled: boolean;
    taxes: Array<{
      name: string;
      rate: number;
      appliesTo: 'all' | 'medicine' | 'non-medicine';
      includedInPrice: boolean;
      isActive: boolean;
    }>;
  }>({
    taxEnabled: false,
    taxes: [],
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [search, typeFilter, categoryFilter]);

  // Load medicines, products, and tax configuration on mount
  useEffect(() => {
    loadInventory();
    api.getSettings()
      .then((s) => {
        if (!s) return;
        const taxes = Array.isArray(s.taxes) && s.taxes.length > 0
          ? s.taxes
          : s.taxRate > 0
            ? [{ name: s.taxName || 'VAT', rate: Number(s.taxRate), appliesTo: 'all' as const, includedInPrice: Boolean(s.taxIncluded), isActive: true }]
            : [];
        setTaxConfig({
          taxEnabled: Boolean(s.taxEnabled),
          taxes,
        });
      })
      .catch(() => {});
  }, []);

  const loadInventory = async () => {
    try {
      setLoading(true);
      
      // Fetch both medicines and products in parallel
      const [medicinesResponse, productsResponse] = await Promise.all([
        api.getMedicines().catch(() => ({ medicines: [] })),
        api.getProducts().catch(() => ({ products: [] }))
      ]);

      const medicinesData = medicinesResponse.medicines || medicinesResponse || [];
      const productsData = productsResponse.products || productsResponse || [];

      // Map medicines
      const mappedMedicines: Medicine[] = medicinesData.map((m: any) => ({
        id: m._id,
        name: m.name,
        generic: m.genericName || m.name,
        price: m.unitPrice || 0,
        stock: m.stockQty || m.stock || 0,
        category: m.category,
        type: 'medicine' as const
      }));

      // Map products
      const mappedProducts: Medicine[] = productsData.map((p: any) => ({
        id: p._id,
        name: p.name,
        generic: p.name,
        price: p.unitPrice || p.price || 0,
        stock: p.currentStock || p.stock || 0,
        category: p.category,
        type: 'product' as const
      }));

      // Combine and filter out items with no stock
      const allItems = [...mappedMedicines, ...mappedProducts].filter(item => item.stock > 0);
      setMedicines(allItems);
      
      console.log(`Loaded ${mappedMedicines.length} medicines and ${mappedProducts.length} products for POS`);
    } catch (error) {
      console.error('Failed to load inventory:', error);
      toast.error(t('sales.messages.loadInventoryFailed'));
    } finally {
      setLoading(false);
    }
  };

  // Get unique categories
  const categories = React.useMemo(() => {
    const cats = new Set(medicines.map(m => m.category));
    return ['all', ...Array.from(cats).sort()];
  }, [medicines]);

  const filtered = medicines.filter(
    (m) => {
      const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.generic.toLowerCase().includes(search.toLowerCase()) ||
        m.category.toLowerCase().includes(search.toLowerCase());
      
      const matchType = typeFilter === 'all' || m.type === typeFilter;
      const matchCategory = categoryFilter === 'all' || m.category === categoryFilter;
      
      return matchSearch && matchType && matchCategory;
    }
  );

  const addToCart = (medicine: Medicine) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === medicine.id);
      if (existing) {
        return prev.map((i) =>
          i.id === medicine.id && i.quantity < medicine.stock
            ? { ...i, quantity: i.quantity + 1 }
            : i
        );
      }
      return [...prev, { ...medicine, quantity: 1 }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, quantity: Math.max(0, i.quantity + delta) } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  };

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const discountAmount = (subtotal * discount) / 100;
  const discountFactor = subtotal > 0 ? Math.max(0, subtotal - discountAmount) / subtotal : 1;

  const taxBreakdown = taxConfig.taxEnabled
    ? taxConfig.taxes
        .filter((t) => t.isActive && t.rate > 0)
        .map((t) => {
          const base = cart
            .filter((item) => t.appliesTo === 'all' || (t.appliesTo === 'medicine' ? item.type === 'medicine' : item.type === 'product'))
            .reduce((sum, item) => sum + item.price * item.quantity * discountFactor, 0);
          const amount = t.includedInPrice
            ? base - base / (1 + t.rate / 100)
            : (base * t.rate) / 100;
          return { ...t, amount };
        })
        .filter((t) => t.amount > 0)
    : [];

  const exclusiveTaxTotal = taxBreakdown
    .filter((t) => !t.includedInPrice)
    .reduce((sum, t) => sum + t.amount, 0);
  const total = Math.max(0, subtotal - discountAmount) + exclusiveTaxTotal;

  const handleSaveOrder = async () => {
    if (cart.length === 0) {
      toast.error(t('sales.messages.addItemsToCart'));
      return;
    }
    if (!customerName.trim()) {
      toast.error(t('sales.messages.enterCustomerName'));
      return;
    }

    try {
      const { api } = await import('@/lib/api');
      await api.createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: cart.map(item => ({
          medicineId: item.id,
          name: item.name,
          generic: item.generic,
          price: item.price,
          quantity: item.quantity,
          category: item.category
        })),
        subtotal,
        discount: discountAmount,
        tax: taxBreakdown.reduce((s, tx) => s + tx.amount, 0),
        taxes: taxBreakdown.map(({ name, rate, amount, includedInPrice }) => ({
          name,
          rate,
          amount,
          includedInPrice,
        })),
        total,
      });

      toast.success(t('sales.messages.orderSaved'));
      setCart([]);
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setDiscount(0);
    } catch (error: any) {
      console.error('Failed to save order:', error);
      toast.error(t('sales.messages.saveOrderFailed', { error: error.message || t('sales.messages.unknownError') }));
    }
  };

  const handleOpenAdminPayment = () => {
    if (cart.length === 0) {
      toast.error(t('sales.messages.addItemsToCart'));
      return;
    }
    if (!customerName.trim()) {
      toast.error(t('sales.messages.enterCustomerName'));
      return;
    }
    setPaymentMethod('cash');
    setAmountReceived(total.toFixed(2));
    setShowPaymentModal(true);
  };

  const adminChangeAmount = paymentMethod === 'cash' && amountReceived
    ? Math.max(0, parseFloat(amountReceived) - total)
    : 0;

  const buildAdminReceiptHtml = (orderNum = 'RECEIPT') => {
    const rows = cart
      .map(
        (item) =>
          `<tr><td style="padding:4px 0">${item.name}</td><td style="text-align:center">${item.quantity}</td><td style="text-align:right">ETB ${(item.price * item.quantity).toFixed(2)}</td></tr>`
      )
      .join('');
    return `<!DOCTYPE html><html><head><title>Receipt ${orderNum}</title><style>body{font-family:monospace;padding:24px;max-width:340px;margin:0 auto;color:#111}h2{text-align:center;margin:0 0 4px}p{margin:2px 0;font-size:12px}table{width:100%;border-collapse:collapse;margin:12px 0;font-size:12px}th{border-bottom:1px dashed #666;text-align:left;padding-bottom:4px}.tot{border-top:1px dashed #666;padding-top:8px;font-weight:bold;font-size:14px;display:flex;justify-content:space-between}</style></head><body><h2>PharmaCare Pharmacy</h2><p style="text-align:center">Official Sales Receipt</p><hr/><p>Customer: ${customerName.trim()}</p><p>Date: ${new Date().toLocaleString()}</p><p>Payment: ${paymentMethod.toUpperCase()}</p><table><thead><tr><th>Item</th><th style="text-align:center">Qty</th><th style="text-align:right">Total</th></tr></thead><tbody>${rows}</tbody></table><p>Subtotal: ETB ${subtotal.toFixed(2)}</p>${discountAmount > 0 ? `<p>Discount: -ETB ${discountAmount.toFixed(2)}</p>` : ''}${taxBreakdown.map((tx) => `<p>${tx.name} (${tx.rate}%): ETB ${tx.amount.toFixed(2)}</p>`).join('')}<div class="tot"><span>TOTAL</span><span>ETB ${total.toFixed(2)}</span></div><p style="text-align:center;margin-top:16px">Thank you for your purchase!</p></body></html>`;
  };

  const handleAdminPrintReceipt = () => {
    const win = window.open('', '', 'width=420,height=640');
    if (!win) return;
    win.document.write(buildAdminReceiptHtml());
    win.document.close();
    win.print();
  };

  const handleAdminDownloadReceipt = () => {
    const html = buildAdminReceiptHtml();
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pharmacare-receipt-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAdminCompletePayment = async () => {
    if (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < total)) {
      toast.error(t('sales.messages.insufficientAmount'));
      return;
    }

    setProcessingPayment(true);
    try {
      const created = await api.createOrder({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        items: cart.map(item => ({
          medicineId: item.id,
          name: item.name,
          generic: item.generic,
          price: item.price,
          quantity: item.quantity,
          category: item.category
        })),
        subtotal,
        discount: discountAmount,
        tax: taxBreakdown.reduce((s, tx) => s + tx.amount, 0),
        taxes: taxBreakdown.map(({ name, rate, amount, includedInPrice }) => ({
          name,
          rate,
          amount,
          includedInPrice,
        })),
        total,
      });

      const orderId = created?.order?._id || created?._id;
      if (!orderId) {
        throw new Error('Failed to retrieve created order ID');
      }

      await api.completeOrder(orderId, {
        paymentMethod,
        amountReceived: paymentMethod === 'cash' ? parseFloat(amountReceived) : total,
        change: paymentMethod === 'cash' ? adminChangeAmount : 0,
      });

      toast.success(t('sales.messages.saleCompleted'));
      setShowPaymentModal(false);
      setCart([]);
      setCustomerName('Walk-in Customer');
      setCustomerPhone('');
      setDiscount(0);
      setAmountReceived('');
      loadInventory();
    } catch (error: any) {
      console.error('Failed to complete payment:', error);
      toast.error(t('sales.messages.completeSaleFailed', { error: error.message || t('sales.messages.unknownError') }));
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Page Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src="/assets/images/pos-counter.jpg"
              alt={t('sales.posCounterAlt')}
              className="w-16 h-12 sm:w-20 sm:h-14 rounded-xl object-cover border border-slate-200 flex-shrink-0"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                {t('sales.pharmacistTitle')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {t('sales.pharmacistSubtitle')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-wrap self-start sm:self-auto flex-shrink-0">
            {headerExtra}
            <div className="inline-flex items-center gap-2 text-xs text-[#0066CC] bg-blue-50 border border-blue-200/80 px-3.5 py-1.5 rounded-full font-semibold">
              <Package size={14} />
              {t('sales.orderPreparation')}
            </div>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* Medicine & Product Catalog */}
          <div className="flex-1 w-full min-w-0 flex flex-col gap-4">
            {/* Search & Filter Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs space-y-3">
              <div className="relative">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('sales.searchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC] transition-all"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-1">
                  {t('sales.typeLabel')}
                </span>
                {([
                  { id: 'all', label: t('sales.types.all') },
                  { id: 'medicine', label: t('sales.types.medicine') },
                  { id: 'product', label: t('sales.types.product') },
                ] as const).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTypeFilter(item.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                      typeFilter === item.id
                        ? 'bg-[#0066CC] text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}

                <div className="flex items-center gap-2 sm:ml-3">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    {t('sales.categoryLabel')}
                  </span>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC] bg-white text-slate-700"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat === 'all' ? t('sales.allCategories') : cat}
                      </option>
                    ))}
                  </select>
                </div>

                <span className="text-xs font-medium text-slate-400 ml-auto">
                  {t('sales.itemsCount', { count: filtered.length })}
                </span>
              </div>
            </div>

            {/* Medicines & Products Table */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Loader2 size={32} className="animate-spin text-[#0066CC] mb-2" />
                  <p className="text-sm text-slate-500">{t('sales.loadingInventory')}</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <Package size={36} className="text-slate-300 mb-2" />
                  <p className="text-sm text-slate-500">
                    {search ? t('sales.noSearchMatch') : t('sales.noItemsAvailable')}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                  <table className="w-full min-w-[540px] text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {t('sales.table.medicineProduct')}
                        </th>
                        <th className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          {t('sales.table.type')}
                        </th>
                        <th className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 hidden sm:table-cell">
                          {t('sales.table.category')}
                        </th>
                        <th className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">
                          {t('sales.table.stock')}
                        </th>
                        <th className="py-3 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">
                          {t('sales.table.price')}
                        </th>
                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500 text-right">
                          {t('sales.table.action')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filtered
                        .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                        .map((med) => {
                        const inCart = cart.find((i) => i.id === med.id);
                        const isLowStock = med.stock > 0 && med.stock <= 10;
                        const isOut = med.stock <= 0;
                        return (
                          <tr
                            key={med.id}
                            className={`transition-colors ${
                              inCart ? 'bg-blue-50/40' : 'hover:bg-slate-50/80'
                            }`}
                          >
                            <td className="py-3 px-4">
                              <p className="text-sm font-semibold text-slate-900">{med.name}</p>
                              {med.generic && med.generic !== med.name && (
                                <p className="text-xs text-slate-400 truncate max-w-[220px]">{med.generic}</p>
                              )}
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                                  med.type === 'medicine'
                                    ? 'bg-blue-50 text-[#0066CC]'
                                    : 'bg-indigo-50 text-indigo-600'
                                }`}
                              >
                                {med.type === 'medicine' ? t('sales.table.medicineBadge') : t('sales.table.productBadge')}
                              </span>
                            </td>
                            <td className="py-3 px-3 hidden sm:table-cell">
                              <span className="inline-flex text-[11px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded-full">
                                {med.category}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right">
                              <span
                                className={`inline-flex text-[11px] font-semibold px-2 py-0.5 rounded-md tabular-nums ${
                                  isOut
                                    ? 'bg-red-50 text-red-600'
                                    : isLowStock
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {med.stock}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right text-sm font-bold text-[#0066CC] tabular-nums whitespace-nowrap">
                              {t('common.currency')} {med.price.toFixed(2)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                disabled={isOut}
                                onClick={() => addToCart(med)}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  isOut
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : inCart
                                      ? 'bg-[#00448A] hover:bg-[#003366] text-white'
                                      : 'bg-[#0066CC] hover:bg-[#0055AD] text-white'
                                }`}
                              >
                                <Plus size={13} />
                                {isOut ? t('sales.table.outOfStock') : inCart ? t('sales.table.addCount', { count: inCart.quantity }) : t('sales.table.addToCart')}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {!loading && filtered.length > 0 && (
                <TablePagination
                  currentPage={currentPage}
                  totalItems={filtered.length}
                  pageSize={pageSize}
                  onPageChange={setCurrentPage}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                />
              )}
            </div>
          </div>

          {/* Sticky Order Cart */}
          <div className="w-full lg:w-96 lg:sticky lg:top-6 flex flex-col bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0066CC] flex items-center justify-center">
                  <ShoppingCart size={16} />
                </div>
                <span className="font-semibold text-slate-900 text-sm">{t('sales.cart.title')}</span>
              </div>
              <span className="text-xs bg-blue-50 text-[#0066CC] border border-blue-200/80 font-semibold px-2.5 py-0.5 rounded-full">
                {t('sales.itemsCount', { count: cart.reduce((s, i) => s + i.quantity, 0) })}
              </span>
            </div>

            <div className="px-5 pt-4 pb-3 space-y-2.5 border-b border-slate-100">
              <div className="relative">
                <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder={t('sales.cart.customerNamePlaceholder')}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC]"
                />
              </div>
              <input
                type="tel"
                placeholder={t('sales.cart.phonePlaceholder')}
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC]"
              />
            </div>

            <div className="max-h-72 overflow-y-auto px-5 py-3 space-y-2.5">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-slate-300">
                  <ShoppingCart size={32} className="mb-2" />
                  <p className="text-xs text-slate-400">{t('sales.cart.empty')}</p>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-slate-800 truncate">{item.name}</p>
                      <p className="text-[11px] text-slate-400">{t('sales.cart.eachPrice', { amount: `${t('common.currency')} ${item.price.toFixed(2)}` })}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="w-6 h-6 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-100"
                      >
                        <Minus size={10} />
                      </button>
                      <span className="w-6 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        className="w-6 h-6 rounded-lg border border-slate-200 bg-white flex items-center justify-center hover:bg-slate-100"
                      >
                        <Plus size={10} />
                      </button>
                    </div>
                    <div className="text-right min-w-[56px]">
                      <p className="text-xs font-bold text-slate-800 tabular-nums">
                        {t('common.currency')} {(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="text-slate-400 hover:text-red-500 p-0.5"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 px-5 py-3.5 space-y-2.5 bg-slate-50/40">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{t('sales.cart.subtotal')}</span>
                <span className="font-medium tabular-nums">{t('common.currency')} {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{t('sales.cart.discount')}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={discount}
                  onChange={(e) => setDiscount(Math.min(100, Math.max(0, Number(e.target.value))))}
                  className="w-14 px-2 py-1 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC] text-center"
                />
                <span className="text-xs text-slate-400">%</span>
                {discountAmount > 0 && (
                  <span className="ml-auto text-xs font-medium text-emerald-600 tabular-nums">
                    -{t('common.currency')} {discountAmount.toFixed(2)}
                  </span>
                )}
              </div>
              {taxBreakdown.map((taxLine, idx) => (
                <div key={`cart-tax-${idx}`} className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {taxLine.name} ({taxLine.rate}%{taxLine.includedInPrice ? ' incl.' : ''})
                  </span>
                  <span className="font-medium tabular-nums">
                    {t('common.currency')} {taxLine.amount.toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                <span className="text-sm font-bold text-slate-900">{t('sales.cart.total')}</span>
                <span className="text-lg font-bold text-[#0066CC] tabular-nums">
                  {t('common.currency')} {total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="px-5 pb-5 pt-1">
              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleOpenAdminPayment}
                  disabled={cart.length === 0 || !customerName.trim()}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <CheckCircle size={16} />
                  {t('sales.modal.completeSale')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSaveOrder}
                  disabled={cart.length === 0 || !customerName.trim()}
                  className="w-full py-3 bg-[#0066CC] hover:bg-[#0055AD] disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold text-sm rounded-xl transition-colors flex items-center justify-center gap-2 shadow-xs"
                >
                  <FileText size={16} />
                  {t('sales.cart.saveOrder')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {isAdmin && showPaymentModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full max-h-[90vh] overflow-y-auto p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t('sales.modal.title')}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{customerName.trim()}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4 space-y-2">
              <div className="flex justify-between text-xs text-slate-500">
                <span>{t('sales.cart.subtotal')}</span>
                <span>{t('common.currency')} {subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs text-emerald-600">
                  <span>{t('sales.cart.discount')} ({discount}%)</span>
                  <span>-{t('common.currency')} {discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                <span className="text-sm font-semibold text-slate-700">{t('sales.modal.totalAmount')}</span>
                <span className="text-xl font-bold text-[#0066CC]">{t('common.currency')} {total.toFixed(2)}</span>
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-slate-700 mb-2">{t('sales.modal.paymentMethod')}</label>
              <div className="grid grid-cols-3 gap-2">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setPaymentMethod(method.id)}
                    className={`p-2 sm:p-3 rounded-xl border-2 text-center transition-all flex flex-col items-center justify-center gap-1 ${
                      paymentMethod === method.id
                        ? 'border-[#0066CC] bg-blue-50 text-[#0066CC]'
                        : 'border-slate-200 hover:border-slate-300 text-slate-600'
                    }`}
                  >
                    {method.icon}
                    <span className="text-[11px] sm:text-xs font-medium">{method.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'cash' && (
              <div className="mb-4 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    {t('sales.modal.amountReceived')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0066CC]/25 focus:border-[#0066CC]"
                  />
                </div>
                {parseFloat(amountReceived) >= total && (
                  <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <span className="text-sm font-medium text-emerald-700">{t('sales.modal.change')}</span>
                    <span className="text-base font-bold text-emerald-700">
                      {t('common.currency')} {adminChangeAmount.toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPaymentModal(false)}
                disabled={processingPayment}
                className="px-4 py-2.5 border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                {t('actions.cancel')}
              </button>
              <button
                type="button"
                onClick={handleAdminPrintReceipt}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Printer size={15} />
                Print
              </button>
              <button
                type="button"
                onClick={handleAdminDownloadReceipt}
                className="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5"
              >
                <Download size={15} />
                Download
              </button>
              <button
                type="button"
                onClick={handleAdminCompletePayment}
                disabled={processingPayment || (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < total))}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2"
              >
                <CheckCircle size={16} />
                {processingPayment ? 'Processing...' : t('sales.modal.completeSale')}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

// Cashier View - Complete Orders
function CashierView({ headerExtra }: { headerExtra?: React.ReactNode }) {
  const { t } = useTranslation();
  const [allOrders, setAllOrders] = useState<PendingOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed' | 'cancelled' | 'returned' | 'all'>('pending');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<PendingOrder | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountReceived, setAmountReceived] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [completingSale, setCompletingSale] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);

  // Load orders on mount
  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const { api } = await import('@/lib/api');
      
      // Fetch all orders (pending, completed, cancelled, returned)
      const response = await api.getOrders();
      const rawOrders = response.orders || [];
      
      // Map to PendingOrder format
      const allOrdersData = rawOrders.map((order: any) => ({
        id: order._id,
        orderNumber: order.orderNumber,
        createdAt: order.createdAt,
        createdBy: `${order.createdBy} (${order.createdByRole})`,
        customerName: order.customerName,
        customerPhone: order.customerPhone || '',
        items: order.items.map((item: any) => ({
          id: item.medicineId,
          name: item.name,
          generic: item.generic || '',
          price: item.price,
          stock: 0,
          category: item.category || '',
          quantity: item.quantity
        })),
        subtotal: order.subtotal,
        discount: order.discount,
        tax: order.tax || 0,
        taxes: Array.isArray(order.taxes) ? order.taxes : [],
        total: order.total,
        status: order.status,
        completedBy: order.completedBy,
        completedAt: order.completedAt,
        paymentMethod: order.paymentMethod
      }));
      
      setAllOrders(allOrdersData);
    } catch (error) {
      console.error('Failed to load orders:', error);
      setAllOrders([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter orders based on status and date range
  const filteredOrders = allOrders.filter(order => {
    const matchStatus = statusFilter === 'all' || order.status === statusFilter;
    if (!matchStatus) return false;

    const refDate = new Date(order.completedAt || order.createdAt);
    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00`);
      if (refDate < from) return false;
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59.999`);
      if (refDate > to) return false;
    }
    return true;
  });

  const pendingCount = allOrders.filter(o => o.status === 'pending').length;
  const completedCount = allOrders.filter(o => o.status === 'completed').length;
  const cancelledCount = allOrders.filter(o => o.status === 'cancelled').length;
  const returnedCount = allOrders.filter(o => o.status === 'returned').length;

  // Calculate real sales metrics from completed orders in database
  const completedOrdersList = allOrders.filter(order => order.status === 'completed');

  const myTotalSalesToday = completedOrdersList.reduce((sum, order) => sum + (order.total || 0), 0);
  const myTransactionsToday = completedOrdersList.length;
  const myCashCollected = completedOrdersList
    .filter(order => order.paymentMethod === 'cash')
    .reduce((sum, order) => sum + (order.total || 0), 0);

  const changeAmount = amountReceived ? parseFloat(amountReceived) - (selectedOrder?.total || 0) : 0;

  const handleSelectOrder = (order: PendingOrder) => {
    setSelectedOrder(order);
    setShowPaymentModal(true);
    setPaymentMethod('cash');
    setAmountReceived('');
  };

  const handleCompleteSale = async () => {
    if (!selectedOrder || completingSale) return;
    if (selectedOrder.status !== 'pending') {
      await loadOrders();
      setShowPaymentModal(false);
      setSelectedOrder(null);
      return;
    }

    if (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < (selectedOrder?.total || 0))) {
      toast.error(t('sales.messages.enterAmountReceived'));
      return;
    }

    setCompletingSale(true);
    try {
      // Complete the sale in database
      const { api } = await import('@/lib/api');
      await api.completeOrder(selectedOrder.id, {
        paymentMethod,
        amountReceived: paymentMethod === 'cash' ? parseFloat(amountReceived) : selectedOrder.total,
        change: paymentMethod === 'cash' ? changeAmount : 0
      });

      toast.success(t('sales.messages.saleCompleted'));
      
      // Reload orders
      await loadOrders();
      
      setShowPaymentModal(false);
      setSelectedOrder(null);
      setAmountReceived('');
    } catch (error: any) {
      const msg = error?.message || '';
      if (msg.toLowerCase().includes('not pending') || msg.toLowerCase().includes('already completed')) {
        await loadOrders();
        setShowPaymentModal(false);
        setSelectedOrder(null);
        toast.info('This order was already completed.');
      } else {
        console.error('Failed to complete sale:', error);
        toast.error(t('sales.messages.completeSaleFailed', { error: msg || t('sales.messages.unknownError') }));
      }
    } finally {
      setCompletingSale(false);
    }
  };

  const handlePrintReceipt = () => {
    const printWindow = window.open('', '', 'width=800,height=600');
    if (printWindow && receiptRef.current) {
      printWindow.document.write(`
        <html>
          <head>
            <title>${t('sales.modal.receiptTitle')}</title>
            <style>
              body { font-family: monospace; padding: 20px; }
              .receipt { max-width: 300px; margin: 0 auto; }
            </style>
          </head>
          <body>${receiptRef.current.innerHTML}</body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const handleDownloadReceipt = () => {
    if (!selectedOrder || !receiptRef.current) return;
    const html = `<!DOCTYPE html><html><head><title>Receipt ${selectedOrder.orderNumber}</title><style>body{font-family:monospace;padding:24px;max-width:340px;margin:0 auto}</style></head><body>${receiptRef.current.innerHTML}</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${selectedOrder.orderNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCancelOrder = async (order: PendingOrder) => {
    if (!confirm(`Cancel pending order ${order.orderNumber}?`)) return;
    try {
      await api.cancelOrder(order.id);
      toast.success(`Order ${order.orderNumber} cancelled`);
      await loadOrders();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to cancel order');
    }
  };

  const handleReturnOrder = async (order: PendingOrder) => {
    const reason = window.prompt(`Enter return reason for ${order.orderNumber}:`, 'Customer return');
    if (reason === null) return;
    try {
      await api.returnOrder(order.id, reason || 'Customer return');
      toast.success(`Order ${order.orderNumber} returned & stock restored`);
      await loadOrders();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to return order');
    }
  };

  const getTimeAgo = (dateString: string) => {
    const minutes = Math.floor((Date.now() - new Date(dateString).getTime()) / 60000);
    if (minutes < 1) return t('sales.cashier.justNow');
    if (minutes < 60) return t('sales.cashier.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    return t('sales.cashier.hoursAgo', { count: hours });
  };

  return (
    <AppLayout>
      <div className="p-1 sm:p-4 lg:p-6">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">{t('sales.cashier.title')}</h1>
            <p className="text-sm text-slate-500 mt-0.5">{t('sales.cashier.subtitle')}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {headerExtra}
            <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full font-medium">
              <Clock size={13} />
              {t('sales.cashier.pendingBadge', { count: pendingCount })}
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full font-medium">
              <CheckCircle size={13} />
              {t('sales.cashier.completedBadge', { count: completedCount })}
            </div>
          </div>
        </div>

        {/* Cashier Performance Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gradient-to-br from-teal-50 to-teal-100 border border-teal-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-teal-500 rounded-lg flex items-center justify-center">
                <DollarSign size={20} className="text-white" />
              </div>
              <span className="text-xs font-semibold text-teal-700 bg-teal-200 px-2 py-1 rounded-full">{t('sales.cashier.todayBadge')}</span>
            </div>
            <p className="text-sm font-semibold text-teal-700 uppercase tracking-wide mb-1">{t('sales.cashier.totalSales')}</p>
            <p className="text-3xl font-bold text-teal-900">{t('common.currency')} {myTotalSalesToday.toFixed(2)}</p>
            <p className="text-xs text-teal-600 mt-1">{t('sales.cashier.yourCompletedTx')}</p>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                <ShoppingCart size={20} className="text-white" />
              </div>
              <span className="text-xs font-semibold text-blue-700 bg-blue-200 px-2 py-1 rounded-full">{t('sales.cashier.todayBadge')}</span>
            </div>
            <p className="text-sm font-semibold text-blue-700 uppercase tracking-wide mb-1">{t('sales.cashier.transactions')}</p>
            <p className="text-3xl font-bold text-blue-900">{myTransactionsToday}</p>
            <p className="text-xs text-blue-600 mt-1">{t('sales.cashier.ordersYouCompleted')}</p>
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center">
                <Banknote size={20} className="text-white" />
              </div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-200 px-2 py-1 rounded-full">{t('sales.cashier.cashBadge')}</span>
            </div>
            <p className="text-sm font-semibold text-emerald-700 uppercase tracking-wide mb-1">{t('sales.cashier.cashCollected')}</p>
            <p className="text-3xl font-bold text-emerald-900">{t('common.currency')} {myCashCollected.toFixed(2)}</p>
            <p className="text-xs text-emerald-600 mt-1">{t('sales.cashier.cashPaymentsReceived')}</p>
          </div>
        </div>
        {/* Status Filter */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          <span className="text-sm font-medium text-slate-600">{t('sales.cashier.filterLabel')}</span>
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === 'pending'
                  ? 'bg-amber-100 text-amber-700 border border-amber-300'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t('sales.cashier.filterPending', { count: pendingCount })}
            </button>
            <button
              onClick={() => setStatusFilter('completed')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === 'completed'
                  ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t('sales.cashier.filterCompleted', { count: completedCount })}
            </button>
            <button
              onClick={() => setStatusFilter('cancelled')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === 'cancelled'
                  ? 'bg-red-100 text-red-700 border border-red-300'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Cancelled ({cancelledCount})
            </button>
            <button
              onClick={() => setStatusFilter('returned')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === 'returned'
                  ? 'bg-purple-100 text-purple-700 border border-purple-300'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              Returned ({returnedCount})
            </button>
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                statusFilter === 'all'
                  ? 'bg-teal-100 text-teal-700 border border-teal-300'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t('sales.cashier.filterAll', { count: allOrders.length })}
            </button>
          </div>

          {/* Date Range Filter */}
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            <label className="text-xs font-medium text-slate-500">From:</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#1B4353]"
            />
            <label className="text-xs font-medium text-slate-500">To:</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              min={dateFrom || undefined}
              className="px-3 py-1.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#1B4353]"
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <Clock size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">{t('sales.cashier.loadingOrders')}</h3>
            <p className="text-sm text-slate-500">{t('sales.cashier.pleaseWaitOrders')}</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">
              {statusFilter === 'pending' ? t('sales.cashier.noPendingOrders') : statusFilter === 'completed' ? t('sales.cashier.noCompletedOrders') : t('sales.cashier.noOrders')}
            </h3>
            <p className="text-sm text-slate-500">
              {statusFilter === 'pending' 
                ? t('sales.cashier.noPendingDesc')
                : statusFilter === 'completed'
                ? t('sales.cashier.noCompletedDesc')
                : t('sales.cashier.noOrdersDesc')}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Order #</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Items</th>
                    <th className="py-3.5 px-4">Staff</th>
                    <th className="py-3.5 px-4">Payment</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOrders.map((order) => {
                    const totalUnits = order.items.reduce((s, i) => s + i.quantity, 0);
                    return (
                      <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-800 font-mono">{order.orderNumber}</p>
                          <p className="text-[11px] text-slate-400">{getTimeAgo(order.createdAt)}</p>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {new Date(order.completedAt || order.createdAt).toLocaleString(undefined, {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800">{order.customerName}</p>
                          {order.customerPhone && (
                            <p className="text-xs text-slate-400">{order.customerPhone}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          {order.items.length} item{order.items.length === 1 ? '' : 's'} • {totalUnits} unit{totalUnits === 1 ? '' : 's'}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-600">
                          <p>By: {order.createdBy}</p>
                          {order.status === 'completed' && order.completedBy && (
                            <p className="text-emerald-600">Paid: {order.completedBy}</p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium text-slate-600 uppercase">
                          {order.paymentMethod || '—'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-[#1B4353] font-mono tabular-nums whitespace-nowrap">
                          {t('common.currency')} {order.total.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full capitalize ${
                            order.status === 'pending'
                              ? 'bg-amber-100 text-amber-700'
                              : order.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-700'
                              : order.status === 'cancelled'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-purple-100 text-purple-700'
                          }`}>
                            {order.status === 'pending'
                              ? t('sales.cashier.pendingStatus')
                              : order.status === 'completed'
                              ? t('sales.cashier.completedStatus')
                              : order.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {order.status === 'pending' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSelectOrder(order)}
                                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg transition-colors"
                                >
                                  {t('sales.cashier.completePayment')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCancelOrder(order)}
                                  title="Cancel order"
                                  className="px-2.5 py-1.5 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1"
                                >
                                  <Ban size={13} />
                                  Cancel
                                </button>
                              </>
                            ) : order.status === 'completed' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleSelectOrder(order)}
                                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                                >
                                  {t('sales.cashier.viewReceipt')}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleReturnOrder(order)}
                                  title="Return & restore stock"
                                  className="px-2.5 py-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1"
                                >
                                  <RotateCcw size={13} />
                                  Return
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleSelectOrder(order)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-lg transition-colors"
                              >
                                {t('sales.cashier.viewReceipt')}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Payment Modal */}
      {showPaymentModal && selectedOrder && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {selectedOrder.status === 'completed'
                    ? t('sales.modal.orderReceiptTitle', { orderNumber: selectedOrder.orderNumber })
                    : t('sales.modal.completeSaleTitle', { orderNumber: selectedOrder.orderNumber })}
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  {selectedOrder.status === 'completed' ? t('sales.modal.viewReceiptSubtitle') : t('sales.modal.receivePaymentSubtitle')}
                </p>
              </div>
              <button onClick={() => setShowPaymentModal(false)} className="p-2 hover:bg-slate-100 rounded-lg">
                <X size={20} className="text-slate-500" />
              </button>
            </div>

            <div className="p-4 sm:p-6">
              <div ref={receiptRef} className="bg-white border-2 border-slate-200 rounded-xl p-3 sm:p-6 font-mono text-sm mb-4">
                <div className="text-center border-b-2 border-dashed border-slate-300 pb-4 mb-4">
                  <h3 className="text-lg font-bold">{t('sales.modal.pharmacyTitle')}</h3>
                  <p className="text-xs text-slate-600 mt-1">{t('sales.modal.pharmacyAddress')}</p>
                  <p className="text-xs text-slate-600">{t('sales.modal.pharmacyTel')}</p>
                </div>

                <div className="space-y-1 mb-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t('sales.modal.orderLabel')}</span>
                    <span className="font-semibold">{selectedOrder.orderNumber}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t('sales.modal.customerLabel')}</span>
                    <span>{selectedOrder.customerName}</span>
                  </div>
                  {selectedOrder.customerPhone && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">{t('sales.modal.phoneLabel')}</span>
                      <span>{selectedOrder.customerPhone}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-slate-600">{t('sales.modal.preparedByLabel')}</span>
                    <span>{selectedOrder.createdBy}</span>
                  </div>
                </div>

                <div className="border-t-2 border-dashed border-slate-300 pt-3 mb-3 overflow-x-auto">
                  <table className="w-full min-w-[320px] text-xs">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left pb-2">{t('sales.modal.itemCol')}</th>
                        <th className="text-center pb-2">{t('sales.modal.qtyCol')}</th>
                        <th className="text-right pb-2">{t('sales.modal.priceCol')}</th>
                        <th className="text-right pb-2">{t('sales.modal.totalCol')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedOrder.items.map((item, idx) => (
                        <tr key={idx} className="border-b border-slate-100">
                          <td className="py-2">{item.name}</td>
                          <td className="text-center py-2">{item.quantity}</td>
                          <td className="text-right py-2">{item.price.toFixed(2)}</td>
                          <td className="text-right py-2">{(item.price * item.quantity).toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t-2 border-dashed border-slate-300 pt-3 space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span>{t('sales.modal.subtotalLabel')}</span>
                    <span>{t('common.currency')} {selectedOrder.subtotal.toFixed(2)}</span>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>{t('sales.modal.discountLabel')}</span>
                      <span>-{t('common.currency')} {selectedOrder.discount.toFixed(2)}</span>
                    </div>
                  )}
                  {selectedOrder.taxes && selectedOrder.taxes.length > 0 ? (
                    selectedOrder.taxes.map((tx, idx) => (
                      <div key={`rcpt-tax-${idx}`} className="flex justify-between text-slate-600">
                        <span>{tx.name} ({tx.rate}%{tx.includedInPrice ? ' incl.' : ''}):</span>
                        <span>{t('common.currency')} {Number(tx.amount || 0).toFixed(2)}</span>
                      </div>
                    ))
                  ) : (selectedOrder.tax || 0) > 0 ? (
                    <div className="flex justify-between text-slate-600">
                      <span>Tax:</span>
                      <span>{t('common.currency')} {Number(selectedOrder.tax || 0).toFixed(2)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between font-bold text-base pt-2 border-t border-slate-200">
                    <span>{t('sales.modal.totalLabel')}</span>
                    <span>{t('common.currency')} {selectedOrder.total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>{t('sales.modal.paymentLabel')}</span>
                    <span className="uppercase">{t(`sales.paymentMethods.${paymentMethod}`)}</span>
                  </div>
                  {paymentMethod === 'cash' && amountReceived && (
                    <>
                      <div className="flex justify-between">
                        <span>{t('sales.modal.receivedLabel')}</span>
                        <span>{t('common.currency')} {parseFloat(amountReceived).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between font-semibold">
                        <span>{t('sales.modal.changeLabel')}</span>
                        <span>{t('common.currency')} {changeAmount.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                </div>

                <div className="text-center mt-6 pt-4 border-t-2 border-dashed border-slate-300 text-xs text-slate-600">
                  <p>{t('sales.modal.thankYou')}</p>
                </div>
              </div>

              {/* Payment Method Selection */}
              {selectedOrder.status === 'pending' && (
                <div className="mb-4">
                  <p className="text-sm font-medium text-slate-700 mb-2">{t('sales.modal.paymentMethodLabel')}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {paymentMethods.map((pm) => (
                      <button
                        key={pm.id}
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`flex flex-col items-center gap-2 py-3 rounded-lg border text-sm font-medium transition-all ${
                          paymentMethod === pm.id
                            ? 'border-teal-500 bg-teal-50 text-teal-700'
                            : 'border-slate-200 text-slate-500 hover:border-teal-300'
                        }`}
                      >
                        {pm.icon}
                        {t(`sales.paymentMethods.${pm.id}`)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Cash Payment Input */}
              {selectedOrder.status === 'pending' && paymentMethod === 'cash' && (
                <div className="p-4 bg-slate-50 rounded-xl">
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    {t('sales.modal.amountReceivedLabel')}
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={selectedOrder.total}
                    value={amountReceived}
                    onChange={(e) => setAmountReceived(e.target.value)}
                    placeholder={t('sales.modal.minimumPlaceholder', { amount: `${t('common.currency')} ${selectedOrder.total.toFixed(2)}` })}
                    className="w-full px-4 py-3 text-lg font-semibold border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  {amountReceived && parseFloat(amountReceived) >= selectedOrder.total && (
                    <div className="mt-2 flex items-center justify-between text-sm">
                      <span className="text-slate-600">{t('sales.modal.changeToReturn')}</span>
                      <span className="text-lg font-bold text-teal-700">{t('common.currency')} {changeAmount.toFixed(2)}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 p-6 border-t border-slate-200 bg-slate-50">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="px-4 py-3 border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-white transition-colors"
              >
                {selectedOrder.status === 'completed' ? t('actions.close') : t('actions.cancel')}
              </button>
              <button
                onClick={handlePrintReceipt}
                className="px-4 py-3 bg-slate-600 text-white font-medium rounded-xl hover:bg-slate-700 transition-colors flex items-center justify-center gap-2"
              >
                <Printer size={16} />
                {t('sales.modal.printReceipt')}
              </button>
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="px-4 py-3 bg-slate-100 border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-white transition-colors flex items-center justify-center gap-2"
              >
                <Download size={16} />
                Download
              </button>
              {selectedOrder.status === 'pending' && (
                <button
                  onClick={handleCompleteSale}
                  disabled={completingSale || (paymentMethod === 'cash' && (!amountReceived || parseFloat(amountReceived) < selectedOrder.total))}
                  className="flex-1 px-4 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle size={16} />
                  {completingSale ? 'Processing...' : t('sales.modal.completeSale')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
