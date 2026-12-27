import { useState, type ReactNode } from "react";

/** Round axis maximum with 2 to 4 even steps */
export function niceScale(max: number): number[] {
  if (max <= 0) return [0, 1];
  const rough = max / 3;
  const pow = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max([1, 2, 2.5, 5, 10].find((m) => m * pow >= rough)! * pow, max < 4 ? 1 : 0);
  const top = Math.ceil(max / step);
  return Array.from({ length: top + 1 }, (_, i) => i * step);
}

interface ChartFrameProps {
  title: string;
  points: Array<{ key: string; label: string; title: string }>;
  ticks: number[];
  formatTick: (value: number) => string;
  height: number;
  /** Highest value at a point; the tooltip sits just above it */
  peakAt: (index: number) => number;
  /** Spoken text for a point, without its title */
  describe: (index: number) => string;
  tooltip: (index: number) => ReactNode;
  /** Draws the marks. Gets the hovered or focused point. */
  children: (active: number | null) => ReactNode;
}

/** Axis, grid, month labels and tooltip shared by the monthly charts. */
export function ChartFrame({
  title,
  points,
  ticks,
  formatTick,
  height,
  peakAt,
  describe,
  tooltip,
  children,
}: ChartFrameProps) {
  const [active, setActive] = useState<number | null>(null);
  const top = ticks[ticks.length - 1];
  const last = points.length - 1;

  return (
    <figure aria-label={title} className="flex gap-3 text-xs text-slate-500">
      <div className="relative shrink-0 tabular-nums" style={{ height }} aria-hidden="true">
        {/* Invisible copy of the widest label reserves the axis width */}
        <span className="invisible">{formatTick(top)}</span>
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute right-0 translate-y-1/2 whitespace-nowrap"
            style={{ bottom: `${(tick / top) * 100}%` }}
          >
            {formatTick(tick)}
          </span>
        ))}
      </div>
      <div className="flex-1 min-w-0">
        <div className="relative" style={{ height }}>
          {ticks.map((tick) => (
            <div
              key={tick}
              className={`absolute inset-x-0 border-t ${tick === 0 ? "border-slate-200" : "border-slate-100"}`}
              style={{ bottom: `${(tick / top) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 pointer-events-none">{children(active)}</div>
          <div className="absolute inset-0 flex">
            {points.map((p, i) => (
              <div
                key={p.key}
                tabIndex={0}
                role="img"
                aria-label={`${p.title}: ${describe(i)}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="relative flex-1"
              >
                {active === i && (
                  <div
                    className={`absolute z-10 pointer-events-none px-3 py-2 rounded-xl bg-(--admin-ink) text-white whitespace-nowrap shadow-lg animate-in fade-in zoom-in-95 duration-150 ${
                      i === 0 ? "left-0" : i === last ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                    style={{
                      bottom: `min(calc(${(peakAt(i) / top) * 100}% + 8px), calc(100% - 44px))`,
                    }}
                  >
                    {tooltip(i)}
                    <span className="block text-white/75">{p.title}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="flex mt-1.5" aria-hidden="true">
          {points.map((p, i) => (
            <span key={p.key} className="flex-1 w-0 flex justify-center whitespace-nowrap">
              {/* Every second label on phones, always keeping the latest month */}
              <span className={points.length > 6 && (last - i) % 2 === 1 ? "max-sm:hidden" : ""}>
                {p.label}
              </span>
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}

export function ChartEmpty({ height, children }: { height: number; children: ReactNode }) {
  return (
    <div
      className="flex items-center justify-center text-center text-sm text-slate-500"
      style={{ height: height + 28 }}
    >
      {children}
    </div>
  );
}
