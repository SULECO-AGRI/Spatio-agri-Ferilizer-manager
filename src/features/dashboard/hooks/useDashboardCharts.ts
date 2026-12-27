import { useMemo } from "react";
import { useGetFieldsQuery } from "@/features/fields/api/fieldApi";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import {
  getBilledAmount,
  getFinishedDate,
  getMission,
} from "@/features/requests/utils/requestStage";
import { groupByMonth } from "@/utils";
import type { ApiServiceRequestItem, Field } from "@/types";

const MONTHS = 6;
const one = () => 1;

/** Adds up fields by a text property, largest first; the tail becomes one "other" row */
function groupFields(
  fields: Field[],
  getName: (field: Field) => string | undefined,
  getValue: (field: Field) => number,
  limit = 5,
) {
  const totals = new Map<string, { label: string; value: number }>();
  for (const field of fields) {
    const label = getName(field)?.trim() || "–";
    const entry = totals.get(label.toLowerCase()) ?? { label, value: 0 };
    entry.value += getValue(field) || 0;
    totals.set(label.toLowerCase(), entry);
  }
  const sorted = [...totals.values()].sort((a, b) => b.value - a.value);
  if (sorted.length <= limit) return { top: sorted, other: 0 };
  return {
    top: sorted.slice(0, limit - 1),
    other: sorted.slice(limit - 1).reduce((sum, e) => sum + e.value, 0),
  };
}

/** Figures behind the dashboard graphs. Uses the newest 100 requests and fields. */
export function useDashboardCharts() {
  const requests = useGetServiceRequestsQuery({
    limit: 100,
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  const fields = useGetFieldsQuery({ limit: 100, sortBy: "createdAt", sortOrder: "desc" });

  const months = useMemo(() => {
    const all: ApiServiceRequestItem[] = requests.data?.requests ?? [];
    const done = all.filter((r) => r.status === "COMPLETED");
    return {
      received: groupByMonth(all, (r) => r.createdAt, one, MONTHS),
      completed: groupByMonth(done, getFinishedDate, one, MONTHS),
      paid: groupByMonth(
        done.filter((r) => getMission(r)?.payment?.paymentStatus === "COMPLETED"),
        getFinishedDate,
        getBilledAmount,
        MONTHS,
      ),
      billed: groupByMonth(done, getFinishedDate, getBilledAmount, MONTHS),
    };
  }, [requests.data]);

  const land = useMemo(() => {
    const list = fields.data?.fields ?? [];
    return {
      acres: list.reduce((sum, f) => sum + (Number(f.area) || 0), 0),
      crops: groupFields(
        list,
        (f) => f.crop_type || f.cropType,
        (f) => Number(f.area),
      ),
      districts: groupFields(list, (f) => f.district, one),
    };
  }, [fields.data]);

  const total = requests.data?.pagination?.total ?? 0;
  const fieldTotal = fields.data?.pagination?.total ?? 0;

  return {
    months,
    summary: requests.data?.summary,
    hasRequests: total > 0,
    isRequestsPartial: total > (requests.data?.requests?.length ?? 0),
    isRequestsLoading: requests.isLoading,
    requestsFailed: requests.isError && !requests.data,
    land,
    fieldTotal,
    isFieldsPartial: fieldTotal > (fields.data?.fields?.length ?? 0),
    isFieldsLoading: fields.isLoading,
    fieldsFailed: fields.isError && !fields.data,
    isFetching: requests.isFetching || fields.isFetching,
    refetch: () => Promise.all([requests.refetch(), fields.refetch()]),
  };
}
