import { useId } from "react";
import type { MonthBucket } from "@/utils/months";
import { curvePath } from "./curve";
import { ChartEmpty, ChartFrame, niceScale } from "./ChartFrame";

export interface LineSeries {
  label: string;
  /** A CSS colour */
  color: string;
  data: MonthBucket[];
}

interface LineChartProps {
  title: string;
  /** Every series covers the same months */
  series: LineSeries[];
  emptyText: string;
  height?: number;
}

/** Monthly counts for a few series on one axis, with a legend. */
export function LineChart({ title, series, emptyText, height = 200 }: LineChartProps) {
  const id = useId();
  const points = series[0]?.data ?? [];
  const max = Math.max(...series.flatMap((s) => s.data.map((d) => d.value)), 0);
  if (max === 0) return <ChartEmpty height={height}>{emptyText}</ChartEmpty>;

  const ticks = niceScale(max);
  const top = ticks[ticks.length - 1];
  const legendHeight = 28;
  const x = (i: number) => ((i + 0.5) / points.length) * 100;
  const y = (value: number) => 100 - (value / top) * 100;

  return (
    <div>
      <ul className="flex gap-4 text-[13px] text-slate-700" style={{ height: legendHeight }}>
        {series.map((s) => (
          <li key={s.label} className="flex items-center gap-1.5 h-5">
            <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
            {s.label}
          </li>
        ))}
      </ul>
      <ChartFrame
        title={title}
        points={points}
        ticks={ticks}
        formatTick={String}
        height={height - legendHeight}
        peakAt={(i) => Math.max(...series.map((s) => s.data[i].value))}
        describe={(i) => series.map((s) => `${s.label} ${s.data[i].value}`).join(", ")}
        tooltip={(i) =>
          series.map((s) => (
            <span key={s.label} className="block text-[13px]">
              <span className="font-semibold">{s.data[i].value}</span> {s.label.toLowerCase()}
            </span>
          ))
        }
      >
        {(active) => (
          <>
            {active !== null && (
              <div
                className="absolute inset-y-0 border-l border-slate-300"
                style={{ left: `${x(active)}%` }}
              />
            )}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 reveal-right w-full h-full overflow-visible"
              aria-hidden="true"
            >
              {series.map((s, n) => {
                const line = curvePath(s.data.map((d, i) => [x(i), y(d.value)]));
                return (
                  <g key={s.label}>
                    <linearGradient id={`${id}${n}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor={s.color} stopOpacity="0.16" />
                      <stop offset="1" stopColor={s.color} stopOpacity="0" />
                    </linearGradient>
                    <path
                      d={`${line} L${x(s.data.length - 1)},100 L${x(0)},100 Z`}
                      fill={`url(#${id}${n})`}
                    />
                    <path
                      d={line}
                      fill="none"
                      stroke={s.color}
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>
            {/* Dots are HTML so the stretched drawing does not squash them */}
            {series.map((s) =>
              s.data.map((d, i) => (
                <span
                  key={`${s.label}-${d.key}`}
                  className={`late-fade absolute w-2.5 h-2.5 -ml-[5px] -mt-[5px] rounded-full ring-2 ring-white transition duration-200 ${
                    active === i || (active === null && i === s.data.length - 1)
                      ? "opacity-100 scale-100"
                      : "opacity-0 scale-50"
                  }`}
                  style={{ left: `${x(i)}%`, top: `${y(d.value)}%`, background: s.color }}
                />
              )),
            )}
          </>
        )}
      </ChartFrame>
    </div>
  );
}
