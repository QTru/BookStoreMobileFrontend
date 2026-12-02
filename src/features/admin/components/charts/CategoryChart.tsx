import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency } from '@/utils/formatCurrency';
import type { AdminStats } from '@/types/admin.types';
import { CATEGORY_COLORS, CHART, compactNumber } from './chartTheme';
import { ChartEmpty, ChartTooltip } from './ChartTooltip';

type Row = AdminStats['byCategory'][number];

/** Sales by top-level category (sub-categories included), one horizontal bar each, biggest first. */
export default function CategoryChart({ rows }: { rows: Row[] }) {
  if (rows.length === 0) return <ChartEmpty />;
  return (
    <div className="w-full" style={{ height: 40 + rows.length * 34 }} role="img" aria-label="Sales by category">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={CHART.grid} horizontal={false} />
          <XAxis
            type="number"
            tick={{ fill: CHART.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={compactNumber}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fill: CHART.axis, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            interval={0}
          />
          <Tooltip
            cursor={{ fill: 'rgb(31 41 55 / 0.04)' }}
            content={({ active, payload }) => {
              const r = active ? (payload?.[0]?.payload as Row | undefined) : undefined;
              if (!r) return null;
              return (
                <ChartTooltip
                  title={r.name}
                  rows={[
                    { label: 'Sales', value: formatCurrency(r.amount), color: CHART.revenue },
                    { label: 'Copies', value: r.quantity },
                  ]}
                />
              );
            }}
          />
          <Bar dataKey="amount" radius={[0, 3, 3, 0]} maxBarSize={22} isAnimationActive={false}>
            {rows.map((r, i) => (
              <Cell key={r.categoryId} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
