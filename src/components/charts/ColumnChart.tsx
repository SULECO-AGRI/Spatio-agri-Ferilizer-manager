import type { MonthBucket } from "@/utils/months";
import { ChartEmpty, ChartFrame, niceScale } from "./ChartFrame";

interface ColumnChartProps {
  /** What the columns measure, for screen readers and the tooltip */
  title: string;
  data: MonthBucket[];
  format?: (value: number) => string;
  formatTick?: (value: number) => string;
  emptyText: string;
  height?: number;
}

/** Monthly columns for one measure. Hover or focus a column for the exact value. */
export function ColumnChart({
  title,
  data,
  format = String,
  formatTick = format,
  emptyText,
  height = 200,
}: ColumnChartProps) {
  const max = Math.max(...data.map((d) => d.value), 0);
  if (max === 0) return <ChartEmpty height={height}>{emptyText}</ChartEmpty>;

  const ticks = niceScale(max);
  const top = ticks[ticks.length - 1];

  return (
    <ChartFrame
      title={title}
      points={data}
      ticks={ticks}
      formatTick={formatTick}
      height={height}
      peakAt={(i) => data[i].value}
      describe={(i) => format(data[i].value)}
      tooltip={(i) => (
        <span className="block font-semibold text-[13px]">{format(data[i].value)}</span>
      )}
    >
      {(active) => (
        <div className="h-full flex">
          {data.map((d, i) => (
            <div key={d.key} className={"flex-1 flex items-end justify-center"}>
              <div
                className={`grow-up w-[56%] max-w-9 rounded-t-lg bg-emerald-600 transition-opacity duration-200 ${
                  active !== null && active !== i ? "opacity-35" : ""
                }`}
                style={{ height: `${(d.value / top) * 100}%`, animationDelay: `${i * 45}ms` }}
              />
            </div>
          ))}
        </div>
      )}
    </ChartFrame>
  );
}
