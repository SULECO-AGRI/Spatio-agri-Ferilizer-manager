import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import {
  Button,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  SearchInput,
  Skeleton,
  SkeletonRows,
  StatStrip,
  StatusBadge,
  Toast,
  type ToastData,
} from "@/components/common";
import { ColumnChart } from "@/components/charts";
import { useLanguage } from "@/context/LanguageContext";
import { useDebounce } from "@/hooks/useDebounce";
import { useText } from "@/hooks/useText";
import { downloadCsv, formatCompact, groupByMonth } from "@/utils";
import {
  analyticsApi,
  useGetCompletedMissionsAnalyticsQuery,
  useGetPilotPerformanceTableQuery,
  useGetRevenueAnalyticsQuery,
} from "@/features/dashboard/api/analyticsApi";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import { getBilledAmount, getFinishedDate } from "@/features/requests/utils/requestStage";
import { useMoney } from "@/features/settings/hooks/useMoney";
import type { TabId } from "@/types";

export function ReportsView({ onOpen }: { onOpen: (tab: TabId, id?: number) => void }) {
  const { dict } = useLanguage();
  const t = useText();
  const { money, withCurrency } = useMoney();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<{ by: string; order: "asc" | "desc" }>({
    by: "completedMissions",
    order: "desc",
  });
  const [toast, setToast] = useState<ToastData | null>(null);
  const limit = 25;
  const debounced = useDebounce(search.trim(), 300);

  const revenue = useGetRevenueAnalyticsQuery();
  const completed = useGetCompletedMissionsAnalyticsQuery();
  const jobs = useGetServiceRequestsQuery({
    status: "COMPLETED",
    limit: 100,
    sortBy: "preferredDate",
    sortOrder: "desc",
  });
  const tableParams = {
    page,
    limit,
    sortBy: sort.by,
    sortOrder: sort.order,
    search: debounced || undefined,
  };
  const table = useGetPilotPerformanceTableQuery(tableParams);
  const [loadAllPilots, { isFetching: isExporting }] =
    analyticsApi.useLazyGetPilotPerformanceTableQuery();

  const queries = [revenue, completed, jobs, table];
  const refetch = () => Promise.all(queries.map((q) => q.refetch()));

  const { countByMonth, valueByMonth } = useMemo(() => {
    const list = jobs.data?.requests ?? [];
    return {
      countByMonth: groupByMonth(list, getFinishedDate, () => 1, 12),
      valueByMonth: groupByMonth(list, getFinishedDate, getBilledAmount, 12),
    };
  }, [jobs.data]);
  const isPartial = (jobs.data?.pagination?.total ?? 0) > (jobs.data?.requests?.length ?? 0);

  const total = revenue.data?.totalRevenue ?? 0;
  const pilotShare = total > 0 ? Math.round(((revenue.data?.pilotEarnings ?? 0) / total) * 100) : 0;
  const growthNote = (value?: number) =>
    value
      ? {
          note: t(
            `${value > 0 ? "+" : ""}${value}% on last month`,
            `පසුගිය මාසයට වඩා ${value > 0 ? "+" : ""}${value}%`,
          ),
          noteTone: value > 0 ? ("good" as const) : ("bad" as const),
        }
      : {};

  const exportCsv = async () => {
    try {
      const { pilots } = await loadAllPilots({ ...tableParams, page: 1, limit: 100 }).unwrap();
      downloadCsv("pilot-performance", [
        [
          "Pilot",
          "Licence",
          "Phone",
          "Email",
          "Status",
          "Completed jobs",
          "Rating",
          "Flight hours",
          withCurrency("Earned"),
        ],
        ...pilots.map((p) => [
          p.pilotName,
          p.licenceNumber,
          p.mobile,
          p.email,
          p.status,
          p.missions?.completedMissions ?? 0,
          p.averageRatings,
          p.flightHours,
          p.totalEarnings,
        ]),
      ]);
    } catch {
      setToast({
        type: "error",
        message: t("Could not export the list.", "ලැයිස්තුව අපනයනය කළ නොහැකි විය."),
      });
    }
  };

  const pilots = table.data?.pilots ?? [];
  const columns: Array<{ id: string; label: string }> = [
    { id: "completedMissions", label: t("Completed", "නිම කළ") },
    { id: "ratings", label: dict.admin.pilots.rating },
    { id: "totalFlightHours", label: t("Flight hours", "පියාසැරි පැය") },
  ];

  const jobsTitle = t("Completed jobs by month", "මාසය අනුව නිම කළ රැකියා");
  const valueTitle = withCurrency(t("Billed by month", "මාසය අනුව බිල් කළ මුදල"));
  const none = t("No completed jobs in the last 12 months", "පසුගිය මාස 12 තුළ නිම කළ රැකියා නැත");

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.tabs.reports}
        actions={
          <RefreshButton
            onRefresh={refetch}
            isFetching={queries.some((q) => q.isFetching)}
            label={dict.common.refresh}
          />
        }
      />
      {queries.some((q) => q.isError) && (
        <ErrorBanner
          message={t("Some figures could not be loaded.", "සමහර දත්ත පූරණය කළ නොහැකි විය.")}
          onRetry={refetch}
        />
      )}

      <StatStrip
        isLoading={revenue.isLoading || completed.isLoading}
        items={[
          {
            label: t("Received this month", "මෙම මාසයේ ලැබුණු මුදල"),
            value: revenue.data ? money(revenue.data.revenueThisMonth) : "–",
            ...growthNote(revenue.data?.monthOverMonthGrowthPercentage),
          },
          {
            label: t("Completed this month", "මෙම මාසයේ නිම කළ"),
            value: completed.data?.completedThisMonth ?? "–",
            ...growthNote(completed.data?.monthOverMonthGrowthPercentage),
          },
          {
            label: t("Average per job", "රැකියාවක සාමාන්‍යය"),
            value: revenue.data
              ? money(Math.round(revenue.data.averageRevenuePerMission || 0))
              : "–",
          },
          {
            label: t("Completion rate", "නිම කිරීමේ අනුපාතය"),
            value: completed.data ? `${completed.data.completionRatePercentage}%` : "–",
          },
        ]}
      />

      <div className="grid lg:grid-cols-2 gap-5 lg:gap-6">
        {[
          { title: jobsTitle, data: countByMonth, format: String, tick: String },
          {
            title: valueTitle,
            data: valueByMonth,
            format: (v: number) => money(v),
            tick: formatCompact,
          },
        ].map((chart) => (
          <Panel key={chart.title} title={chart.title}>
            {jobs.isLoading ? (
              <Skeleton className="h-[228px] w-full" />
            ) : (
              <ColumnChart
                title={chart.title}
                data={chart.data}
                format={chart.format}
                formatTick={chart.tick}
                emptyText={jobs.isError ? "–" : none}
              />
            )}
          </Panel>
        ))}
      </div>
      {isPartial && (
        <p className="!mt-2 text-[13px] text-slate-500">
          {t(
            `Charts use the latest ${jobs.data?.requests.length} of ${jobs.data?.pagination.total} completed jobs.`,
            `ප්‍රස්ථාර සඳහා නවතම රැකියා ${jobs.data?.requests.length} භාවිත කර ඇත.`,
          )}
        </p>
      )}

      {total > 0 && (
        <Panel
          title={t("Where the revenue went", "ආදායම බෙදී ගිය ආකාරය")}
          aside={<span className="text-sm text-slate-700 tabular-nums">{money(total)}</span>}
        >
          <div className="flex gap-0.5 h-4" aria-hidden="true">
            <div className="bg-emerald-600 rounded-l" style={{ width: `${pilotShare}%` }} />
            <div className="bg-(--st-assigned) rounded-r flex-1" />
          </div>
          <div className="mt-2.5 flex flex-wrap justify-between gap-x-8 gap-y-1 text-sm">
            <Share
              color="bg-emerald-600"
              label={t("Pilots", "නියමුවන්")}
              value={revenue.data?.pilotEarnings ?? 0}
              percent={pilotShare}
            />
            <Share
              color="bg-(--st-assigned)"
              label={t("Company", "සමාගම")}
              value={revenue.data?.companyCommission ?? 0}
              percent={100 - pilotShare}
            />
          </div>
        </Panel>
      )}

      <Panel
        flush
        title={dict.admin.tabs.pilots}
        aside={
          <div className="flex gap-2">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder={t("Find a pilot", "නියමුවෙකු සොයන්න")}
              className="w-44"
            />
            <Button busy={isExporting} disabled={pilots.length === 0} onClick={exportCsv}>
              CSV
            </Button>
          </div>
        }
      >
        {!table.isLoading && pilots.length === 0 ? (
          !table.isError && <EmptyState title={dict.admin.pilots.noPilots} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[720px]" aria-busy={table.isFetching}>
              <thead>
                <tr>
                  <th>{dict.admin.requests.pilot}</th>
                  <th>{dict.common.status}</th>
                  {columns.map((c) => {
                    const isActive = sort.by === c.id;
                    return (
                      <th
                        key={c.id}
                        className="!text-right"
                        aria-sort={
                          isActive ? (sort.order === "asc" ? "ascending" : "descending") : "none"
                        }
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSort({
                              by: c.id,
                              order: isActive && sort.order === "desc" ? "asc" : "desc",
                            });
                            setPage(1);
                          }}
                          className={`inline-flex items-center gap-1 hover:text-slate-900 ${isActive ? "text-slate-900" : ""}`}
                        >
                          {isActive &&
                            (sort.order === "asc" ? (
                              <ArrowUp className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowDown className="w-3.5 h-3.5" />
                            ))}
                          {c.label}
                        </button>
                      </th>
                    );
                  })}
                  <th className="!text-right">{t("Earned", "ඉපැයීම්")}</th>
                </tr>
              </thead>
              <tbody>
                {table.isLoading ? (
                  <SkeletonRows rows={6} cols={6} />
                ) : (
                  pilots.map((p) => (
                    <tr
                      key={p.pilotId}
                      className="is-link"
                      onClick={() => onOpen("pilots", p.pilotId)}
                    >
                      <td>
                        <button
                          type="button"
                          className="text-left font-medium text-slate-900 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpen("pilots", p.pilotId);
                          }}
                        >
                          {p.pilotName}
                        </button>
                      </td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="!text-right">{p.missions?.completedMissions ?? 0}</td>
                      <td className="!text-right">
                        {Number(p.averageRatings) > 0 ? Number(p.averageRatings).toFixed(1) : "–"}
                      </td>
                      <td className="!text-right">{p.flightHours}</td>
                      <td className="!text-right">{money(p.totalEarnings)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          page={page}
          limit={limit}
          total={table.data?.pagination?.total ?? 0}
          totalPages={table.data?.pagination?.totalPages ?? 1}
          onPageChange={setPage}
        />
      </Panel>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

interface ShareProps {
  color: string;
  label: string;
  value: number;
  percent: number;
}

function Share({ color, label, value, percent }: ShareProps) {
  const { money } = useMoney();
  return (
    <span className="flex items-center gap-2 text-slate-700">
      <span className={`w-2.5 h-2.5 rounded-sm ${color}`} />
      {label}
      <span className="font-medium text-slate-900 tabular-nums">{money(value)}</span>
      <span className="text-slate-500 tabular-nums">{percent}%</span>
    </span>
  );
}

export default ReportsView;
