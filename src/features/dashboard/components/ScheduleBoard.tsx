import { useMemo } from "react";
import { EmptyState, Panel, Skeleton } from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { daysFromToday } from "@/features/requests/utils/requestStage";
import type { ApiPilotItem, ApiServiceRequestItem } from "@/types";
import type { OpenStatus } from "../hooks/useOperations";
import { STATUS_COLOR } from "./OperationsMap";

const DAYS = 14;

interface ScheduleBoardProps {
  jobs: ApiServiceRequestItem[];
  pilots: ApiPilotItem[];
  isLoading: boolean;
  onOpenRequest: (id: number) => void;
}

interface Row {
  key: string;
  name: string;
  isUnassigned?: boolean;
  days: ApiServiceRequestItem[][];
}

/** Who flies where over the next two weeks. */
export function ScheduleBoard({ jobs, pilots, isLoading, onOpenRequest }: ScheduleBoardProps) {
  const { dict, isSinhala } = useLanguage();
  const t = useText();

  const dates = useMemo(
    () =>
      Array.from({ length: DAYS }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d;
      }),
    [],
  );

  const { rows, late, jobCount } = useMemo(() => {
    const emptyDays = () => Array.from({ length: DAYS }, () => [] as ApiServiceRequestItem[]);
    const map = new Map<string, Row>();
    map.set("none", { key: "none", name: "", isUnassigned: true, days: emptyDays() });
    pilots
      .filter((p) => p.status === "ACTIVE" || p.status === "ON_MISSION")
      .forEach((p) =>
        map.set(String(p.userId), { key: String(p.userId), name: p.fullName, days: emptyDays() }),
      );

    let late = 0;
    let jobCount = 0;
    for (const job of jobs) {
      const day = daysFromToday(job.preferredDate);
      if (day < 0 && job.status !== "IN_PROGRESS") late += 1;
      // A job already under way is shown today even if it was planned earlier
      const column = day < 0 && job.status === "IN_PROGRESS" ? 0 : day;
      if (!(column >= 0 && column < DAYS)) continue;
      const pilot = job.status === "PENDING" ? null : job.assignedPilot;
      const key = pilot ? String(pilot.userId) : "none";
      if (!map.has(key)) map.set(key, { key, name: pilot!.fullName, days: emptyDays() });
      map.get(key)!.days[column].push(job);
      jobCount += 1;
    }
    const list = [...map.values()];
    const first = (row: Row) => row.days.findIndex((d) => d.length > 0);
    // Unassigned first, then pilots by their next job; free pilots last
    list.sort((a, b) => {
      if (a.isUnassigned || b.isUnassigned) return a.isUnassigned ? -1 : 1;
      const fa = first(a) === -1 ? DAYS : first(a);
      const fb = first(b) === -1 ? DAYS : first(b);
      return fa - fb || a.name.localeCompare(b.name);
    });
    return {
      rows: list.filter((r) => !r.isUnassigned || first(r) !== -1),
      late,
      jobCount,
    };
  }, [jobs, pilots]);

  const statusLabel: Record<OpenStatus, string> = {
    PENDING: dict.admin.requests.pending,
    ASSIGNED: dict.admin.requests.assigned,
    IN_PROGRESS: dict.admin.requests.inProgress,
  };

  return (
    <Panel
      flush
      title={t("Next 14 days", "ඉදිරි දින 14")}
      aside={
        late > 0 && (
          <span className="text-[13px] text-rose-700">
            {t(
              `${late} past ${late === 1 ? "its" : "their"} date, not shown`,
              `දිනය ඉකුත් වූ ${late} ක් මෙහි නොපෙන්වයි`,
            )}
          </span>
        )
      }
    >
      {isLoading ? (
        <div className="px-6 pb-6 space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title={t("No pilots or jobs to schedule", "සැලසුම් කිරීමට කිසිවක් නැත")} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1080px] table-fixed border-collapse text-[13px]">
            <caption className="sr-only">
              {t(`${jobCount} jobs by pilot and day`, `නියමුවා සහ දිනය අනුව රැකියා ${jobCount}`)}
            </caption>
            <thead>
              <tr className="border-b border-slate-200">
                <th scope="col" className="w-48 sticky left-0 z-10 bg-white">
                  <span className="sr-only">{dict.admin.requests.pilot}</span>
                </th>
                {dates.map((d, i) => {
                  const weekend = d.getDay() === 0 || d.getDay() === 6;
                  return (
                    <th
                      key={i}
                      scope="col"
                      className={`py-2.5 font-normal text-center border-l border-slate-100 ${
                        weekend ? "bg-slate-50" : ""
                      }`}
                    >
                      <span className="block text-xs text-slate-500">
                        {i === 0
                          ? t("Today", "අද")
                          : d.toLocaleDateString(isSinhala ? "si-LK" : "en-GB", {
                              weekday: "short",
                            })}
                      </span>
                      <span className={i === 0 ? "font-semibold text-slate-900" : "text-slate-700"}>
                        {d.getDate()}
                      </span>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.key} className="border-b border-slate-100 last:border-0">
                  <th
                    scope="row"
                    className={`sticky left-0 z-10 bg-white px-6 h-13 text-left font-medium truncate ${
                      row.isUnassigned ? "text-amber-800" : "text-slate-800"
                    }`}
                  >
                    {row.isUnassigned ? dict.admin.dashboard.unassigned : row.name}
                  </th>
                  {row.days.map((cell, i) => {
                    const weekend = dates[i].getDay() === 0 || dates[i].getDay() === 6;
                    return (
                      <td
                        key={i}
                        className={`p-1 border-l border-slate-100 align-middle ${
                          weekend ? "bg-slate-50" : ""
                        }`}
                      >
                        {cell.map((job) => (
                          <button
                            key={job.requestId}
                            type="button"
                            onClick={() => onOpenRequest(job.requestId)}
                            title={`${job.requestCode}: ${job.field?.fieldName ?? ""}, ${statusLabel[job.status as OpenStatus]}`}
                            style={{
                              color: STATUS_COLOR[job.status as OpenStatus],
                              background: `color-mix(in srgb, ${STATUS_COLOR[job.status as OpenStatus]} 13%, white)`,
                            }}
                            className="block w-full mb-1 last:mb-0 px-2.5 h-8 rounded-[10px] text-left text-xs font-medium truncate transition hover:brightness-95"
                          >
                            {job.field?.fieldName || job.requestCode}
                          </button>
                        ))}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
