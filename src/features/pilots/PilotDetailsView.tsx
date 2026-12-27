import { useMemo } from "react";
import { Trash2 } from "lucide-react";
import {
  AreaMap,
  DetailHeader,
  DetailList,
  DetailSkeleton,
  EmptyState,
  IconButton,
  Panel,
  Skeleton,
  StatStrip,
  StatusBadge,
} from "@/components/common";
import { ColumnChart } from "@/components/charts";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { formatDate, formatServiceType, groupByMonth, parseArea, polygonKm2 } from "@/utils";
import { useMoney } from "@/features/settings/hooks/useMoney";
import type { TabId } from "@/types";
import { useGetPilotByIdQuery, useGetPilotMissionsQuery } from "./api/pilotApi";
import { readRating } from "./hooks/usePilots";

interface PilotDetailsViewProps {
  pilotId: number;
  onBack: () => void;
  onDelete: (pilot: { userId: number; fullName: string }) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

export function PilotDetailsView({ pilotId, onBack, onDelete, onOpen }: PilotDetailsViewProps) {
  const { dict } = useLanguage();
  const t = useText();
  const { money } = useMoney();
  const { currentData: pilot, isFetching } = useGetPilotByIdQuery(pilotId);
  const missionsQuery = useGetPilotMissionsQuery(pilotId);
  const missions = useMemo(() => missionsQuery.currentData ?? [], [missionsQuery.currentData]);

  const months = useMemo(
    () =>
      groupByMonth(
        missions.filter((m) => m.status === "COMPLETED"),
        (m) => m.completedAt ?? m.preferredDate,
        () => 1,
      ),
    [missions],
  );

  if (!pilot) {
    return isFetching ? (
      <DetailSkeleton />
    ) : (
      <EmptyState
        title={t("This pilot could not be opened", "මෙම නියමුවා විවෘත කළ නොහැකි විය")}
        actionText={t("Back to pilots", "නියමුවන් වෙත ආපසු")}
        onAction={onBack}
      />
    );
  }

  const { stats } = pilot;
  const rating = readRating(stats ?? {});
  const zone = parseArea(pilot.serviceArea);
  const zoneKm2 = zone ? polygonKm2(zone.polygon) : 0;
  const openJobs = (stats?.scheduledMissions ?? 0) + (stats?.inProgressMissions ?? 0);

  return (
    <div className="space-y-6">
      <DetailHeader
        backLabel={dict.admin.tabs.pilots}
        onBack={onBack}
        title={pilot.fullName}
        meta={<StatusBadge status={pilot.status} size="md" />}
        actions={
          <>
            <a
              href={`tel:${pilot.mobile?.replace(/[^\d+]/g, "")}`}
              className="btn inline-flex items-center h-10 px-5 rounded-full ring-1 ring-inset ring-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {pilot.mobile}
            </a>
            <IconButton
              tone="danger"
              label={t("Delete pilot", "නියමුවා මකන්න")}
              onClick={() => onDelete(pilot)}
              className="w-10 h-10 bg-white ring-1 ring-inset ring-slate-300"
            >
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </>
        }
      />

      <StatStrip
        items={[
          { label: t("Completed jobs", "නිම කළ රැකියා"), value: stats?.completedMissions ?? 0 },
          { label: t("Open jobs", "විවෘත රැකියා"), value: openJobs },
          {
            label: dict.admin.pilots.rating,
            value: rating?.toFixed(1) ?? "–",
            note: t(`${stats?.totalReviews ?? 0} reviews`, `සමාලෝචන ${stats?.totalReviews ?? 0}`),
          },
          {
            label: t("Earned", "ඉපැයීම්"),
            value: money(stats?.totalEarnings),
            note:
              (stats?.pendingPayouts ?? 0) > 0
                ? t(
                    `${money(stats.pendingPayouts)} to pay`,
                    `ගෙවීමට ${money(stats.pendingPayouts)}`,
                  )
                : undefined,
          },
        ]}
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-start">
        <Panel
          flush
          title={t("Service area", "සේවා ප්‍රදේශය")}
          aside={
            zoneKm2 > 0 && (
              <span className="text-[13px] text-slate-500 tabular-nums">
                {Math.round(zoneKm2).toLocaleString("en-US")} km²
              </span>
            )
          }
        >
          <AreaMap key={pilotId} area={pilot.serviceArea} label={pilot.fullName} dashed />
        </Panel>

        <div className="space-y-6">
          <Panel title={t("Completed jobs by month", "මාසය අනුව නිම කළ රැකියා")}>
            {missionsQuery.isFetching && !missionsQuery.currentData ? (
              <Skeleton className="h-36 w-full" />
            ) : (
              <ColumnChart
                title={t("Completed jobs by month", "මාසය අනුව නිම කළ රැකියා")}
                data={months}
                height={120}
                emptyText={t("None in the last 6 months", "පසුගිය මාස 6 තුළ නැත")}
              />
            )}
          </Panel>
          <Panel title={t("Details", "විස්තර")}>
            <DetailList
              items={[
                [dict.admin.pilots.license, pilot.licenceNumber],
                [t("Email", "විද්‍යුත් තැපෑල"), pilot.email],
                [t("Flight hours", "පියාසැරි පැය"), stats?.totalFlightHours],
                [t("Joined", "එක් වූ දිනය"), pilot.createdAt && formatDate(pilot.createdAt)],
              ]}
            />
          </Panel>
        </div>
      </div>

      <Panel flush title={t("Jobs", "රැකියා")}>
        {missionsQuery.isError ? (
          <EmptyState
            title={t("Jobs could not be loaded", "රැකියා පූරණය කළ නොහැකි විය")}
            actionText={dict.common.retry}
            onAction={missionsQuery.refetch}
          />
        ) : missions.length === 0 ? (
          missionsQuery.isFetching ? (
            <div className="px-6 pb-6 space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          ) : (
            <EmptyState title={t("No jobs yet", "තවම රැකියා නැත")} />
          )
        ) : (
          <div className="overflow-auto max-h-[420px]">
            <table className="data-table min-w-[640px]">
              <thead className="sticky top-0">
                <tr>
                  <th>{dict.common.date}</th>
                  <th>{dict.admin.requests.field}</th>
                  <th>{dict.admin.requests.service}</th>
                  <th>{dict.common.status}</th>
                  <th className="!text-right">{t("Pilot’s share", "නියමුවාගේ කොටස")}</th>
                </tr>
              </thead>
              <tbody>
                {missions.map((m) => (
                  <tr
                    key={m.missionId}
                    className="is-link"
                    onClick={() => onOpen("requests", m.requestId)}
                  >
                    <td className="whitespace-nowrap">{formatDate(m.preferredDate)}</td>
                    <td>
                      <button
                        type="button"
                        className="text-left font-medium text-slate-900 hover:underline"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpen("requests", m.requestId);
                        }}
                      >
                        {m.field?.fieldName ?? m.requestCode}
                      </button>
                    </td>
                    <td>{formatServiceType(m.serviceType)}</td>
                    <td>
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="!text-right">{money(m.payment?.pilotEarnings)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default PilotDetailsView;
