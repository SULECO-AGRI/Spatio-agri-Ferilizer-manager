import type { ReactNode } from "react";
import { CountUp } from "./CountUp";

export interface StatItem {
  label: string;
  value: ReactNode;
  note?: ReactNode;
  /** Colour of the note, for a change that is good or bad */
  noteTone?: "good" | "bad" | "neutral";
}

const noteTones = { good: "text-emerald-700", bad: "text-rose-700", neutral: "text-slate-500" };

/** A row of figures, one card each. */
export function StatStrip({
  items,
  isLoading = false,
}: {
  items: StatItem[];
  isLoading?: boolean;
}) {
  return (
    <dl
      className="grid grid-cols-2 lg:grid-cols-[repeat(var(--cols),minmax(0,1fr))] gap-3 lg:gap-5"
      style={{ "--cols": items.length } as React.CSSProperties}
    >
      {items.map((item, i) => (
        <div
          key={item.label}
          className={`card px-6 py-5 ${i === items.length - 1 && items.length % 2 ? "col-span-2 lg:col-span-1" : ""}`}
        >
          <dt className="text-[13px] text-slate-500">{item.label}</dt>
          <dd className="mt-1 flex flex-wrap items-baseline gap-x-2">
            {isLoading ? (
              <span className="skeleton block h-6 w-20 my-0.5" />
            ) : (
              <>
                <span className="text-[28px] leading-tight font-semibold tracking-[-0.03em] text-slate-900 tabular-nums">
                  {typeof item.value === "string" || typeof item.value === "number" ? (
                    <CountUp value={item.value} />
                  ) : (
                    item.value
                  )}
                </span>
                {item.note && (
                  <span className={`text-[13px] ${noteTones[item.noteTone ?? "neutral"]}`}>
                    {item.note}
                  </span>
                )}
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
