'use client';

import React, { useEffect, useState } from 'react';
import { Warehouse, PackagePlus, ArrowLeftRight, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerInventoryPage() {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any>({});
  const [tab, setTab] = useState<'batches' | 'warehouses' | 'movements' | 'alerts'>('batches');

  const [whForm, setWhForm] = useState({ name: '', code: '', city: '', address: '' });
  const [rxForm, setRxForm] = useState({
    wholesaleProductId: '',
    warehouseId: '',
    batchNumber: '',
    expiryDate: '',
    quantity: '',
    purchasePrice: '',
    supplierName: '',
  });
  const [txForm, setTxForm] = useState({ sourceBatchId: '', targetWarehouseId: '', quantity: '' });

  const loadAll = async () => {
    try {
      const [whRes, prodRes, batchRes, movRes, alertRes] = await Promise.all([
        api.get('/wholesaler/inventory/warehouses'),
        api.get('/wholesaler/catalog/products'),
        api.get('/wholesaler/inventory/batches'),
        api.get('/wholesaler/inventory/movements'),
        api.get('/wholesaler/inventory/alerts'),
      ]);
      setWarehouses(whRes.warehouses || []);
      setProducts(prodRes.products || []);
      setBatches(batchRes.batches || []);
      setMovements(movRes.movements || []);
      setAlerts(alertRes || {});
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load inventory');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/inventory/warehouses', whForm);
      toast.success('Warehouse created');
      setWhForm({ name: '', code: '', city: '', address: '' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create warehouse');
    }
  };

  const receiveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/inventory/batches/receive', {
        ...rxForm,
        quantity: Number(rxForm.quantity),
        purchasePrice: Number(rxForm.purchasePrice),
      });
      toast.success('Stock batch received');
      setRxForm({ wholesaleProductId: '', warehouseId: '', batchNumber: '', expiryDate: '', quantity: '', purchasePrice: '', supplierName: '' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to receive batch');
    }
  };

  const transferBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/inventory/batches/transfer', {
        ...txForm,
        quantity: Number(txForm.quantity),
      });
      toast.success('Stock transferred between warehouses');
      setTxForm({ sourceBatchId: '', targetWarehouseId: '', quantity: '' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Transfer failed');
    }
  };

  const adjustBatch = async (id: string, type: 'damaged' | 'expired' | 'quarantined') => {
    const qtyStr = window.prompt(`Enter quantity to mark as ${type}:`, '1');
    if (!qtyStr) return;
    try {
      await api.post(`/wholesaler/inventory/batches/${id}/adjust`, {
        type,
        quantity: Number(qtyStr),
        reason: `Marked ${type} via inventory console`,
      });
      toast.success(`Batch updated (${type})`);
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Adjustment failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Warehouse className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Warehouse & Batch Inventory</h1>
            <p className="text-sm text-slate-500">Multi-warehouse stock, batch/expiry tracking, transfers, and stock movement audit trail</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(['batches', 'warehouses', 'movements', 'alerts'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize cursor-pointer ${tab === t ? 'bg-[#0C4A6E] text-white' : 'bg-white border border-[#D4E3EB]'}`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {tab === 'batches' && (
        <div className="space-y-6">
          <form onSubmit={receiveBatch} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2"><PackagePlus size={16} /> Receive Stock into Batch</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <select required value={rxForm.wholesaleProductId} onChange={(e) => setRxForm({ ...rxForm, wholesaleProductId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
                <option value="">Select Product...</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>{p.medicineId?.name} ({p.sku})</option>
                ))}
              </select>
              <select required value={rxForm.warehouseId} onChange={(e) => setRxForm({ ...rxForm, warehouseId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
                <option value="">Select Warehouse...</option>
                {warehouses.map((w) => (
                  <option key={w._id} value={w._id}>{w.name} ({w.code})</option>
                ))}
              </select>
              <input required value={rxForm.batchNumber} onChange={(e) => setRxForm({ ...rxForm, batchNumber: e.target.value })} placeholder="Batch Number *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required type="date" value={rxForm.expiryDate} onChange={(e) => setRxForm({ ...rxForm, expiryDate: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required type="number" min={1} value={rxForm.quantity} onChange={(e) => setRxForm({ ...rxForm, quantity: e.target.value })} placeholder="Quantity *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input required type="number" step="0.01" value={rxForm.purchasePrice} onChange={(e) => setRxForm({ ...rxForm, purchasePrice: e.target.value })} placeholder="Purchase Price *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <input value={rxForm.supplierName} onChange={(e) => setRxForm({ ...rxForm, supplierName: e.target.value })} placeholder="Supplier Name" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold cursor-pointer">Receive Stock</button>
            </div>
          </form>

          <form onSubmit={transferBatch} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
            <select required value={txForm.sourceBatchId} onChange={(e) => setTxForm({ ...txForm, sourceBatchId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
              <option value="">Select Source Batch...</option>
              {batches.filter((b) => b.availableQty > 0).map((b) => (
                <option key={b._id} value={b._id}>{b.wholesaleProductId?.medicineId?.name} · {b.batchNumber} ({b.warehouseId?.name}: {b.availableQty})</option>
              ))}
            </select>
            <select required value={txForm.targetWarehouseId} onChange={(e) => setTxForm({ ...txForm, targetWarehouseId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
              <option value="">Target Warehouse...</option>
              {warehouses.map((w) => (
                <option key={w._id} value={w._id}>{w.name} ({w.code})</option>
              ))}
            </select>
            <input required type="number" min={1} value={txForm.quantity} onChange={(e) => setTxForm({ ...txForm, quantity: e.target.value })} placeholder="Transfer Qty" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              <ArrowLeftRight size={15} /> Transfer Stock
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-3">Medicine</th>
                  <th className="text-left px-4 py-3">Warehouse</th>
                  <th className="text-left px-4 py-3">Batch #</th>
                  <th className="text-left px-4 py-3">Expiry</th>
                  <th className="text-right px-4 py-3">Available</th>
                  <th className="text-right px-4 py-3">Reserved</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {batches.map((b) => (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-medium">{b.wholesaleProductId?.medicineId?.name || b.wholesaleProductId?.sku}</td>
                    <td className="px-4 py-3">{b.warehouseId?.name}</td>
                    <td className="px-4 py-3 font-mono text-xs">{b.batchNumber}</td>
                    <td className="px-4 py-3">{new Date(b.expiryDate).toLocaleDateString()}</td>
                    <td className="px-4 py-3 text-right font-semibold">{b.availableQty}</td>
                    <td className="px-4 py-3 text-right">{b.reservedQty}</td>
                    <td className="px-4 py-3"><span className="px-2 py-0.5 rounded-full text-xs bg-slate-100">{b.status}</span></td>
                    <td className="px-4 py-3 text-right space-x-2 text-xs">
                      <button onClick={() => adjustBatch(b._id, 'damaged')} className="text-amber-700 hover:underline cursor-pointer">Damaged</button>
                      <button onClick={() => adjustBatch(b._id, 'quarantined')} className="text-rose-700 hover:underline cursor-pointer">Quarantine</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'warehouses' && (
        <div className="space-y-4">
          <form onSubmit={createWarehouse} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-5 gap-3">
            <input required value={whForm.name} onChange={(e) => setWhForm({ ...whForm, name: e.target.value })} placeholder="Warehouse Name *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <input required value={whForm.code} onChange={(e) => setWhForm({ ...whForm, code: e.target.value })} placeholder="Code (e.g. WH-ADD-01) *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <input value={whForm.city} onChange={(e) => setWhForm({ ...whForm, city: e.target.value })} placeholder="City" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <input value={whForm.address} onChange={(e) => setWhForm({ ...whForm, address: e.target.value })} placeholder="Address" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold cursor-pointer">Create Warehouse</button>
          </form>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {warehouses.map((w) => (
              <div key={w._id} className="bg-white rounded-2xl border border-[#D4E3EB] p-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-slate-900">{w.name}</h3>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100">{w.code}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{w.city} · {w.address}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'movements' && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
              <tr>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Product</th>
                <th className="text-left px-4 py-3">Warehouse</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="text-right px-4 py-3">Qty</th>
                <th className="text-left px-4 py-3">Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.map((m) => (
                <tr key={m._id}>
                  <td className="px-4 py-3 text-xs">{new Date(m.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3 font-medium">{m.wholesaleProductId?.medicineId?.name || m.wholesaleProductId?.sku}</td>
                  <td className="px-4 py-3">{m.warehouseId?.name}</td>
                  <td className="px-4 py-3 text-xs uppercase">{m.type}</td>
                  <td className="px-4 py-3 text-right font-semibold">{m.quantity}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{m.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'alerts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
            <h3 className="font-bold text-amber-800 flex items-center gap-2 mb-3"><AlertTriangle size={16} /> Low / Out of Stock</h3>
            <div className="space-y-2 text-sm">
              {[...(alerts.outOfStock || []), ...(alerts.lowStock || [])].map((p: any) => (
                <div key={p._id} className="flex justify-between p-2 rounded-xl bg-amber-50">
                  <span>{p.medicineId?.name || p.sku}</span>
                  <span className="font-bold">{p.availableQty}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5">
            <h3 className="font-bold text-rose-800 flex items-center gap-2 mb-3"><AlertTriangle size={16} /> Expiring / Expired</h3>
            <div className="space-y-2 text-sm">
              {[...(alerts.expired || []), ...(alerts.expiringSoon || [])].map((b: any) => (
                <div key={b._id} className="flex justify-between p-2 rounded-xl bg-rose-50">
                  <span>{b.medicineId?.name} ({b.batchNumber})</span>
                  <span className="font-bold">{new Date(b.expiryDate).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

