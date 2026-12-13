'use client';

import React, { useEffect, useState } from 'react';
import { ShoppingBag, Search, Plus, Trash2, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';

export default function PharmacyMarketplacePage() {
  const [wholesalers, setWholesalers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedWholesaler, setSelectedWholesaler] = useState('');
  const [cart, setCart] = useState<Record<string, { product: any; quantity: number }>>({});
  const [comparison, setComparison] = useState<any>(null);
  const [deliveryAddress, setDeliveryAddress] = useState('');

  const loadMarketplace = async () => {
    try {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (selectedWholesaler) qs.set('wholesalerId', selectedWholesaler);
      const [wRes, pRes] = await Promise.all([
        api.get('/marketplace/wholesalers'),
        api.get(`/marketplace/medicines${qs.toString() ? `?${qs}` : ''}`),
      ]);
      setWholesalers(wRes.wholesalers || []);
      setProducts(pRes.products || []);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load marketplace');
    }
  };

  useEffect(() => {
    loadMarketplace();
  }, [selectedWholesaler]);

  const compareMedicine = async (medicineId: string) => {
    try {
      const res = await api.get(`/marketplace/medicines/${medicineId}/compare`);
      setComparison(res);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to compare offers');
    }
  };

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev[product._id];
      const nextQty = existing ? existing.quantity + (product.moq || 1) : (product.moq || 1);
      return { ...prev, [product._id]: { product, quantity: nextQty } };
    });
    toast.success(`Added ${product.medicine?.name} to B2B cart`);
  };

  const placeOrders = async () => {
    const items = Object.values(cart);
    if (items.length === 0) return;

    // Group cart items by wholesalerId
    const byWholesaler: Record<string, Array<{ wholesaleProductId: string; quantity: number }>> = {};
    for (const entry of items) {
      const wid = String(entry.product.wholesalerId);
      if (!byWholesaler[wid]) byWholesaler[wid] = [];
      byWholesaler[wid].push({ wholesaleProductId: entry.product._id, quantity: entry.quantity });
    }

    try {
      for (const [wholesalerId, wItems] of Object.entries(byWholesaler)) {
        await api.post('/marketplace/orders', { wholesalerId, items: wItems, deliveryAddress });
      }
      toast.success('Bulk wholesale order(s) placed!');
      setCart({});
      loadMarketplace();
    } catch (err: any) {
      toast.error(err?.message || 'Order placement failed');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingBag className="text-[#0C4A6E]" size={24} />
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">Wholesale Marketplace</h1>
            <p className="text-sm text-slate-500">Browse approved pharmaceutical wholesalers, compare prices & MOQs, and place bulk orders</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#D4E3EB] p-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search medicines..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
        </div>
        <select value={selectedWholesaler} onChange={(e) => setSelectedWholesaler(e.target.value)} className="px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm bg-white">
          <option value="">All Approved Wholesalers ({wholesalers.length})</option>
          {wholesalers.map((w) => (
            <option key={w._id} value={w._id}>{w.businessName} ({w.city})</option>
          ))}
        </select>
        <button onClick={loadMarketplace} className="px-4 py-2 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold cursor-pointer">Search</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
          {products.map((p) => (
            <div key={p._id} className="bg-white rounded-2xl border border-[#D4E3EB] p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">{p.medicine?.name}</h3>
                    <p className="text-xs text-slate-500">{p.medicine?.genericName} · {p.medicine?.strength} · {p.medicine?.dosageForm}</p>
                  </div>
                  <span className="text-sm font-bold text-[#0C4A6E]">{p.wholesalePrice} ETB</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">
                  Wholesaler: <span className="font-semibold">{p.wholesalerName}</span> ({p.wholesalerCity})
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  MOQ: {p.moq} {p.unitOfMeasurement} · Stock: {p.availableQty}
                </p>
              </div>
              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <button onClick={() => compareMedicine(p.medicine?._id)} className="flex-1 px-3 py-1.5 rounded-xl border border-[#D4E3EB] text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Scale size={13} /> Compare
                </button>
                <button onClick={() => addToCart(p)} className="flex-1 px-3 py-1.5 rounded-xl bg-[#0C4A6E] text-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer">
                  <Plus size={13} /> Add to Cart
                </button>
              </div>
            </div>
          ))}
          {products.length === 0 && (
            <div className="md:col-span-2 bg-white rounded-2xl border border-[#D4E3EB] p-8 text-center text-sm text-slate-400">
              No wholesale products available matching your search.
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-4 h-fit">
          <h2 className="font-bold text-slate-900">B2B Bulk Cart ({Object.keys(cart).length})</h2>
          <div className="space-y-3">
            {Object.values(cart).map(({ product, quantity }) => (
              <div key={product._id} className="p-3 rounded-xl bg-slate-50 space-y-2 text-xs">
                <div className="flex justify-between font-semibold">
                  <span>{product.medicine?.name}</span>
                  <button onClick={() => setCart((c) => { const n = { ...c }; delete n[product._id]; return n; })} className="text-rose-600 cursor-pointer"><Trash2 size={14} /></button>
                </div>
                <p className="text-slate-500">{product.wholesalerName} · {product.wholesalePrice} ETB/unit</p>
                <input
                  type="number"
                  min={product.moq || 1}
                  max={product.availableQty}
                  value={quantity}
                  onChange={(e) => setCart((c) => ({ ...c, [product._id]: { product, quantity: Number(e.target.value) } }))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#D4E3EB] bg-white"
                />
              </div>
            ))}
          </div>
          <input value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)} placeholder="Delivery Address" className="w-full px-3 py-2 rounded-xl border border-[#D4E3EB] text-sm" />
          <button
            onClick={placeOrders}
            disabled={Object.keys(cart).length === 0}
            className="w-full py-2.5 rounded-xl bg-[#0C4A6E] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
          >
            Place Bulk Order
          </button>
        </div>
      </div>

      {comparison && (
        <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h2 className="font-bold text-slate-900">Price Comparison — {comparison.medicine?.name}</h2>
            <button onClick={() => setComparison(null)} className="text-xs text-slate-500 hover:underline cursor-pointer">Close</button>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-600">
              <tr>
                <th className="text-left px-3 py-2">Wholesaler</th>
                <th className="text-left px-3 py-2">Location</th>
                <th className="text-right px-3 py-2">Unit Price</th>
                <th className="text-right px-3 py-2">MOQ</th>
                <th className="text-right px-3 py-2">Stock</th>
                <th className="text-left px-3 py-2">Earliest Expiry</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(comparison.offers || []).map((o: any) => (
                <tr key={o.wholesaleProductId}>
                  <td className="px-3 py-2 font-semibold">{o.wholesalerName}</td>
                  <td className="px-3 py-2">{o.city}, {o.region}</td>
                  <td className="px-3 py-2 text-right font-bold text-[#0C4A6E]">{o.unitPrice} ETB</td>
                  <td className="px-3 py-2 text-right">{o.moq}</td>
                  <td className="px-3 py-2 text-right">{o.availableQty}</td>
                  <td className="px-3 py-2">{o.earliestExpiry ? new Date(o.earliestExpiry).toLocaleDateString() : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

