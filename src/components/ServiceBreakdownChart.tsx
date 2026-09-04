'use client';

import React from 'react';

interface ServiceSpend {
  serviceName: string;
  amountUsd: number;
}

interface ServiceBreakdownChartProps {
  data: {
    serviceName: string;
    amountUsd: number;
  }[];
}

export default function ServiceBreakdownChart({ data }: ServiceBreakdownChartProps) {
  // Aggregate by service name
  const aggregated = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const item of data) {
      const current = map.get(item.serviceName) || 0;
      map.set(item.serviceName, current + item.amountUsd);
    }

    const list = Array.from(map.entries())
      .map(([serviceName, amountUsd]) => ({
        serviceName,
        amountUsd: Math.round(amountUsd * 100) / 100,
      }))
      .sort((a, b) => b.amountUsd - a.amountUsd);

    const total = list.reduce((acc, curr) => acc + curr.amountUsd, 0);

    return {
      total,
      services: list.slice(0, 8), // Top 8 services
    };
  }, [data]);

  if (!aggregated.services.length) {
    return (
      <div className="h-72 flex items-center justify-center text-gray-500 text-sm">
        No service breakdown data available.
      </div>
    );
  }

  // Friendly short names for AWS services
  const shortenServiceName = (name: string) => {
    return name
      .replace('Amazon Elastic Compute Cloud - Compute', 'Amazon EC2')
      .replace('Amazon Relational Database Service', 'Amazon RDS')
      .replace('Amazon Simple Storage Service', 'Amazon S3')
      .replace('Amazon Elastic Load Balancing', 'Elastic Load Balancing')
      .replace('Amazon Virtual Private Cloud', 'Amazon VPC / NAT')
      .replace('Amazon Elastic Kubernetes Service', 'Amazon EKS');
  };

  const getServiceColor = (index: number) => {
    const colors = [
      'bg-blue-500',
      'bg-indigo-500',
      'bg-emerald-500',
      'bg-amber-500',
      'bg-purple-500',
      'bg-rose-500',
      'bg-cyan-500',
      'bg-gray-500',
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="space-y-3.5">
      {aggregated.services.map((item, idx) => {
        const percentage = aggregated.total > 0 ? (item.amountUsd / aggregated.total) * 100 : 0;
        return (
          <div key={item.serviceName} className="group">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-gray-300 font-medium truncate max-w-[240px] group-hover:text-white transition-colors">
                {shortenServiceName(item.serviceName)}
              </span>
              <div className="flex items-center space-x-2">
                <span className="text-gray-400 font-mono">
                  ${item.amountUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-gray-500 w-12 text-right">
                  {percentage.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="w-full bg-gray-800/80 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${getServiceColor(idx)}`}
                style={{ width: `${Math.max(percentage, 2)}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
