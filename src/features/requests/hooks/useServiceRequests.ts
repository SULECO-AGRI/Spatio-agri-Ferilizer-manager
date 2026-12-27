import { useState, useEffect, useCallback, useMemo } from "react";
import {
  useGetServiceRequestsQuery,
  useGetServiceRequestByIdQuery,
  useDeleteServiceRequestMutation,
} from "../api/requestApi";
import type { ServiceRequestsSummary, PaginationMeta } from "@/types/request";

export const requestFilterTabs = [
  "All",
  "Pending",
  "Assigned",
  "In Progress",
  "Completed",
  "Cancelled",
] as const;

export type RequestFilterTab = (typeof requestFilterTabs)[number];

const TAB_STATUS_MAP: Record<RequestFilterTab, string | undefined> = {
  All: undefined,
  Pending: "PENDING",
  Assigned: "ASSIGNED",
  "In Progress": "IN_PROGRESS",
  Completed: "COMPLETED",
  Cancelled: "CANCELLED",
};

interface UseServiceRequestsOptions {
  /** Opened request, owned by the page URL */
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  initialFilter?: RequestFilterTab;
  initialPage?: number;
  initialLimit?: number;
}

const defaultSummary: ServiceRequestsSummary = {
  totalPending: 0,
  totalAssigned: 0,
  totalInProgress: 0,
  totalCompleted: 0,
  totalCancelled: 0,
};

const defaultPagination: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 1,
  hasNextPage: false,
  hasPrevPage: false,
};

export function useServiceRequests(options: UseServiceRequestsOptions) {
  const { selectedId, onSelect } = options;

  const [activeFilter, setActiveFilter] = useState<RequestFilterTab>(
    options.initialFilter ?? "All",
  );
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(options.initialPage ?? 1);
  const [limit, setLimit] = useState(options.initialLimit ?? 10);
  const [sortBy, setSortBy] = useState<string>("preferredDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Search input debounce (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(handler);
  }, [searchQuery]);

  const apiStatus = TAB_STATUS_MAP[activeFilter];

  const queryParams = useMemo(
    () => ({
      page,
      limit,
      status: apiStatus,
      priority: priorityFilter !== "ALL" ? priorityFilter : undefined,
      sortBy,
      sortOrder,
      search: debouncedSearch || undefined,
    }),
    [page, limit, apiStatus, priorityFilter, sortBy, sortOrder, debouncedSearch],
  );

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error: queryError,
    refetch,
  } = useGetServiceRequestsQuery(queryParams);

  const requests = useMemo(() => data?.requests || [], [data?.requests]);
  const summary = useMemo(() => data?.summary || defaultSummary, [data?.summary]);
  const pagination = useMemo(() => data?.pagination || defaultPagination, [data?.pagination]);

  const {
    currentData: selectedRequest,
    isFetching: isDetailsFetching,
    isError: isDetailsError,
  } = useGetServiceRequestByIdQuery(selectedId!, { skip: selectedId === null });

  // Delete mutation
  const [triggerDeleteRequest] = useDeleteServiceRequestMutation();

  const toggleSort = useCallback(() => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  }, []);

  const handleFilterChange = useCallback((tab: RequestFilterTab) => {
    setActiveFilter(tab);
    setPage(1); // reset to page 1 on filter switch
  }, []);

  const deleteRequest = useCallback(
    async (id: number): Promise<void> => {
      await triggerDeleteRequest(id).unwrap();
      if (selectedId === id) onSelect(null);
    },
    [triggerDeleteRequest, selectedId, onSelect],
  );

  return {
    requests,
    summary,
    pagination,
    isLoading: isLoading && !data,
    isFetching,
    selectedRequest: selectedRequest ?? null,
    isDetailsLoading: isDetailsFetching && !selectedRequest,
    isDetailsError,
    isError,
    error:
      queryError && "data" in queryError
        ? ((queryError.data as any)?.message ?? "Failed to load requests")
        : isError
          ? "Failed to load requests"
          : null,
    refetch,
    activeFilter,
    setActiveFilter: handleFilterChange,
    priorityFilter,
    setPriorityFilter,
    searchQuery,
    setSearchQuery,
    page,
    setPage,
    limit,
    setLimit,
    sortBy,
    setSortBy,
    sortOrder,
    setSortOrder,
    toggleSort,
    deleteRequest,
  };
}
