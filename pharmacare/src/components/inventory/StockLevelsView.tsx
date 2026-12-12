'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Package,
  MapPin,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  Lock,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Eye,
  Search,
  Filter,
  RefreshCw,
} from 'lucide-react';

// Types
interface Batch {
  id: string;
  batchNumber: string;
  quantity: number;
  reserved: number;
  available: number;
  productionDate?: string;
  expiryDate?: string;
  status: 'good' | 'expiring' | 'expired' | 'quarantine';
}

interface ShelfLocation {
  id: string;
  code: string; // e.g., "A-12-3"
  name: string;
  quantity: number;
  reserved: number;
  available: number;
  batches: Batch[];
  minStock: number;
  maxStock: number;
}

interface Department {
  id: string;
  name: string; // e.g., "Prescription Drugs", "OTC", "Supplies"
  shelves: ShelfLocation[];
  totalQuantity: number;
  totalReserved: number;
  totalAvailable: number;
}

interface Branch {
  id: string;
  name: string;
  address: string;
  isMain: boolean;
  departments: Department[];
  totalQuantity: number;
  totalReserved: number;
  totalAvailable: number;
}

interface StockItem {
  id: string;
  name: string;
  sku: string;
  unit: string;
  branches: Branch[];
  globalOnHand: number;
  globalReserved: number;
  globalAvailable: number;
  minStock: number;
  maxStock: number;
  status: 'in-stock' | 'low-stock' | 'out-of-stock' | 'overstocked';
}

interface StockLevelsViewProps {
  itemId?: string;
  itemName?: string;
  viewMode?: 'single' | 'multi-branch';
}

