import { useState, type ReactNode } from "react";
import { CountUp } from "@/components/common/CountUp";
import { ChartEmpty } from "./ChartFrame";

export interface DonutSlice {
  key: string;
  label: string;
  value: number;
  /** A CSS colour */
  color: string;
}

interface DonutChartProps {
  title: string;
  slices: DonutSlice[];
  /** Small text under the total in the middle */
  totalLabel: ReactNode;
  emptyText: string;
  height?: number;
  onSelect?: (key: string) => void;
}

const RADIUS = 40;
const LENGTH = 2 * Math.PI * RADIUS;

/** Parts of a whole. Every slice is also named and counted in the list beside it. */
export function DonutChart({
  title,
  slices,
  totalLabel,
  emptyText,
  height = 200,
  onSelect,
}: DonutChartProps) {
  const [active, setActive] = useState<string | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  if (total === 0) return <ChartEmpty height={height}>{emptyText}</ChartEmpty>;

  const visible = slices.filter((s) => s.value > 0);
  const gap = visible.length > 1 ? 1.4 : 0;
  let start = 0;

  return (
    <figure
      aria-label={title}
      className="flex items-center gap-3"
      style={{ minHeight: height + 28 }}
    >
      <div className="relative w-32 shrink-0">
        <svg
          viewBox="0 0 100 100"
          className="block -rotate-90 animate-in fade-in spin-in-[-60deg] duration-700 ease-out"
          aria-hidden="true"
        >
          {visible.map((s) => {
            const length = (s.value / total) * LENGTH;
            const offset = start;
            start += length;
            return (
              <circle
                key={s.key}
                cx="50"
                cy="50"
                r={RADIUS}
                fill="none"
                stroke={s.color}
                strokeWidth={active === s.key ? 13 : 10}
                strokeDasharray={`${Math.max(length - gap, 0.6)} ${LENGTH}`}
                strokeDashoffset={-offset}
                className="transition-all duration-300"
                opacity={active && active !== s.key ? 0.35 : 1}
                onMouseEnter={() => setActive(s.key)}
                onMouseLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <span className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            <CountUp value={total} />
          </span>
          <span className="text-xs text-slate-500">{totalLabel}</span>
        </div>
      </div>
      <ul className="flex-1 min-w-0 text-[13px]">
        {slices.map((s) => (
          <li key={s.key}>
            <button
              type="button"
              onClick={() => onSelect?.(s.key)}
              onMouseEnter={() => setActive(s.key)}
              onMouseLeave={() => setActive(null)}
              className={`w-full flex items-center gap-1.5 px-1.5 py-1.5 rounded-lg text-left transition-colors ${active === s.key ? "bg-slate-100" : ""}`}
            >
              <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.color }} />
              <span className="flex-1 break-words text-slate-700">{s.label}</span>
              <span className="font-medium text-slate-900 tabular-nums">{s.value}</span>
              <span className="w-8 text-right text-slate-500 tabular-nums">
                {Math.round((s.value / total) * 100)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </figure>
  );
}
