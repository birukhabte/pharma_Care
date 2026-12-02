import { ExportColumn } from './utils/exportReport';

export type ReportId =
  | 'profit-loss'
  | 'sales'
  | 'inventory'
  | 'expiry'
  | 'purchases'
  | 'payments';

export type DatePreset = 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom';

export interface ReportDefinition {
  id: ReportId;
  title: string;
  description: string;
  columns: ExportColumn[];
}

export const REPORT_DEFINITIONS: ReportDefinition[] = [
  {
    id: 'profit-loss',
    title: 'Profit & Loss',
    description: 'Revenue, cost of medicines sold, operating expenses & net profit',
    columns: [
      { header: 'Line Item', key: 'label' },
      { header: 'Category', key: 'type' },
      { header: 'Amount (ETB)', key: 'amountFmt' },
    ],
  },
  {
    id: 'sales',
    title: 'Sales Report',
    description: 'Daily sales, discounts, returns, tax & total revenue',
    columns: [
      { header: 'Order #', key: 'orderNumber' },
      { header: 'Customer', key: 'customerName' },
      { header: 'Items', key: 'itemsCount' },
      { header: 'Subtotal', key: 'subtotalFmt' },
      { header: 'Discount', key: 'discountFmt' },
      { header: 'Tax', key: 'taxFmt' },
      { header: 'Total', key: 'totalFmt' },
      { header: 'Payment', key: 'paymentMethod' },
      { header: 'Status', key: 'status' },
      { header: 'Staff', key: 'staff' },
      { header: 'Date', key: 'dateFmt' },
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory Report',
    description: 'Available stock, stock valuation & low-stock medicines',
    columns: [
      { header: 'Item Name', key: 'name' },
      { header: 'Type', key: 'itemType' },
      { header: 'Category', key: 'category' },
      { header: 'Supplier', key: 'supplier' },
      { header: 'Location', key: 'location' },
      { header: 'Qty', key: 'quantity' },
      { header: 'Cost Value', key: 'costValueFmt' },
      { header: 'Retail Value', key: 'retailValueFmt' },
      { header: 'Status', key: 'status' },
    ],
  },
  {
    id: 'expiry',
    title: 'Expiry Report',
    description: 'Expired & soon-to-expire medicines with at-risk cost value',
    columns: [
      { header: 'Medicine', key: 'name' },
      { header: 'Batch #', key: 'batchNumber' },
      { header: 'Category', key: 'category' },
      { header: 'Supplier', key: 'supplier' },
      { header: 'Qty', key: 'quantity' },
      { header: 'Expiry Date', key: 'expiryDateFmt' },
      { header: 'Days Left', key: 'daysToExpiry' },
      { header: 'At-Risk Value', key: 'costValueFmt' },
      { header: 'Status', key: 'status' },
    ],
  },
  {
    id: 'purchases',
    title: 'Purchase Report',
    description: 'Medicine purchases, supplier costs & purchase history',
    columns: [
      { header: 'PO #', key: 'orderNumber' },
      { header: 'Supplier', key: 'supplier' },
      { header: 'Items', key: 'itemsCount' },
      { header: 'Total Amount', key: 'totalAmountFmt' },
      { header: 'Paid', key: 'paidAmountFmt' },
      { header: 'Balance', key: 'balanceFmt' },
      { header: 'Payment', key: 'paymentStatus' },
      { header: 'Status', key: 'status' },
      { header: 'Date', key: 'dateFmt' },
    ],
  },
  {
    id: 'payments',
    title: 'Payment Report',
    description: 'Cash, Bank/Card, Telebirr/Mobile payments, outstanding balances & refunds',
    columns: [
      { header: 'Order #', key: 'orderNumber' },
      { header: 'Customer', key: 'customerName' },
      { header: 'Method', key: 'paymentMethod' },
      { header: 'Total', key: 'totalFmt' },
      { header: 'Received', key: 'amountReceivedFmt' },
      { header: 'Change', key: 'changeFmt' },
      { header: 'Status', key: 'status' },
      { header: 'Date', key: 'dateFmt' },
    ],
  },
];

export function computeDatePresetRange(preset: Exclude<DatePreset, 'custom'>): { startDate: string; endDate: string } {
  const now = new Date();
  const fmt = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const todayStr = fmt(now);

  if (preset === 'today') return { startDate: todayStr, endDate: todayStr };
  if (preset === 'yesterday') {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const yStr = fmt(y);
    return { startDate: yStr, endDate: yStr };
  }
  if (preset === 'week') {
    const start = new Date(now);
    const day = start.getDay();
    const diff = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diff);
    return { startDate: fmt(start), endDate: todayStr };
  }
  if (preset === 'month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { startDate: fmt(start), endDate: todayStr };
  }
  const start = new Date(now.getFullYear(), 0, 1);
  return { startDate: fmt(start), endDate: todayStr };
}

export function fmtMoney(val: unknown): string {
  const num = Number(val || 0);
  return `ETB ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
