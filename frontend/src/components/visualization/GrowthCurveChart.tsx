'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
  Legend,
  TooltipProps,
} from 'recharts';
import type { SimulationOutput } from '@/types';

/** Internal data point format for Recharts */
interface ChartDataPoint {
  day: number;
  volume: number;
  cellCount?: number;
}

export interface GrowthCurveChartProps {
  output: SimulationOutput | null;
  currentDay: number;
  carryingCapacity?: number;
  treatmentStartDay?: number;
}

function formatVolume(volume: number): string {
  if (volume < 1) {
    return `${(volume * 1000).toFixed(1)} μm³`;
  } else if (volume < 1000) {
    return `${volume.toFixed(1)} mm³`;
  } else {
    return `${(volume / 1000).toFixed(2)} cm³`;
  }
}

function formatCellCount(count: number): string {
  if (count < 1000) {
    return count.toFixed(0);
  } else if (count < 1_000_000) {
    return `${(count / 1000).toFixed(1)}K`;
  } else if (count < 1_000_000_000) {
    return `${(count / 1_000_000).toFixed(2)}M`;
  } else {
    return `${(count / 1_000_000_000).toFixed(2)}B`;
  }
}

function CustomTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const dataPoint = payload[0].payload as ChartDataPoint;

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-lg p-3 shadow-xl">
      <p className="text-slate-400 text-xs font-medium mb-1">Day {label}</p>
      <p className="text-teal-400 font-semibold">
        Volume: {formatVolume(dataPoint.volume)}
      </p>
      {dataPoint.cellCount !== undefined && (
        <p className="text-slate-300 text-sm">
          Cells: {formatCellCount(dataPoint.cellCount)}
        </p>
      )}
    </div>
  );
}

export default function GrowthCurveChart({
  output,
  currentDay,
  carryingCapacity,
  treatmentStartDay,
}: GrowthCurveChartProps) {
  // Convert parallel arrays to chart data points with safety checks
  const chartData = useMemo(() => {
    if (!output) return [];

    // Validate array alignment - all arrays should have the same length
    const len = output.timePoints.length;
    if (output.volumes.length !== len || output.cellCounts.length !== len) {
      console.warn('GrowthCurveChart: Array length mismatch in simulation output');
    }

    return output.timePoints.map((day, i) => ({
      day,
      // Use nullish coalescing to handle potential out-of-bounds access
      volume: output.volumes[i] ?? 0,
      cellCount: output.cellCounts[i] ?? 0,
    }));
  }, [output]);

  const visibleData = useMemo(() => {
    return chartData.filter((point) => point.day <= currentDay);
  }, [chartData, currentDay]);

  const totalDays = chartData.length > 0
    ? chartData[chartData.length - 1].day
    : 100;

  const maxVolume = useMemo(() => {
    if (chartData.length === 0) return 100;
    const dataMax = Math.max(...chartData.map((d) => d.volume));
    const capacityMax = carryingCapacity || 0;
    return Math.max(dataMax, capacityMax) * 1.1;
  }, [chartData, carryingCapacity]);

  if (chartData.length === 0) {
    return (
      <div className="w-full h-full min-h-[300px] bg-slate-900 rounded-xl flex items-center justify-center">
        <p className="text-slate-500">No simulation data available</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full min-h-[300px] bg-slate-900 rounded-xl p-4">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={visibleData}
          margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />

          <XAxis
            dataKey="day"
            stroke="#94a3b8"
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            label={{
              value: 'Days',
              position: 'insideBottom',
              offset: -10,
              fill: '#94a3b8',
              fontSize: 12,
            }}
          />

          <YAxis
            stroke="#94a3b8"
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            axisLine={{ stroke: '#475569' }}
            tickLine={{ stroke: '#475569' }}
            domain={[0, maxVolume]}
            tickFormatter={(value) =>
              value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value.toFixed(0)
            }
            label={{
              value: 'Volume (mm³)',
              angle: -90,
              position: 'insideLeft',
              fill: '#94a3b8',
              fontSize: 12,
            }}
          />

          {treatmentStartDay !== undefined && (
            <ReferenceArea
              x1={treatmentStartDay}
              x2={totalDays}
              fill="#14b8a6"
              fillOpacity={0.1}
              stroke="#14b8a6"
              strokeOpacity={0.3}
              strokeDasharray="4 4"
            />
          )}

          {carryingCapacity && (
            <ReferenceLine
              y={carryingCapacity}
              stroke="#f59e0b"
              strokeDasharray="8 4"
              strokeWidth={1.5}
              label={{
                value: `K = ${formatVolume(carryingCapacity)}`,
                position: 'right',
                fill: '#f59e0b',
                fontSize: 11,
              }}
            />
          )}

          <ReferenceLine
            x={currentDay}
            stroke="#14b8a6"
            strokeDasharray="4 4"
            strokeWidth={2}
            label={{
              value: `Day ${Math.round(currentDay)}`,
              position: 'top',
              fill: '#14b8a6',
              fontSize: 11,
            }}
          />

          <Tooltip content={<CustomTooltip />} />

          <Legend
            wrapperStyle={{ paddingTop: '10px' }}
            formatter={(value) => (
              <span className="text-slate-300 text-sm">{value}</span>
            )}
          />

          <Line
            type="monotone"
            dataKey="volume"
            name="Tumor Volume"
            stroke="#14b8a6"
            strokeWidth={2}
            dot={false}
            activeDot={{
              r: 6,
              fill: '#14b8a6',
              stroke: '#0f172a',
              strokeWidth: 2,
            }}
            animationDuration={300}
            animationEasing="ease-out"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
