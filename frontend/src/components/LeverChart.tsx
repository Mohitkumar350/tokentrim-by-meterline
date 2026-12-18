import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatUsd } from '../lib/format';

interface LeverChartProps {
  downgrade: number;
  caching: number;
  batch: number;
  routing: number;
  committedCapacity?: number;
  showCommitted?: boolean;
}

export function LeverChart({
  downgrade,
  caching,
  batch,
  routing,
  committedCapacity = 0,
  showCommitted = false,
}: LeverChartProps) {
  const data = [
    { name: 'Model Downgrade', savings: downgrade, color: '#0d9488' },
    { name: 'Prompt Caching', savings: caching, color: '#059669' },
    { name: 'Batch Pricing', savings: batch, color: '#0284c7' },
    { name: 'Smart Routing', savings: routing, color: '#6366f1' },
  ];

  if (showCommitted && committedCapacity > 0) {
    data.push({
      name: 'Meterline (20%*)',
      savings: committedCapacity,
      color: '#0f172a',
    });
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 12, fill: '#475569' }}
            axisLine={{ stroke: '#cbd5e1' }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v: number) => formatUsd(v, true)}
            tick={{ fontSize: 12, fill: '#64748b' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => [formatUsd(Number(value ?? 0)) + '/mo', 'Monthly Savings']}
            contentStyle={{
              borderRadius: '12px',
              borderColor: '#e2e8f0',
              boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              fontSize: '13px',
            }}
          />
          <Bar dataKey="savings" radius={[8, 8, 0, 0]} maxBarSize={64}>
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
