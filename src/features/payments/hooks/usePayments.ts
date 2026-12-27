import { useMemo, useState } from "react";
import { useGetServiceRequestsQuery } from "@/features/requests/api/requestApi";
import { getMission } from "@/features/requests/utils/requestStage";
import type { ApiServiceRequestItem, JobPayment, JobPaymentStatus } from "@/types";

export type PaymentFilter = "ALL" | JobPaymentStatus;

const ALWAYS_SHOWN: PaymentFilter[] = ["ALL", "NOT_BILLED", "PENDING", "COMPLETED"];
const SHOWN_IF_USED: PaymentFilter[] = ["FAILED", "REFUNDED", "CANCELLED"];

function toPayment(request: ApiServiceRequestItem): JobPayment {
  const mission = getMission(request);
  const payment = mission?.payment;
  const isCancelled = request.status === "CANCELLED" || request.status === "REJECTED";

  return {
    requestId: request.requestId,
    requestCode: request.requestCode,
    date: request.createdAt,
    farmer: request.farmer?.fullName ?? "",
    pilot: (request.assignedPilot ?? mission?.pilot)?.fullName ?? null,
    amount: Number(payment?.totalAmount ?? request.estimatedCost) || 0,
    isEstimate: !payment,
    payout: payment ? Number(payment.pilotEarnings) : null,
    payoutStatus: payment?.payoutStatus ?? null,
    status: payment?.paymentStatus ?? (isCancelled ? "CANCELLED" : "NOT_BILLED"),
  };
}

const sum = (list: JobPayment[], key: "amount" | "payout") =>
  list.reduce((total, p) => total + (p[key] ?? 0), 0);

export function usePayments() {
  const [filter, setFilter] = useState<PaymentFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const { data, isLoading, isFetching, isError, refetch } = useGetServiceRequestsQuery({
    limit: 100,
    sortBy: "createdAt",
    sortOrder: "desc",
  });

  const payments = useMemo(() => (data?.requests ?? []).map(toPayment), [data]);

  const totals = useMemo(() => {
    const withStatus = (status: JobPaymentStatus) => payments.filter((p) => p.status === status);
    const counts = Object.fromEntries(
      [...ALWAYS_SHOWN, ...SHOWN_IF_USED].map((f) => [
        f,
        f === "ALL" ? payments.length : withStatus(f).length,
      ]),
    ) as Record<PaymentFilter, number>;
    // A failed or refunded job earns the pilot nothing
    const live = [...withStatus("PENDING"), ...withStatus("COMPLETED")];
    return {
      received: sum(withStatus("COMPLETED"), "amount"),
      awaiting: sum(withStatus("PENDING"), "amount"),
      paidToPilots: sum(
        payments.filter((p) => p.payoutStatus === "SETTLED"),
        "payout",
      ),
      owedToPilots: sum(
        live.filter((p) => p.payoutStatus !== "SETTLED"),
        "payout",
      ),
      counts,
    };
  }, [payments]);

  const visible = useMemo(() => {
    const words = searchQuery.toLowerCase().split(/\s+/).filter(Boolean);
    return payments.filter((p) => {
      if (filter !== "ALL" && p.status !== filter) return false;
      const text = `${p.requestCode} ${p.farmer} ${p.pilot ?? ""}`.toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [payments, filter, searchQuery]);

  return {
    payments: visible,
    totals,
    filters: [...ALWAYS_SHOWN, ...SHOWN_IF_USED.filter((f) => totals.counts[f] > 0)],
    /** Requests on the server that are not in these figures */
    missing: Math.max(0, (data?.pagination?.total ?? 0) - payments.length),
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    isLoading,
    isFetching,
    isError,
    /** No figures at all, so totals must not read as zero */
    hasFailed: isError && !data,
    refetch,
  };
}
