'use client';

import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface PieEntry {
  name: string;
  value: number;
  color: string;
}

export default function InventoryPieChart({ pieData }: { pieData: PieEntry[] }) {
  return (
    <ResponsiveContainer width="100%" height={144}>
      <PieChart>
        <Pie
          data={pieData}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={58}
          strokeWidth={2}
          stroke="#ffffff"
          isAnimationActive={false}
        >
          {pieData.map((entry, idx) => (
            <Cell key={idx} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip />
      </PieChart>
    </ResponsiveContainer>
  );
}

