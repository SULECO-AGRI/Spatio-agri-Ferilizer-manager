import { Panel, Skeleton } from "@/components/common";
import { BarList, ColumnChart, DonutChart, LineChart } from "@/components/charts";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useMoney } from "@/features/settings/hooks/useMoney";
import { formatCompact } from "@/utils";
import type { ApiPilotItem } from "@/types";
import type { useDashboardCharts } from "../hooks/useDashboardCharts";

type Charts = ReturnType<typeof useDashboardCharts>;

const Loading = () => <Skeleton className="h-[228px] w-full" />;

/** Requests and revenue by month, and where all requests stand. */
export function JobCharts({
  charts,
  onOpenRequests,
}: {
  charts: Charts;
  onOpenRequests: () => void;
}) {
  const { dict } = useLanguage();
  const t = useText();
  const { money, withCurrency } = useMoney();
  const { months, summary, isRequestsLoading } = charts;
  const status = dict.admin.requests;
  // Nothing to draw yet, so keep the empty panels short
  const height = charts.hasRequests ? 200 : 80;
  const trendTitle = t("Requests by month", "මාසය අනුව ඉල්ලීම්");
  const billedTitle = withCurrency(t("Billed by month", "මාසය අනුව බිල් කළ මුදල"));
  const statusTitle = t("Request status", "ඉල්ලීම් තත්ත්වය");
  const noRequests = charts.hasRequests
    ? t("No requests in the last 6 months", "පසුගිය මාස 6 තුළ ඉල්ලීම් නැත")
    : t("No requests yet", "තවම ඉල්ලීම් නැත");
  // The server counts every request, but the monthly charts only see the newest 100
  const partial = charts.isRequestsPartial && (
    <span className="text-[13px] text-slate-500">{t("Latest 100", "නවතම 100")}</span>
  );

  return (
    <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6">
      <Panel title={trendTitle} aside={partial}>
        {isRequestsLoading ? (
          <Loading />
        ) : (
          <LineChart
            height={height}
            title={trendTitle}
            emptyText={noRequests}
            series={[
              {
                label: t("Received", "ලැබුණු"),
                color: "var(--st-assigned)",
                data: months.received,
              },
              {
                label: t("Completed", "නිම කළ"),
                color: "var(--color-emerald-600)",
                data: months.completed,
              },
            ]}
          />
        )}
      </Panel>
      <Panel title={billedTitle} aside={partial}>
        {isRequestsLoading ? (
          <Loading />
        ) : (
          <ColumnChart
            height={height}
            title={billedTitle}
            data={months.billed}
            format={money}
            formatTick={formatCompact}
            emptyText={t("Nothing billed in the last 6 months", "පසුගිය මාස 6 තුළ බිල් කර නැත")}
          />
        )}
      </Panel>
      <Panel title={statusTitle} className="lg:max-xl:col-span-2">
        {isRequestsLoading ? (
          <Loading />
        ) : (
          <DonutChart
            height={height}
            title={statusTitle}
            totalLabel={t("requests", "ඉල්ලීම්")}
            emptyText={t("No requests yet", "තවම ඉල්ලීම් නැත")}
            onSelect={onOpenRequests}
            slices={[
              {
                key: "PENDING",
                label: status.pending,
                value: summary?.totalPending ?? 0,
                color: "var(--st-pending)",
              },
              {
                key: "ASSIGNED",
                label: status.assigned,
                value: summary?.totalAssigned ?? 0,
                color: "var(--st-assigned)",
              },
              {
                key: "IN_PROGRESS",
                label: status.inProgress,
                value: summary?.totalInProgress ?? 0,
                color: "var(--st-progress)",
              },
              {
                key: "COMPLETED",
                label: status.completed,
                value: summary?.totalCompleted ?? 0,
                // Lighter than the usual grey, to stand apart from the green slice
                color: "var(--color-slate-300)",
              },
              {
                key: "CANCELLED",
                label: status.cancelled,
                value: summary?.totalCancelled ?? 0,
                color: "var(--st-cancelled)",
              },
            ]}
          />
        )}
      </Panel>
    </div>
  );
}

interface AssetChartsProps {
  charts: Charts;
  pilots: ApiPilotItem[];
  isPilotsLoading: boolean;
  pilotsFailed: boolean;
  onOpenPilot: (id: number) => void;
}

/** What the company works with: crops, districts and pilots. */
export function AssetCharts({
  charts,
  pilots,
  isPilotsLoading,
  pilotsFailed,
  onOpenPilot,
}: AssetChartsProps) {
  const t = useText();
  const { land } = charts;
  const other = t("Other", "වෙනත්");
  const rows = (group: typeof land.crops) => [
    ...group.top.map((g) => ({ key: g.label, label: g.label, value: +g.value.toFixed(1) })),
    ...(group.other ? [{ key: "__other", label: other, value: +group.other.toFixed(1) }] : []),
  ];

  // Before the first finished job, flight hours are the only way to compare pilots
  const hasJobs = pilots.some((p) => p.completedMissions > 0);
  const pilotRows = pilots
    .map((p) => ({
      key: String(p.userId),
      label: p.fullName,
      value: Number(hasJobs ? p.completedMissions : p.totalFlightHours) || 0,
      onSelect: () => onOpenPilot(p.userId),
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);

  const partial = charts.isFieldsPartial && (
    <span className="text-[13px] text-slate-500">{t("Latest 100 fields", "නවතම බිම් 100")}</span>
  );
  const none = (text: string) => <p className="py-6 text-center text-sm text-slate-500">{text}</p>;
  const noFields = charts.fieldsFailed ? "–" : t("No fields yet", "තවම බිම් නැත");

  return (
    <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-6">
      <Panel title={t("Land by crop (acres)", "බෝගය අනුව ඉඩම් (අක්කර)")} aside={partial}>
        {charts.isFieldsLoading ? (
          <Loading />
        ) : land.crops.top.length ? (
          <BarList items={rows(land.crops)} />
        ) : (
          none(noFields)
        )}
      </Panel>
      <Panel title={t("Fields by district", "දිස්ත්‍රික්කය අනුව බිම්")} aside={partial}>
        {charts.isFieldsLoading ? (
          <Loading />
        ) : land.districts.top.length ? (
          <BarList items={rows(land.districts)} />
        ) : (
          none(noFields)
        )}
      </Panel>
      <Panel
        className="lg:max-xl:col-span-2"
        title={
          hasJobs
            ? t("Top pilots by completed jobs", "නිම කළ රැකියා අනුව නියමුවන්")
            : t("Top pilots by flight hours", "පියාසැරි පැය අනුව නියමුවන්")
        }
      >
        {isPilotsLoading ? (
          <Loading />
        ) : pilotRows.length ? (
          <BarList items={pilotRows} />
        ) : (
          none(pilotsFailed ? "–" : t("No pilots yet", "තවම නියමුවන් නැත"))
        )}
      </Panel>
    </div>
  );
}
