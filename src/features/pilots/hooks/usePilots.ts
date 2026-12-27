import { useCallback, useEffect, useState } from "react";
import {
  useDeletePilotMutation,
  useGetPilotsQuery,
  useUpdatePilotStatusMutation,
} from "../api/pilotApi";

export const pilotFilterTabs = ["All", "Active", "On Mission", "Inactive", "Suspended"] as const;
export type PilotFilterTab = (typeof pilotFilterTabs)[number];

const TAB_STATUS_MAP: Record<PilotFilterTab, string | undefined> = {
  All: undefined,
  Active: "ACTIVE",
  "On Mission": "ON_MISSION",
  Inactive: "INACTIVE",
  Suspended: "SUSPENDED",
};

/** Rating from whichever field the API filled in; null when not rated yet */
export function readRating(source: {
  ratings?: number | null;
  rating?: number | null;
  averageRatings?: number | null;
}): number | null {
  const value = Number(source.ratings ?? source.rating ?? source.averageRatings);
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function usePilots() {
  const [activeFilter, setFilter] = useState<PilotFilterTab>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [busyIds, setBusyIds] = useState<number[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, isLoading, isFetching, isError, refetch } = useGetPilotsQuery({
    page,
    limit,
    status: TAB_STATUS_MAP[activeFilter],
    search: search || undefined,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const [triggerStatus] = useUpdatePilotStatusMutation();
  const [triggerDelete] = useDeletePilotMutation();

  const setActiveFilter = useCallback((tab: PilotFilterTab) => {
    setFilter(tab);
    setPage(1);
  }, []);

  const updateStatus = useCallback(
    async (id: number, status: "ACTIVE" | "INACTIVE") => {
      setBusyIds((ids) => [...ids, id]);
      try {
        await triggerStatus({ id, status }).unwrap();
      } finally {
        setBusyIds((ids) => ids.filter((x) => x !== id));
      }
    },
    [triggerStatus],
  );

  const deletePilot = useCallback((id: number) => triggerDelete(id).unwrap(), [triggerDelete]);

  return {
    pilots: data?.pilots ?? [],
    total: data?.pagination?.total ?? 0,
    totalPages: data?.pagination?.totalPages ?? 1,
    isLoading,
    isFetching,
    isError,
    refetch,
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    page,
    setPage,
    limit,
    setLimit,
    busyIds,
    updateStatus,
    deletePilot,
  };
}
