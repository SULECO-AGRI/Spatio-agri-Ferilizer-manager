import { useCallback, useEffect, useState } from "react";
import {
  useCreateFieldMutation,
  useDeleteFieldMutation,
  useGetFieldsQuery,
  useUpdateFieldMutation,
} from "../api/fieldApi";
import type { CreateFieldDTO, UpdateFieldDTO } from "@/types/field";

export function useFields() {
  const [searchQuery, setSearchQuery] = useState("");
  const [search, setSearch] = useState("");
  const [crop, setCropState] = useState("");
  const [district, setDistrictState] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data, isLoading, isFetching, isError, refetch } = useGetFieldsQuery({
    page,
    limit,
    search: search || undefined,
    cropType: crop || undefined,
    district: district || undefined,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const [triggerCreate] = useCreateFieldMutation();
  const [triggerUpdate] = useUpdateFieldMutation();
  const [triggerDelete] = useDeleteFieldMutation();

  const fieldCount = data?.fields?.length ?? 0;

  return {
    fields: data?.fields ?? [],
    total: data?.pagination?.total ?? 0,
    totalPages: data?.pagination?.totalPages ?? 1,
    isLoading,
    isFetching,
    isError,
    refetch,
    searchQuery,
    setSearchQuery,
    crop,
    setCrop: useCallback((value: string) => {
      setCropState(value);
      setPage(1);
    }, []),
    district,
    setDistrict: useCallback((value: string) => {
      setDistrictState(value);
      setPage(1);
    }, []),
    page,
    setPage,
    limit,
    setLimit,
    createField: useCallback((dto: CreateFieldDTO) => triggerCreate(dto).unwrap(), [triggerCreate]),
    updateField: useCallback(
      (id: number, dto: UpdateFieldDTO) => triggerUpdate({ id, data: dto }).unwrap(),
      [triggerUpdate],
    ),
    deleteField: useCallback(
      async (id: number) => {
        await triggerDelete(id).unwrap();
        // Step back when the last row of a page is gone
        if (fieldCount === 1) setPage((p) => Math.max(1, p - 1));
      },
      [triggerDelete, fieldCount],
    ),
  };
}
