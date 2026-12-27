import {
  Button,
  EmptyState,
  ErrorBanner,
  FilterPills,
  PageHeader,
  Panel,
  RefreshButton,
  SkeletonRows,
  StatStrip,
  StatusBadge,
  TableToolbar,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { downloadCsv, formatDate } from "@/utils";
import { useMoney } from "@/features/settings/hooks/useMoney";
import type { TabId } from "@/types";
import { usePayments, type PaymentFilter } from "./hooks/usePayments";

export function PaymentsView({ onOpen }: { onOpen: (tab: TabId, id?: number) => void }) {
  const { dict } = useLanguage();
  const t = useText();
  const { money, withCurrency } = useMoney();
  const state = usePayments();
  const { totals, payments } = state;

  const filterLabels: Record<PaymentFilter, string> = {
    ALL: dict.common.all,
    NOT_BILLED: t("Not billed", "බිල් කර නැත"),
    PENDING: t("Pending", "පොරොත්තු"),
    COMPLETED: t("Paid", "ගෙවා ඇත"),
    FAILED: t("Failed", "අසාර්ථක"),
    REFUNDED: t("Refunded", "ආපසු ගෙවූ"),
    CANCELLED: t("Cancelled", "අවලංගු කළ"),
  };
  const payoutLabels = {
    UNSETTLED: t("Not paid yet", "තවම ගෙවා නැත"),
    QUEUED: t("Queued", "පෝලිමේ"),
    SETTLED: t("Paid", "ගෙවා ඇත"),
  };

  const exportCsv = () =>
    downloadCsv("payments", [
      [
        "Request",
        "Date",
        "Farmer",
        withCurrency("Amount"),
        "Billed",
        "Payment",
        "Pilot",
        withCurrency("Pilot payout"),
        "Payout",
      ],
      ...payments.map((p) => [
        p.requestCode,
        p.date.slice(0, 10),
        p.farmer,
        p.amount,
        p.isEstimate ? "No" : "Yes",
        p.status,
        p.pilot,
        p.payout,
        p.payoutStatus,
      ]),
    ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={dict.admin.tabs.payments}
        actions={
          <>
            <RefreshButton
              onRefresh={state.refetch}
              isFetching={state.isFetching}
              label={dict.common.refresh}
            />
            <Button disabled={payments.length === 0} onClick={exportCsv}>
              CSV
            </Button>
          </>
        }
      />
      {state.isError && (
        <ErrorBanner
          message={t("Payments could not be loaded.", "ගෙවීම් පූරණය කළ නොහැකි විය.")}
          onRetry={state.refetch}
        />
      )}
      {!state.hasFailed && (
        <StatStrip
          isLoading={state.isLoading}
          items={[
            { label: t("Received", "ලැබුණු"), value: money(totals.received) },
            { label: t("Awaiting payment", "ලැබිය යුතු"), value: money(totals.awaiting) },
            { label: t("Paid to pilots", "නියමුවන්ට ගෙවූ"), value: money(totals.paidToPilots) },
            {
              label: t("Owed to pilots", "නියමුවන්ට ගෙවිය යුතු"),
              value: money(totals.owedToPilots),
            },
          ]}
        />
      )}
      {state.missing > 0 && (
        <p className="!mt-2 text-[13px] text-slate-500">
          {t(
            `Based on the latest 100 requests. ${state.missing} older ones are not included.`,
            `නවතම ඉල්ලීම් 100 මත පදනම්ව. පැරණි ඉල්ලීම් ${state.missing} ඇතුළත් නොවේ.`,
          )}
        </p>
      )}
      <Panel flush>
        <TableToolbar
          searchQuery={state.searchQuery}
          onSearchChange={state.setSearchQuery}
          searchPlaceholder={t("Request, farmer or pilot", "ඉල්ලීම, ගොවියා හෝ නියමුවා")}
        >
          <FilterPills
            items={state.filters}
            formatLabel={(f) => filterLabels[f]}
            active={state.filter}
            onChange={state.setFilter}
            counts={state.isLoading || state.hasFailed ? undefined : totals.counts}
          />
        </TableToolbar>
        {!state.isLoading && payments.length === 0 ? (
          !state.isError && <EmptyState title={t("No payments found", "ගෙවීම් හමු නොවීය")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[820px]" aria-busy={state.isLoading}>
              <thead>
                <tr>
                  <th>{t("Request", "ඉල්ලීම")}</th>
                  <th>{dict.common.date}</th>
                  <th>{dict.admin.requests.farmer}</th>
                  <th className="!text-right">{t("Amount", "මුදල")}</th>
                  <th>{dict.admin.requests.pilot}</th>
                  <th className="!text-right">{t("Pilot payout", "නියමු ගෙවීම")}</th>
                  <th>{dict.common.status}</th>
                </tr>
              </thead>
              <tbody>
                {state.isLoading ? (
                  <SkeletonRows rows={8} cols={7} />
                ) : (
                  payments.map((p) => {
                    const amountTone =
                      p.status === "CANCELLED" ? "text-slate-400 line-through" : "";
                    return (
                      <tr
                        key={p.requestId}
                        className="is-link"
                        onClick={() => onOpen("requests", p.requestId)}
                      >
                        <td>
                          <button
                            type="button"
                            className="font-medium text-slate-900 whitespace-nowrap hover:underline"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpen("requests", p.requestId);
                            }}
                          >
                            {p.requestCode}
                          </button>
                        </td>
                        <td className="whitespace-nowrap">{formatDate(p.date)}</td>
                        <td>{p.farmer || "–"}</td>
                        <td className={`!text-right whitespace-nowrap ${amountTone}`}>
                          {money(p.amount)}
                          {p.isEstimate && p.status !== "CANCELLED" && (
                            <div className="text-[13px] text-slate-500">
                              {t("Estimate", "ඇස්තමේන්තුව")}
                            </div>
                          )}
                        </td>
                        <td>{p.pilot ?? "–"}</td>
                        <td className="!text-right whitespace-nowrap">
                          {money(p.payout)}
                          {p.payoutStatus && (
                            <div className="text-[13px] text-slate-500">
                              {payoutLabels[p.payoutStatus]}
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusBadge
                            status={p.status === "COMPLETED" ? "Paid" : p.status}
                            variant={p.status === "CANCELLED" ? "slate" : "auto"}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

export default PaymentsView;
