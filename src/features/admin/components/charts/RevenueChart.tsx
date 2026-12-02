import { useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '@/utils/formatCurrency';
import { pointLabel, pointTitle } from '@/features/admin/dashboard/period';
import type { StatsBucket, StatsPoint } from '@/types/admin.types';
import { CHART, compactNumber } from './chartTheme';
import { ChartEmpty, ChartTooltip } from './ChartTooltip';

type Metric = 'revenue' | 'profit';

const METRICS: { key: Metric; label: string; color: string }[] = [
  { key: 'revenue', label: 'Revenue', color: CHART.revenue },
  { key: 'profit', label: 'Gross profit', color: CHART.profit },
];

/**
 * Money over time as a line (revenue or gross profit, switchable) with the number of orders placed as bars
 * behind it on a second axis.
 */
export default function RevenueChart({ points, bucket }: { points: StatsPoint[]; bucket: StatsBucket }) {
  const [metric, setMetric] = useState<Metric>('revenue');
  const active = METRICS.find((m) => m.key === metric)!;
  const empty = points.every((p) => p.revenue === 0 && p.profit === 0 && p.orders === 0);
  const data = points.map((p) => ({ ...p, label: pointLabel(p.at, bucket) }));

  return (
    <div>
      <div role="radiogroup" aria-label="Metric" className="mb-3 flex gap-1.5">
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            role="radio"
            aria-checked={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ring-1 transition-colors ${
              metric === m.key ? 'bg-forest/5 ring-forest/40' : 'text-charcoal/60 ring-charcoal/10 hover:bg-charcoal/5'
            }`}
          >
            <span className="size-2.5 rounded-full" style={{ backgroundColor: m.color }} aria-hidden="true" />
            {m.label}
          </button>
        ))}
        <span className="ml-auto flex items-center gap-1.5 text-sm text-charcoal/60">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: CHART.orders }} aria-hidden="true" />
          Orders placed
        </span>
      </div>
      {empty ? (
        <ChartEmpty />
      ) : (
        <div className="h-72 w-full" role="img" aria-label={`${active.label} and orders over time`}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={CHART.grid} vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: CHART.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={{ stroke: CHART.grid }}
                minTickGap={24}
              />
              <YAxis
                yAxisId="money"
                tick={{ fill: CHART.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={compactNumber}
              />
              <YAxis
                yAxisId="orders"
                orientation="right"
                allowDecimals={false}
                tick={{ fill: CHART.axis, fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <Tooltip
                cursor={{ fill: 'rgb(31 41 55 / 0.04)' }}
                content={({ active: on, payload }) => {
                  const p = on ? (payload?.[0]?.payload as StatsPoint | undefined) : undefined;
                  if (!p) return null;
                  return (
                    <ChartTooltip
                      title={pointTitle(p.at, bucket)}
                      rows={[
                        { label: active.label, value: formatCurrency(p[metric]), color: active.color },
                        { label: 'Orders placed', value: p.orders, color: CHART.orders },
                      ]}
                    />
                  );
                }}
              />
              <Bar
                yAxisId="orders"
                dataKey="orders"
                fill={CHART.orders}
                fillOpacity={0.35}
                radius={[3, 3, 0, 0]}
                maxBarSize={24}
                isAnimationActive={false}
              />
              <Line
                yAxisId="money"
                dataKey={metric}
                stroke={active.color}
                strokeWidth={2.5}
                dot={data.length <= 31 ? { r: 3, fill: active.color } : false}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
