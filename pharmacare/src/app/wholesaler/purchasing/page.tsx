'use client';

import React, { useEffect, useState } from 'react';
import { Package, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function WholesalerPurchasingPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [warehouses, setWarehouses] = useState<any[]>([]);

  const [supForm, setSupForm] = useState({ name: '', contactPerson: '', phone: '', email: '', supplierType: 'manufacturer' });
  const [poForm, setPoForm] = useState({ supplierId: '', warehouseId: '', wholesaleProductId: '', orderedQty: '100', purchasePrice: '10' });

  const loadAll = async () => {
    try {
      const [sRes, poRes, pRes, wRes] = await Promise.all([
        api.get('/wholesaler/suppliers'),
        api.get('/wholesaler/purchase-orders'),
        api.get('/wholesaler/catalog/products'),
        api.get('/wholesaler/inventory/warehouses'),
      ]);
      setSuppliers(sRes.suppliers || []);
      setPos(poRes.purchaseOrders || []);
      setProducts(pRes.products || []);
      setWarehouses(wRes.warehouses || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load purchasing data');
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/suppliers', supForm);
      toast.success('Supplier added');
      setSupForm({ name: '', contactPerson: '', phone: '', email: '', supplierType: 'manufacturer' });
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to add supplier');
    }
  };

  const createPO = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/wholesaler/purchase-orders', {
        supplierId: poForm.supplierId,
        warehouseId: poForm.warehouseId,
        items: [{
          wholesaleProductId: poForm.wholesaleProductId,
          orderedQty: Number(poForm.orderedQty),
          purchasePrice: Number(poForm.purchasePrice),
        }],
      });
      toast.success('Purchase Order created');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to create PO');
    }
  };

  const receivePO = async (po: any) => {
    const first = po.items?.[0];
    if (!first) return;
    const batchNumber = window.prompt('Enter Batch Number:', `B-${Date.now()}`);
    if (!batchNumber) return;
    const expiryDate = window.prompt('Enter Expiry Date (YYYY-MM-DD):', '2028-12-31');
    if (!expiryDate) return;
    const remaining = first.orderedQty - first.receivedQty;
    const qtyStr = window.prompt(`Enter quantity to receive (remaining ${remaining}):`, String(remaining));
    if (!qtyStr) return;

    try {
      await api.post(`/wholesaler/purchase-orders/${po._id}/receive`, {
        receivedItems: [{
          itemId: first._id,
          wholesaleProductId: first.wholesaleProductId,
          quantity: Number(qtyStr),
          batchNumber,
          expiryDate,
        }],
      });
      toast.success('PO items received into warehouse batch');
      loadAll();
    } catch (err: any) {
      toast.error(err?.message || 'Receive failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center gap-3">
        <Package className="text-[#0C4A6E]" size={24} />
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Purchasing & Suppliers</h1>
          <p className="text-sm text-slate-500">Manage pharmaceutical manufacturers/distributors and receive purchase orders into warehouse batches</p>
        </div>
      </div>

      <form onSubmit={createSupplier} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
        <input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} placeholder="Supplier Name *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} placeholder="Contact Person *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} placeholder="Phone *" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} placeholder="Email" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <select value={supForm.supplierType} onChange={(e) => setSupForm({ ...supForm, supplierType: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="manufacturer">Manufacturer</option>
          <option value="distributor">Distributor</option>
          <option value="importer">Importer</option>
        </select>
        <button type="submit" className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus size={15} /> Add Supplier
        </button>
      </form>

      <form onSubmit={createPO} className="bg-white rounded-2xl border border-[#D4E3EB] p-5 grid grid-cols-1 md:grid-cols-6 gap-3">
        <select required value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="">Select Supplier...</option>
          {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <select required value={poForm.warehouseId} onChange={(e) => setPoForm({ ...poForm, warehouseId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="">Target Warehouse...</option>
          {warehouses.map((w) => <option key={w._id} value={w._id}>{w.name}</option>)}
        </select>
        <select required value={poForm.wholesaleProductId} onChange={(e) => setPoForm({ ...poForm, wholesaleProductId: e.target.value })} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="">Select Product...</option>
          {products.map((p) => <option key={p._id} value={p._id}>{p.medicineId?.name} ({p.sku})</option>)}
        </select>
        <input required type="number" min={1} value={poForm.orderedQty} onChange={(e) => setPoForm({ ...poForm, orderedQty: e.target.value })} placeholder="Qty" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <input required type="number" step="0.01" value={poForm.purchasePrice} onChange={(e) => setPoForm({ ...poForm, purchasePrice: e.target.value })} placeholder="Unit Cost" className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold cursor-pointer">Create PO</button>
      </form>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600">
            <tr>
              <th className="text-left px-4 py-3">PO #</th>
              <th className="text-left px-4 py-3">Supplier</th>
              <th className="text-left px-4 py-3">Warehouse</th>
              <th className="text-right px-4 py-3">Total (ETB)</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-right px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pos.map((po) => (
              <tr key={po._id}>
                <td className="px-4 py-3 font-mono text-xs">{po.poNumber}</td>
                <td className="px-4 py-3">{po.supplierId?.name}</td>
                <td className="px-4 py-3">{po.warehouseId?.name}</td>
                <td className="px-4 py-3 text-right font-semibold">{Number(po.totalAmount).toLocaleString()}</td>
                <td className="px-4 py-3"><span className="px-2.5 py-0.5 rounded-full text-xs bg-slate-100">{po.status}</span></td>
                <td className="px-4 py-3 text-right">
                  {['ORDERED', 'PARTIALLY_RECEIVED'].includes(po.status) && (
                    <button onClick={() => receivePO(po)} className="px-3 py-1 rounded-lg bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">
                      Receive Stock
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

