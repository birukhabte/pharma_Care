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
import { useTranslation } from '@/i18n';

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  const { t } = useTranslation();
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-modal p-3">
      <p className="text-xs font-semibold text-slate-700">{label}</p>
      <p className="text-sm font-bold text-teal-700 font-mono tabular-nums mt-1">
        {t('dashboard.topMedicines.unitsSold', { count: payload[0].value })}
      </p>
    </div>
  );
}

export default function TopMedicinesChart() {
  const [topMedicines, setTopMedicines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t } = useTranslation();

  useEffect(() => {
    loadTopMedicines();
  }, []);

  const loadTopMedicines = async () => {
    try {
      const data = await api.getTopMedicines();
      const medicines = data.topMedicines || data || [];
      setTopMedicines(medicines);
    } catch (error) {
      console.error('Failed to load top medicines:', error);
      setTopMedicines([]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="bg-white rounded-2xl border border-[#D4E3EB] p-5 shadow-xs h-full flex flex-col">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#1B4353]">{t('dashboard.topMedicines.title')}</h3>
        <p className="text-xs text-slate-400 mt-0.5">{t('dashboard.topMedicines.subtitle')}</p>
      </div>

      {loading ? (
        <div className="flex-1 min-h-[320px] flex items-center justify-center text-xs text-slate-400">
          {t('dashboard.topMedicines.loading')}
        </div>
      ) : topMedicines.length === 0 ? (
        <div className="flex-1 min-h-[320px] flex items-center justify-center text-xs text-slate-400">
          {t('dashboard.topMedicines.noData')}
        </div>
      ) : (
        <div className="flex-1 min-h-[320px]">
          <ResponsiveContainer width="100%" height={360}>
            <BarChart
              data={topMedicines}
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
                width={90}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F1F7FA' }} />
              <Bar dataKey="units" radius={[0, 8, 8, 0]}>
                {topMedicines.map((_, i) => (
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