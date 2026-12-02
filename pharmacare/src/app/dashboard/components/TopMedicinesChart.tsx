'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { api } from '@/lib/api';

interface CategoryStockPoint {
  name: string;
  units: number;
  items: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; payload: CategoryStockPoint }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-modal p-3">
      <p className="text-xs font-semibold text-slate-700">{label}</p>
      <p className="text-sm font-bold text-[#1B4353] font-mono tabular-nums mt-1">
        {Number(point.units || 0).toLocaleString()} units in stock
      </p>
      <p className="text-[11px] text-slate-500 mt-0.5">
        {point.items} SKU{point.items === 1 ? '' : 's'}
      </p>
    </div>
  );
}

export default function TopMedicinesChart({
  initialCategories,
  externalLoading,
}: {
  initialCategories?: CategoryStockPoint[] | null;
  externalLoading?: boolean;
}) {
  const [categories, setCategories] = useState<CategoryStockPoint[]>(initialCategories ?? []);
  const [loading, setLoading] = useState(externalLoading ?? !initialCategories);
  const isControlled = initialCategories !== undefined || externalLoading !== undefined;

  useEffect(() => {
    if (isControlled) {
      if (initialCategories) {
        setCategories(initialCategories);
      }
      if (externalLoading !== undefined) {
        setLoading(externalLoading);
      }
      return;
    }
    loadInventoryByCategory();
  }, [isControlled, initialCategories, externalLoading]);

  const loadInventoryByCategory = async () => {
    try {
      const data = await api.getInventoryByCategory();
      setCategories(Array.isArray(data?.categories) ? data.categories : []);
    } catch (error) {
      console.error('Failed to load inventory by category:', error);
      setCategories([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#1B4353]">Inventory by Category</h3>
        <p className="text-xs text-slate-400 mt-0.5">Current stock units across medicines &amp; products</p>
      </div>

      {loading ? (
        <div className="flex-1 min-h-[320px] flex items-center justify-center text-xs text-slate-400">
          Loading category stock...
        </div>
      ) : categories.length === 0 ? (
        <div className="flex-1 min-h-[320px] flex items-center justify-center text-xs text-slate-400 text-center px-4">
          No inventory items in stock yet. Add medicines or products in Inventory to see category distribution.
        </div>
      ) : (
        <div className="flex-1 min-h-[320px]">
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={categories}
              layout="vertical"
              margin={{ top: 4, right: 18, left: 0, bottom: 4 }}
              barSize={14}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2EFF5" horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 10, fill: '#64748b' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 11, fill: '#475569' }}
                axisLine={false}
                tickLine={false}
                width={105}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F1F7FA' }} />
              <Bar dataKey="units" radius={[0, 8, 8, 0]}>
                {categories.map((_, i) => (
                  <Cell
                    key={`bar-cell-${i}`}
                    fill={i === 0 ? '#1B4353' : i < 3 ? '#4D7486' : '#7FA1B0'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
