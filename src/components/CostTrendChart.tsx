'use client';

import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface CostSnapshot {
  usageDate: string;
  amountUsd: number;
}

interface CostTrendChartProps {
  data: CostSnapshot[];
}

export default function CostTrendChart({ data }: CostTrendChartProps) {
  // Aggregate data by date
  const aggregatedByDate = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const item of data) {
      const current = map.get(item.usageDate) || 0;
      map.set(item.usageDate, current + item.amountUsd);
    }
    return Array.from(map.entries())
      .map(([date, total]) => ({
        date: date.slice(5), // MM-DD
        fullDate: date,
        total: Math.round(total * 100) / 100,
      }))
      .sort((a, b) => a.fullDate.localeCompare(b.fullDate));
  }, [data]);

  if (!aggregatedByDate.length) {
    return (
      <div className="h-72 flex items-center justify-center text-gray-500 text-sm">
        No cost trend history available yet.
      </div>
    );
  }

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={aggregatedByDate} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#6b7280"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#6b7280"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => `$${value}`}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload;
                return (
                  <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 shadow-xl text-xs">
                    <p className="text-gray-400 mb-1">{item.fullDate}</p>
                    <p className="text-base font-bold text-white">
                      ${item.total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="total"
            stroke="#3b82f6"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#colorCost)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
