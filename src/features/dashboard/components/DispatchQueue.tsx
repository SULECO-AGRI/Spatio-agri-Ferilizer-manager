import { Button, EmptyState, Panel, Skeleton } from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { priorityLabel } from "@/features/requests/options";
import { formatServiceType } from "@/utils";
import { daysFromToday, formatDueDay, getStageNote } from "@/features/requests/utils/requestStage";
import type { ApiServiceRequestItem } from "@/types";

interface DispatchQueueProps {
  jobs: ApiServiceRequestItem[];
  total: number;
  isLoading: boolean;
  selectedId: number | null;
  onSelect: (id: number) => void;
  onAssign: (request: ApiServiceRequestItem) => void;
  onShowAll: () => void;
}

/** Requests that still need a pilot, earliest date first. */
export function DispatchQueue({
  jobs,
  total,
  isLoading,
  selectedId,
  onSelect,
  onAssign,
  onShowAll,
}: DispatchQueueProps) {
  const { isSinhala } = useLanguage();
  const t = useText();

  return (
    <Panel
      flush
      title={t("Needs a pilot", "නියමුවෙකු අවශ්‍යයි")}
      aside={<span className="text-sm text-slate-500 tabular-nums">{isLoading ? "" : total}</span>}
      className="max-h-[540px] xl:h-[540px]"
    >
      <div className="h-full overflow-y-auto">
        {isLoading ? (
          Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="px-6 py-4 border-b border-slate-100 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3.5 w-52" />
            </div>
          ))
        ) : jobs.length === 0 ? (
          <EmptyState title={t("No requests waiting", "පොරොත්තු ඉල්ලීම් නැත")} />
        ) : (
          <ul>
            {jobs.map((job) => {
              const isLate = daysFromToday(job.preferredDate) < 0;
              const isUrgent = ["HIGH", "CRITICAL"].includes(job.priority);
              const note = getStageNote(job);
              return (
                <li
                  key={job.requestId}
                  className={`flex items-center gap-2 pr-6 border-b border-slate-100 transition-colors ${
                    selectedId === job.requestId ? "bg-emerald-50" : "hover:bg-slate-50"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelect(job.requestId)}
                    className="flex-1 min-w-0 text-left pl-6 py-3.5"
                  >
                    <span className="block text-sm font-medium text-slate-900 truncate">
                      {job.field?.fieldName || job.requestCode}
                    </span>
                    <span className="block text-[13px] text-slate-500 truncate">
                      <span className={isLate ? "text-rose-700 font-medium" : "text-slate-700"}>
                        {formatDueDay(job.preferredDate, isSinhala)}
                      </span>
                      {", "}
                      {formatServiceType(job.serviceType).toLowerCase()}
                      {isUrgent && (
                        <span className="text-rose-700">
                          {`, ${priorityLabel(t, job.priority).toLowerCase()}`}
                        </span>
                      )}
                    </span>
                    {note && (
                      <span className="block text-[13px] text-amber-800">
                        {isSinhala ? note.si : note.en}
                      </span>
                    )}
                  </button>
                  <Button size="sm" variant="primary" onClick={() => onAssign(job)}>
                    {t("Assign", "පවරන්න")}
                  </Button>
                </li>
              );
            })}
            {total > jobs.length && (
              <li className="p-3 text-center">
                <Button size="sm" variant="quiet" onClick={onShowAll}>
                  {t(`Show all ${total}`, `සියල්ල පෙන්වන්න (${total})`)}
                </Button>
              </li>
            )}
          </ul>
        )}
      </div>
    </Panel>
  );
}
