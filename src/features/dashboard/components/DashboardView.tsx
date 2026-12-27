import { useCallback, useState } from "react";
import { ErrorBanner, PageHeader, RefreshButton, Toast, type ToastData } from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useMoney } from "@/features/settings/hooks/useMoney";
import { AssignPilotModal } from "@/features/requests/components/AssignPilotModal";
import type { ApiServiceRequestItem, TabId } from "@/types";
import { useDashboardCharts } from "../hooks/useDashboardCharts";
import { useOperations } from "../hooks/useOperations";
import { AssetCharts, JobCharts } from "./DashboardCharts";
import { KpiCards, type Kpi } from "./KpiCards";
import { OperationsMap } from "./OperationsMap";
import { DispatchQueue } from "./DispatchQueue";
import { ScheduleBoard } from "./ScheduleBoard";

export function DashboardView({ onOpen }: { onOpen: (tab: TabId, id?: number) => void }) {
  const { dict } = useLanguage();
  const t = useText();
  const { money } = useMoney();
  const ops = useOperations();
  const charts = useDashboardCharts();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [assigning, setAssigning] = useState<ApiServiceRequestItem | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  const refetch = () => Promise.all([ops.refetch(), charts.refetch()]);
  const openRequest = useCallback((id: number) => onOpen("requests", id), [onOpen]);
  const activePilots = ops.pilots.filter((p) => p.status === "ACTIVE").length;

  const summary = ops.summary;
  const growth = (value?: number) =>
    value
      ? {
          note: t(
            `${value > 0 ? "+" : ""}${value}% on last month`,
            `පසුගිය මාසයට වඩා ${value > 0 ? "+" : ""}${value}%`,
          ),
          noteTone: value > 0 ? ("good" as const) : ("bad" as const),
        }
      : {};
  const openJobs = ops.counts.PENDING + ops.counts.ASSIGNED + ops.counts.IN_PROGRESS;
  const newFarmers = summary?.farmerGrowth?.newFarmersThisMonth ?? 0;
  const onMission = ops.pilots.filter((p) => p.status === "ON_MISSION").length;

  const lead = {
    label: t("Open requests", "විවෘත ඉල්ලීම්"),
    value: ops.jobsFailed ? "–" : openJobs,
    isLoading: ops.isLoading,
    onOpen: () => onOpen("requests"),
    ...(ops.counts.PENDING > 0 && {
      note: t(`${ops.counts.PENDING} need a pilot`, `${ops.counts.PENDING} කට නියමුවෙකු අවශ්‍යයි`),
    }),
    parts: [
      {
        label: dict.admin.requests.pending,
        value: ops.counts.PENDING,
        color: "var(--st-pending)",
      },
      {
        label: dict.admin.requests.assigned,
        value: ops.counts.ASSIGNED,
        color: "var(--st-assigned)",
      },
      {
        label: dict.admin.requests.inProgress,
        value: ops.counts.IN_PROGRESS,
        color: "var(--st-progress)",
      },
    ],
  };
  const kpis: Kpi[] = [
    {
      label: t("Received this month", "මෙම මාසයේ ලැබුණු මුදල"),
      value: summary ? money(summary.revenue?.revenueThisMonth) : "–",
      trend: charts.months.paid.map((m) => m.value),
      isLoading: ops.isSummaryLoading,
      onOpen: () => onOpen("payments"),
      ...growth(summary?.revenue?.growthPercentage),
    },
    {
      label: t("Done this month", "මෙම මාසයේ නිම කළ"),
      value: summary?.completedMissions?.completedThisMonth ?? "–",
      trend: charts.months.completed.map((m) => m.value),
      isLoading: ops.isSummaryLoading,
      onOpen: () => onOpen("reports"),
      ...growth(summary?.completedMissions?.growthPercentage),
    },
    {
      label: t("Active pilots", "ක්‍රියාකාරී නියමුවන්"),
      value: ops.pilotsFailed ? "–" : activePilots,
      isLoading: ops.isPilotsLoading,
      onOpen: () => onOpen("pilots"),
      note: ops.pilotsFailed
        ? undefined
        : t(`of ${ops.pilotTotal}`, `${ops.pilotTotal} න්`) +
          (onMission ? t(`, ${onMission} on a mission`, `, ${onMission} මෙහෙයුමක`) : ""),
    },
    {
      label: t("Farmers", "ගොවීන්"),
      value: summary?.farmerGrowth?.totalFarmers ?? "–",
      isLoading: ops.isSummaryLoading,
      onOpen: () => onOpen("farmers"),
      note: newFarmers
        ? t(`${newFarmers} new this month`, `මෙම මාසයේ අලුත් ${newFarmers}`)
        : undefined,
    },
    {
      label: t("Fields", "බිම්"),
      value: charts.fieldsFailed ? "–" : charts.fieldTotal,
      isLoading: charts.isFieldsLoading,
      onOpen: () => onOpen("fields"),
      note:
        charts.land.acres > 0 && !charts.isFieldsPartial
          ? t(`${+charts.land.acres.toFixed(1)} acres`, `අක්කර ${+charts.land.acres.toFixed(1)}`)
          : undefined,
    },
  ];

  const jobCharts = !charts.requestsFailed && (
    <JobCharts charts={charts} onOpenRequests={() => onOpen("requests")} />
  );
  const assetCharts = (
    <AssetCharts
      charts={charts}
      pilots={ops.pilots}
      isPilotsLoading={ops.isPilotsLoading}
      pilotsFailed={ops.pilotsFailed}
      onOpenPilot={(id) => onOpen("pilots", id)}
    />
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.dashboard.title}
        meta={new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        actions={
          <RefreshButton
            onRefresh={refetch}
            isFetching={ops.isFetching || charts.isFetching}
            label={dict.common.refresh}
          />
        }
      />

      {(ops.isError || charts.requestsFailed || charts.fieldsFailed) && (
        <ErrorBanner
          message={t("Some data could not be loaded.", "සමහර දත්ත පූරණය කළ නොහැකි විය.")}
          onRetry={refetch}
        />
      )}

      <KpiCards lead={lead} items={kpis} />

      {/* Lead with the graphs that have something to show */}
      {charts.hasRequests || charts.isRequestsLoading ? jobCharts : assetCharts}

      {!ops.jobsFailed && (
        <>
          <div className="grid xl:grid-cols-[minmax(0,1fr)_380px] gap-5 lg:gap-6">
            <OperationsMap
              jobs={ops.jobs}
              counts={ops.counts}
              pilots={ops.pilots}
              isLoading={ops.isLoading}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onOpenRequest={openRequest}
              onAssign={setAssigning}
            />
            <DispatchQueue
              jobs={ops.pendingJobs}
              total={ops.counts.PENDING}
              isLoading={ops.isLoading}
              selectedId={selectedId}
              onSelect={setSelectedId}
              onAssign={setAssigning}
              onShowAll={() => onOpen("requests")}
            />
          </div>

          <ScheduleBoard
            jobs={ops.jobs}
            pilots={ops.pilots}
            isLoading={ops.isLoading || ops.isPilotsLoading}
            onOpenRequest={openRequest}
          />
        </>
      )}

      {charts.hasRequests || charts.isRequestsLoading ? assetCharts : jobCharts}

      <AssignPilotModal
        isOpen={assigning !== null}
        request={assigning}
        onClose={() => setAssigning(null)}
        onAssignSuccess={(request, pilot) =>
          setToast({
            message: t(
              `${pilot.fullName} assigned to ${request?.requestCode ?? assigning?.requestCode ?? ""}`,
              `${pilot.fullName} පවරන ලදී`,
            ),
          })
        }
      />
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
