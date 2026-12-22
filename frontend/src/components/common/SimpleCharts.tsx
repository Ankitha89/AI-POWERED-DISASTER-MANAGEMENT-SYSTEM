import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  primary: number;
  secondary?: number;
  primaryLabel?: string;
  secondaryLabel?: string;
}

interface GroupedBarChartProps {
  data: BarDatum[];
  primaryName: string;
  secondaryName?: string;
  unit?: string;
}

export const GroupedBarChart: React.FC<GroupedBarChartProps> = ({
  data,
  primaryName,
  secondaryName,
  unit = '',
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0])
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A6282]">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-3 rounded-sm bg-[#0B1F3A]" aria-hidden="true" />
            <span>{primaryName}</span>
          </span>
          {secondaryName && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-[#3B82F6]" aria-hidden="true" />
              <span>{secondaryName}</span>
            </span>
          )}
        </div>
        {hoveredIdx !== null && data[hoveredIdx] && (
          <div className="font-mono text-xs text-[#0B1F3A] tabular-nums">
            {data[hoveredIdx].label}: {data[hoveredIdx].primary.toLocaleString()} {unit}
            {secondaryName && data[hoveredIdx].secondary !== undefined
              ? ` · ${data[hoveredIdx].secondary?.toLocaleString()} ${unit}`
              : ''}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3">
        {data.map((item, idx) => {
          const pWidth = Math.max(3, Math.round((item.primary / maxVal) * 100));
          const sWidth =
            item.secondary !== undefined
              ? Math.max(3, Math.round((item.secondary / maxVal) * 100))
              : 0;

          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="group py-1"
            >
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#0B1F3A] truncate pr-3">{item.label}</span>
                <span className="font-mono text-[#4A6282] tabular-nums shrink-0">
                  {item.primary.toLocaleString()}
                  {item.secondary !== undefined ? ` / ${item.secondary.toLocaleString()}` : ''}{' '}
                  {unit}
                </span>
              </div>
              <div className="space-y-1">
                <div className="h-2.5 w-full bg-[#EBF3FB] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-[#0B1F3A] rounded-sm transition-all duration-200 group-hover:bg-[#163661]"
                    style={{ width: `${pWidth}%` }}
                  />
                </div>
                {item.secondary !== undefined && (
                  <div className="h-2 w-full bg-[#EBF3FB] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#3B82F6] rounded-sm transition-all duration-200 group-hover:bg-[#2563EB]"
                      style={{ width: `${sWidth}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface TrendSeriesChartProps {
  labels: string[];
  seriesA: { name: string; values: number[] };
  seriesB?: { name: string; values: number[] };
}

export const TrendLineChart: React.FC<TrendSeriesChartProps> = ({
  labels,
  seriesA,
  seriesB,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(labels.length - 1);
  const width = 560;
  const height = 190;
  const padX = 28;
  const padY = 20;

  const allVals = [...seriesA.values, ...(seriesB ? seriesB.values : [])];
  const maxVal = Math.max(10, ...allVals);

  const toPoints = (vals: number[]) =>
    vals.map((val, i) => {
      const x = padX + (i * (width - padX * 2)) / Math.max(1, vals.length - 1);
      const y = height - padY - (val / maxVal) * (height - padY * 2);
      return { x, y, val };
    });

  const ptsA = toPoints(seriesA.values);
  const ptsB = seriesB ? toPoints(seriesB.values) : [];

  const pathD = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-5 text-[#4A6282]">
          <span className="inline-flex items-center gap-2">
            <span className="w-3 h-0.5 bg-[#0B1F3A]" aria-hidden="true" />
            <span>{seriesA.name}</span>
          </span>
          {seriesB && (
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-0.5 bg-[#0284C7]" aria-hidden="true" />
              <span>{seriesB.name}</span>
            </span>
          )}
        </div>
        <div className="font-mono text-xs text-[#0B1F3A] tabular-nums">
          {labels[activeIndex]} · {seriesA.name}: {seriesA.values[activeIndex].toLocaleString()}
          {seriesB ? ` · ${seriesB.name}: ${seriesB.values[activeIndex].toLocaleString()}` : ''}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-48 overflow-visible"
        role="img"
        aria-label="Operational response trend chart"
      >
        {[0.25, 0.5, 0.75, 1].map((step) => {
          const y = height - padY - step * (height - padY * 2);
          return (
            <line
              key={step}
              x1={padX}
              y1={y}
              x2={width - padX}
              y2={y}
              stroke="#E2ECF7"
              strokeDasharray="3 3"
            />
          );
        })}

        <path
          d={`${pathD(ptsA)} L ${ptsA[ptsA.length - 1].x} ${height - padY} L ${ptsA[0].x} ${height - padY} Z`}
          fill="#DBEAFE"
          opacity="0.45"
        />
        <path d={pathD(ptsA)} fill="none" stroke="#0B1F3A" strokeWidth="2.5" />

        {seriesB && ptsB.length > 0 && (
          <path d={pathD(ptsB)} fill="none" stroke="#0284C7" strokeWidth="2.2" strokeDasharray="5 3" />
        )}

        {ptsA.map((p, i) => (
          <g
            key={labels[i]}
            className="cursor-pointer"
            onMouseEnter={() => setActiveIndex(i)}
            onClick={() => setActiveIndex(i)}
          >
            <circle
              cx={p.x}
              cy={p.y}
              r={activeIndex === i ? 5 : 3.5}
              fill={activeIndex === i ? '#2563EB' : '#0B1F3A'}
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            {ptsB[i] && (
              <circle
                cx={ptsB[i].x}
                cy={ptsB[i].y}
                r={activeIndex === i ? 4.5 : 3}
                fill="#0284C7"
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            )}
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-[#5B7290] text-[10px] font-mono"
            >
              {labels[i]}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};
