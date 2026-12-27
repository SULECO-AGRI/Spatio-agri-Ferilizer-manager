import { useMemo } from "react";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import { useGetPilotsQuery } from "@/features/pilots/api/pilotApi";
import { useGetAnalyticsSummaryQuery } from "../api/analyticsApi";

export type OpenStatus = "PENDING" | "ASSIGNED" | "IN_PROGRESS";

const byDate = { limit: 100, sortBy: "preferredDate", sortOrder: "asc" } as const;

/** All open jobs, the pilots and this month's figures for the dashboard. */
export function useOperations() {
  const pending = useGetServiceRequestsQuery({ ...byDate, status: "PENDING" });
  const assigned = useGetServiceRequestsQuery({ ...byDate, status: "ASSIGNED" });
  const active = useGetServiceRequestsQuery({ ...byDate, status: "IN_PROGRESS" });
  const pilots = useGetPilotsQuery({ limit: 100 });
  const summary = useGetAnalyticsSummaryQuery();

  const jobQueries = [pending, assigned, active];
  const allQueries = [...jobQueries, pilots, summary];

  const jobs = useMemo(
    () => [
      ...(pending.data?.requests ?? []),
      ...(assigned.data?.requests ?? []),
      ...(active.data?.requests ?? []),
    ],
    [pending.data, assigned.data, active.data],
  );

  return {
    jobs,
    pendingJobs: pending.data?.requests ?? [],
    counts: {
      PENDING: pending.data?.pagination?.total ?? 0,
      ASSIGNED: assigned.data?.pagination?.total ?? 0,
      IN_PROGRESS: active.data?.pagination?.total ?? 0,
    } satisfies Record<OpenStatus, number>,
    pilots: pilots.data?.pilots ?? [],
    pilotTotal: pilots.data?.pagination?.total ?? 0,
    summary: summary.data,
    isLoading: jobQueries.some((q) => q.isLoading),
    isPilotsLoading: pilots.isLoading,
    isSummaryLoading: summary.isLoading,
    isFetching: allQueries.some((q) => q.isFetching),
    /** Nothing to show: an empty map would wrongly say there is no work */
    jobsFailed: jobQueries.some((q) => q.isError && !q.data),
    pilotsFailed: pilots.isError && !pilots.data,
    isError: allQueries.some((q) => q.isError),
    refetch: () => Promise.all(allQueries.map((q) => q.refetch())),
  };
}
