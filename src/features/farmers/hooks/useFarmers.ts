import { useCallback, useEffect, useState } from "react";
import { useDeleteFarmerMutation, useGetFarmersQuery } from "../api/farmerApi";

export function useFarmers() {
  const [searchQuery, setSearchQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, isLoading, isFetching, isError, refetch } = useGetFarmersQuery({
    page,
    limit,
    search: search || undefined,
    sortBy: "name",
    sortOrder: "asc",
  });
  const [triggerDelete] = useDeleteFarmerMutation();
  const deleteFarmer = useCallback((id: number) => triggerDelete(id).unwrap(), [triggerDelete]);

  return {
    farmers: data?.farmers ?? [],
    total: data?.pagination?.total ?? 0,
    totalPages: data?.pagination?.totalPages ?? 1,
    isLoading,
    isFetching,
    isError,
    refetch,
    searchQuery,
    setSearchQuery,
    page,
    setPage,
    limit,
    setLimit,
    deleteFarmer,
  };
}