export default function StockLevelsView({
  itemId,
  itemName,
  viewMode = 'single',
}: StockLevelsViewProps) {
  const [loading, setLoading] = useState(false);
  const [stockItem, setStockItem] = useState<StockItem | null>(null);
  const [expandedBranches, setExpandedBranches] = useState<Set<string>>(new Set());
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(new Set());
  const [expandedShelves, setExpandedShelves] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBranch, setFilterBranch] = useState('all');
  const [showReservedOnly, setShowReservedOnly] = useState(false);

  // Mock data - Replace with API call
  const mockStockItem: StockItem = {
    id: itemId || '1',
    name: itemName || 'Amoxicillin 500mg',
    sku: 'MED-001',
    unit: 'Capsules',
    globalOnHand: 2450,
    globalReserved: 150,
    globalAvailable: 2300,
    minStock: 500,
    maxStock: 3000,
    status: 'in-stock',
    branches: [
      {
        id: 'BR001',
        name: 'Main Branch',
        address: '123 Healthcare Avenue, Mumbai',
        isMain: true,
        totalQuantity: 1500,
        totalReserved: 100,
        totalAvailable: 1400,
        departments: [
          {
            id: 'DEP001',
            name: 'Prescription Drugs',
            totalQuantity: 1000,
            totalReserved: 80,
            totalAvailable: 920,
            shelves: [
              {
                id: 'SH001',
                code: 'A-12-3',
                name: 'Antibiotics Section',
                quantity: 600,
                reserved: 50,
                available: 550,
                minStock: 100,
                maxStock: 800,
                batches: [
                  {
                    id: 'BAT001',
                    batchNumber: 'AMX2024-001',
                    quantity: 350,
                    reserved: 30,
                    available: 320,
                    productionDate: '2024-01-15',
                    expiryDate: '2026-01-15',
                    status: 'good',
                  },
                  {
                    id: 'BAT002',
                    batchNumber: 'AMX2024-002',
                    quantity: 250,
                    reserved: 20,
                    available: 230,
                    productionDate: '2024-03-10',
                    expiryDate: '2026-03-10',
                    status: 'good',
                  },
                ],
              },
              {
                id: 'SH002',
                code: 'A-12-4',
                name: 'Antibiotics Overflow',
                quantity: 400,
                reserved: 30,
                available: 370,
                minStock: 50,
                maxStock: 500,
                batches: [
                  {
                    id: 'BAT003',
                    batchNumber: 'AMX2023-012',
                    quantity: 150,
                    reserved: 15,
                    available: 135,
                    productionDate: '2023-12-01',
                    expiryDate: '2025-05-01',
                    status: 'expiring',
                  },
                  {
                    id: 'BAT004',
                    batchNumber: 'AMX2024-003',
                    quantity: 250,
                    reserved: 15,
                    available: 235,
                    productionDate: '2024-04-20',
                    expiryDate: '2026-04-20',
                    status: 'good',
                  },
                ],
              },
            ],
          },
          {
            id: 'DEP002',
            name: 'OTC Section',
            totalQuantity: 500,
            totalReserved: 20,
            totalAvailable: 480,
            shelves: [
              {
                id: 'SH003',
                code: 'B-05-2',
                name: 'Common Antibiotics',
                quantity: 500,
                reserved: 20,
                available: 480,
                minStock: 100,
                maxStock: 600,
                batches: [
                  {
                    id: 'BAT005',
                    batchNumber: 'AMX2024-004',
                    quantity: 500,
                    reserved: 20,
                    available: 480,
                    productionDate: '2024-05-15',
                    expiryDate: '2026-05-15',
                    status: 'good',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'BR002',
        name: 'Downtown Branch',
        address: '456 Main Street, Mumbai',
        isMain: false,
        totalQuantity: 750,
        totalReserved: 40,
        totalAvailable: 710,
        departments: [
          {
            id: 'DEP003',
            name: 'Prescription Drugs',
            totalQuantity: 750,
            totalReserved: 40,
            totalAvailable: 710,
            shelves: [
              {
                id: 'SH004',
                code: 'C-08-1',
                name: 'Antibiotics',
                quantity: 750,
                reserved: 40,
                available: 710,
                minStock: 150,
                maxStock: 1000,
                batches: [
                  {
                    id: 'BAT006',
                    batchNumber: 'AMX2024-005',
                    quantity: 450,
                    reserved: 25,
                    available: 425,
                    productionDate: '2024-06-01',
                    expiryDate: '2026-06-01',
                    status: 'good',
                  },
                  {
                    id: 'BAT007',
                    batchNumber: 'AMX2024-006',
                    quantity: 300,
                    reserved: 15,
                    available: 285,
                    productionDate: '2024-07-10',
                    expiryDate: '2026-07-10',
                    status: 'good',
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'BR003',
        name: 'Airport Branch',
        address: '789 Airport Road, Mumbai',
        isMain: false,
        totalQuantity: 200,
        totalReserved: 10,
        totalAvailable: 190,
        departments: [
          {
            id: 'DEP004',
            name: 'OTC Section',
            totalQuantity: 200,
            totalReserved: 10,
            totalAvailable: 190,
            shelves: [
              {
                id: 'SH005',
                code: 'D-03-5',
                name: 'Common Medications',
                quantity: 200,
                reserved: 10,
                available: 190,
                minStock: 50,
                maxStock: 300,
                batches: [
                  {
                    id: 'BAT008',
                    batchNumber: 'AMX2024-007',
                    quantity: 200,
                    reserved: 10,
                    available: 190,
                    productionDate: '2024-08-05',
                    expiryDate: '2026-08-05',
                    status: 'good',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  useEffect(() => {
    // Load stock data
    setStockItem(mockStockItem);
    // Expand main branch by default
    setExpandedBranches(new Set(['BR001']));
  }, [itemId]);

  const toggleBranch = (branchId: string) => {
    setExpandedBranches((prev) => {
      const next = new Set(prev);
      if (next.has(branchId)) {
        next.delete(branchId);
      } else {
        next.add(branchId);
      }
      return next;
    });
  };

  const toggleDepartment = (deptId: string) => {
    setExpandedDepartments((prev) => {
      const next = new Set(prev);
      if (next.has(deptId)) {
        next.delete(deptId);
      } else {
        next.add(deptId);
      }
      return next;
    });
  };

  const toggleShelf = (shelfId: string) => {
    setExpandedShelves((prev) => {
      const next = new Set(prev);
      if (next.has(shelfId)) {
        next.delete(shelfId);
      } else {
        next.add(shelfId);
      }
      return next;
    });
  };

  const getBatchStatusColor = (status: Batch['status']) => {
    switch (status) {
      case 'good':
        return 'text-emerald-600 bg-emerald-50';
      case 'expiring':
        return 'text-amber-600 bg-amber-50';
      case 'expired':
        return 'text-red-600 bg-red-50';
      case 'quarantine':
        return 'text-purple-600 bg-purple-50';
      default:
        return 'text-slate-600 bg-slate-50';
    }
  };

  const getStockPercentage = (current: number, min: number, max: number) => {
    return Math.min((current / max) * 100, 100);
  };

  const getStockStatus = (available: number, min: number, max: number) => {
    if (available === 0) return { label: 'Out of Stock', color: 'text-red-600', icon: AlertTriangle };
    if (available < min) return { label: 'Low Stock', color: 'text-amber-600', icon: TrendingDown };
    if (available > max) return { label: 'Overstocked', color: 'text-blue-600', icon: TrendingUp };
    return { label: 'In Stock', color: 'text-emerald-600', icon: CheckCircle };
  };

  if (!stockItem) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="animate-spin text-slate-400" size={24} />
      </div>
    );
  }

  const globalStatus = getStockStatus(
    stockItem.globalAvailable,
    stockItem.minStock,
    stockItem.maxStock
  );

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="bg-gradient-to-br from-teal-50 to-teal-100/50 rounded-xl border border-teal-200 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{stockItem.name}</h2>
            <p className="text-sm text-slate-600 mt-1">
              SKU: {stockItem.sku} • Unit: {stockItem.unit}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <globalStatus.icon size={20} className={globalStatus.color} />
            <span className={`text-sm font-semibold ${globalStatus.color}`}>
              {globalStatus.label}
            </span>
          </div>
        </div>

        {/* Global Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg p-4 border border-slate-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-500 uppercase">On Hand</span>
              <Package size={16} className="text-slate-400" />
            </div>
            <div className="text-2xl font-bold text-slate-900">
              {stockItem.globalOnHand.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-slate-500">
              Across {stockItem.branches.length} branch{stockItem.branches.length > 1 ? 'es' : ''}
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-amber-200 bg-amber-50/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-amber-700 uppercase">Reserved</span>
              <Lock size={16} className="text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-700">
              {stockItem.globalReserved.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-amber-600">
              Held for transactions
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-emerald-200 bg-emerald-50/30">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-emerald-700 uppercase">Available</span>
              <CheckCircle size={16} className="text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-700">
              {stockItem.globalAvailable.toLocaleString()}
            </div>
            <div className="mt-2 text-xs text-emerald-600">
              Ready for sale
            </div>
          </div>
        </div>

        {/* Stock Level Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
            <span>Min: {stockItem.minStock}</span>
            <span>Current: {stockItem.globalAvailable}</span>
            <span>Max: {stockItem.maxStock}</span>
          </div>
          <div className="w-full h-3 bg-slate-200 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all ${
                stockItem.globalAvailable < stockItem.minStock
                  ? 'bg-amber-500'
                  : stockItem.globalAvailable > stockItem.maxStock
                    ? 'bg-blue-500'
                    : 'bg-emerald-500'
              }`}
              style={{
                width: `${getStockPercentage(
                  stockItem.globalAvailable,
                  stockItem.minStock,
                  stockItem.maxStock
                )}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 bg-white rounded-lg border border-slate-200 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by branch, shelf, or batch..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
        </div>
        <select
          value={filterBranch}
          onChange={(e) => setFilterBranch(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <option value="all">All Branches</option>
          {stockItem.branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={showReservedOnly}
            onChange={(e) => setShowReservedOnly(e.target.checked)}
            className="w-4 h-4 text-teal-600 border-slate-300 rounded focus:ring-teal-500"
          />
          <span className="text-slate-700">Show Reserved Only</span>
        </label>
      </div>

      {/* Branch Hierarchy */}
      <div className="space-y-4">
        {stockItem.branches
          .filter(
            (branch) =>
              filterBranch === 'all' || branch.id === filterBranch
          )
          .map((branch) => (
            <div key={branch.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              {/* Branch Header */}
              <button
                onClick={() => toggleBranch(branch.id)}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {expandedBranches.has(branch.id) ? (
                    <ChevronDown size={20} className="text-slate-400" />
                  ) : (
                    <ChevronRight size={20} className="text-slate-400" />
                  )}
                  <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center">
                    <Building2 size={20} className="text-teal-600" />
                  </div>
                  <div className="text-left">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold text-slate-900">{branch.name}</h3>
                      {branch.isMain && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded">
                          Main
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{branch.address}</p>
                  </div>
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <div className="text-right">
                    <div className="text-xs text-slate-500">On Hand</div>
                    <div className="font-bold text-slate-900">{branch.totalQuantity}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-amber-600">Reserved</div>
                    <div className="font-bold text-amber-700">{branch.totalReserved}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-emerald-600">Available</div>
                    <div className="font-bold text-emerald-700">{branch.totalAvailable}</div>
                  </div>
                </div>
              </button>

              {/* Departments */}
              {expandedBranches.has(branch.id) && (
                <div className="border-t border-slate-100 bg-slate-50/50">
                  {branch.departments.map((dept) => (
                    <div key={dept.id} className="border-b border-slate-100 last:border-b-0">
                      {/* Department Header */}
                      <button
                        onClick={() => toggleDepartment(dept.id)}
                        className="w-full flex items-center justify-between p-4 pl-14 hover:bg-slate-100/50 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {expandedDepartments.has(dept.id) ? (
                            <ChevronDown size={18} className="text-slate-400" />
                          ) : (
                            <ChevronRight size={18} className="text-slate-400" />
                          )}
                          <Package size={18} className="text-slate-500" />
                          <span className="text-sm font-semibold text-slate-800">{dept.name}</span>
                        </div>
                        <div className="flex items-center gap-6 text-sm">
                          <div className="text-right">
                            <div className="text-xs text-slate-500">On Hand</div>
                            <div className="font-semibold text-slate-800">{dept.totalQuantity}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-amber-600">Reserved</div>
                            <div className="font-semibold text-amber-700">{dept.totalReserved}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-emerald-600">Available</div>
                            <div className="font-semibold text-emerald-700">{dept.totalAvailable}</div>
                          </div>
                        </div>
                      </button>

                      {/* Shelves */}
                      {expandedDepartments.has(dept.id) && (
                        <div className="bg-white/50">
                          {dept.shelves.map((shelf) => {
                            const shelfStatus = getStockStatus(shelf.available, shelf.minStock, shelf.maxStock);
                            return (
                              <div key={shelf.id} className="border-t border-slate-100">
                                {/* Shelf Header */}
                                <button
                                  onClick={() => toggleShelf(shelf.id)}
                                  className="w-full flex items-center justify-between p-3 pl-24 hover:bg-slate-50 transition-colors"
                                >
                                  <div className="flex items-center gap-3">
                                    {expandedShelves.has(shelf.id) ? (
                                      <ChevronDown size={16} className="text-slate-400" />
                                    ) : (
                                      <ChevronRight size={16} className="text-slate-400" />
                                    )}
                                    <MapPin size={16} className="text-slate-400" />
                                    <div className="text-left">
                                      <div className="flex items-center gap-2">
                                        <span className="text-sm font-mono font-bold text-teal-700">{shelf.code}</span>
                                        <span className="text-xs text-slate-500">• {shelf.name}</span>
                                      </div>
                                      <div className="flex items-center gap-2 mt-0.5">
                                        <shelfStatus.icon size={12} className={shelfStatus.color} />
                                        <span className={`text-xs ${shelfStatus.color}`}>
                                          {shelfStatus.label}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-6 text-sm">
                                    <div className="text-right">
                                      <div className="text-xs text-slate-500">On Hand</div>
                                      <div className="font-semibold text-slate-700">{shelf.quantity}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-xs text-amber-600">Reserved</div>
                                      <div className="font-semibold text-amber-700">{shelf.reserved}</div>
                                    </div>
                                    <div className="text-right">
                                      <div className="text-xs text-emerald-600">Available</div>
                                      <div className="font-semibold text-emerald-700">{shelf.available}</div>
                                    </div>
                                  </div>
                                </button>

                                {/* Batches */}
                                {expandedShelves.has(shelf.id) && (
                                  <div className="bg-slate-50 px-6 py-3 pl-32 space-y-2">
                                    {shelf.batches.map((batch) => (
                                      <div
                                        key={batch.id}
                                        className="bg-white rounded-lg border border-slate-200 p-3 flex items-center justify-between"
                                      >
                                        <div className="flex items-center gap-3">
                                          <div className={`px-2 py-1 rounded text-xs font-medium ${getBatchStatusColor(batch.status)}`}>
                                            {batch.status.toUpperCase()}
                                          </div>
                                          <div>
                                            <div className="text-sm font-mono font-semibold text-slate-900">
                                              {batch.batchNumber}
                                            </div>
                                            <div className="text-xs text-slate-500 mt-0.5">
                                              Prod: {batch.productionDate ? new Date(batch.productionDate).toLocaleDateString() : 'N/A'} • 
                                              Exp: {batch.expiryDate ? new Date(batch.expiryDate).toLocaleDateString() : 'N/A'}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-4 text-sm">
                                          <div className="text-right">
                                            <div className="text-xs text-slate-500">Quantity</div>
                                            <div className="font-semibold text-slate-900">{batch.quantity}</div>
                                          </div>
                                          {batch.reserved > 0 && (
                                            <div className="text-right">
                                              <div className="text-xs text-amber-600">Reserved</div>
                                              <div className="font-semibold text-amber-700">{batch.reserved}</div>
                                            </div>
                                          )}
                                          <div className="text-right">
                                            <div className="text-xs text-emerald-600">Available</div>
                                            <div className="font-semibold text-emerald-700">{batch.available}</div>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
      </div>

      {/* Legend */}
      <div className="bg-slate-50 rounded-lg border border-slate-200 p-4">
        <h4 className="text-sm font-semibold text-slate-700 mb-3">Legend</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="font-semibold text-slate-900 mb-1">On Hand</div>
            <div className="text-slate-600">
              Total physical quantity including reserved items, quarantine, and pending transfers
            </div>
          </div>
          <div>
            <div className="font-semibold text-amber-700 mb-1">Reserved</div>
            <div className="text-slate-600">
              Items held for suspended sales, prescriptions, or transfer orders (not yet deducted)
            </div>
          </div>
          <div>
            <div className="font-semibold text-emerald-700 mb-1">Available</div>
            <div className="text-slate-600">
              On Hand minus Reserved. This is what's actually available for new sales
            </div>
          </div>
          <div>
            <div className="font-semibold text-slate-900 mb-1">Batch Status</div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Good</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                <span>Expiring Soon</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-red-500"></span>
                <span>Expired</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                <span>Quarantine</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
