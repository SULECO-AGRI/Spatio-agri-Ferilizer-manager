import { CountUp, Skeleton } from "@/components/common";
import { Sparkline } from "@/components/charts";

export interface Kpi {
  label: string;
  value: string | number;
  /** Monthly values, oldest first */
  trend?: number[];
  note?: string;
  noteTone?: "good" | "bad" | "attention";
  isLoading: boolean;
  onOpen: () => void;
}

interface KpiCardsProps {
  /** The large first card, with its figure split into parts */
  lead: Kpi & { parts: Array<{ label: string; value: number; color: string }> };
  /** The first of these gets a double-width card */
  items: Kpi[];
}

const tones = { good: "text-emerald-700", bad: "text-rose-700", attention: "text-amber-800" };

/** Headline figures; each card opens the page behind it. */
export function KpiCards({ lead, items }: KpiCardsProps) {
  const total = lead.parts.reduce((sum, p) => sum + p.value, 0);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 lg:gap-6">
      <button
        type="button"
        onClick={lead.onOpen}
        className="card card-link col-span-2 lg:col-span-1 lg:row-span-2 flex flex-col p-6 text-left"
      >
        <span className="text-sm text-slate-500">{lead.label}</span>
        {lead.isLoading ? (
          <Skeleton className="mt-3 h-16 w-24" />
        ) : (
          <span className="mt-1 text-[64px] leading-none font-semibold tracking-[-0.045em] text-slate-900 tabular-nums">
            <CountUp value={lead.value} />
          </span>
        )}
        <span className="mt-3 min-h-5 text-sm text-slate-600">{!lead.isLoading && lead.note}</span>
        <span className="mt-auto pt-6 w-full block">
          <span className="flex gap-1 h-2" aria-hidden="true">
            {total > 0 ? (
              lead.parts
                .filter((p) => p.value > 0)
                .map((p) => (
                  <span
                    key={p.label}
                    className="grow-right rounded-full"
                    style={{ flexGrow: p.value, background: p.color }}
                  />
                ))
            ) : (
              <span className="flex-1 rounded-full bg-slate-100" />
            )}
          </span>
          <span className="mt-4 block space-y-2 text-sm">
            {lead.parts.map((p) => (
              <span key={p.label} className="flex items-center gap-2.5 text-slate-600">
                <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                <span className="flex-1">{p.label}</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {lead.isLoading || lead.value === "–" ? "–" : p.value}
                </span>
              </span>
            ))}
          </span>
        </span>
      </button>

      {items.map(({ label, value, trend, note, noteTone, isLoading, onOpen }, i) => (
        <button
          key={label}
          type="button"
          onClick={onOpen}
          className={`card card-link relative overflow-hidden flex flex-col p-5 sm:p-6 min-h-40 text-left ${
            i === 0 ? "col-span-2" : ""
          }`}
        >
          {!isLoading && trend && (
            <Sparkline
              values={trend}
              className={`absolute text-emerald-500 ${
                i === 0
                  ? "right-0 bottom-0 w-1/2 h-3/5"
                  : "right-6 bottom-14 w-2/5 h-12 max-sm:hidden"
              }`}
            />
          )}
          <span className="relative text-sm text-slate-500">{label}</span>
          {isLoading ? (
            <span className="relative block mt-auto space-y-2.5">
              <Skeleton className="h-9 w-24" />
              <Skeleton className="h-4 w-28" />
            </span>
          ) : (
            <span className="relative block mt-auto pt-5">
              <span
                className={`block leading-none font-semibold tracking-[-0.035em] text-slate-900 tabular-nums ${
                  i === 0 ? "text-[34px] sm:text-[42px]" : "text-[34px]"
                }`}
              >
                <CountUp value={value} />
              </span>
              <span
                className={`block mt-2.5 min-h-5 text-[13px] ${
                  noteTone ? `font-medium ${tones[noteTone]}` : "text-slate-500"
                }`}
              >
                {note}
              </span>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
