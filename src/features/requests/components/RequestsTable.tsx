import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { Button, EmptyState, IconButton, SkeletonRows, StatusBadge } from "@/components/common";
import { useMoney } from "@/features/settings/hooks/useMoney";
import { formatServiceType } from "@/lib/utils";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import type { ApiServiceRequestItem } from "@/types/request";
import { priorityLabel } from "../options";
import {
  daysFromToday,
  formatDueDay,
  getMission,
  getStageNote,
  isClosedRequest,
} from "../utils/requestStage";

interface RequestsTableProps {
  requests: ApiServiceRequestItem[];
  isLoading?: boolean;
  sortOrder?: "asc" | "desc";
  onToggleSort?: () => void;
  onSelectRequest: (id: number) => void;
  onAssignPilot?: (request: ApiServiceRequestItem) => void;
  onDeleteRequest?: (request: ApiServiceRequestItem) => void;
}

export function RequestsTable({
  requests,
  isLoading = false,
  sortOrder = "asc",
  onToggleSort,
  onSelectRequest,
  onAssignPilot,
  onDeleteRequest,
}: RequestsTableProps) {
  const { dict, isSinhala } = useLanguage();
  const t = useText();
  const { money } = useMoney();
  const labels = dict.admin.requests;

  if (!isLoading && requests.length === 0) {
    return (
      <EmptyState
        title={labels.noRequests}
        description={t(
          "Try a different filter or search.",
          "වෙනත් පෙරහනක් හෝ සෙවුමක් උත්සාහ කරන්න.",
        )}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="data-table min-w-[960px]" aria-busy={isLoading}>
        <thead>
          <tr>
            <th aria-sort={sortOrder === "asc" ? "ascending" : "descending"}>
              <button
                type="button"
                onClick={onToggleSort}
                className="inline-flex items-center gap-1 hover:text-slate-900"
              >
                {labels.date}
                {sortOrder === "asc" ? (
                  <ArrowUp className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDown className="w-3.5 h-3.5" />
                )}
              </button>
            </th>
            <th>{labels.field}</th>
            <th>{labels.service}</th>
            <th>{labels.status}</th>
            <th>{labels.pilot}</th>
            <th className="!text-right">{labels.cost}</th>
            <th>
              <span className="sr-only">{labels.actions}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <SkeletonRows rows={8} cols={7} />
          ) : (
            requests.map((req) => {
              const note = getStageNote(req);
              const isOpen = !isClosedRequest(req);
              const isLate = isOpen && daysFromToday(req.preferredDate) < 0;
              const isUrgent = isOpen && ["HIGH", "CRITICAL"].includes(req.priority);
              return (
                <tr
                  key={req.requestId}
                  className="is-link group"
                  onClick={() => onSelectRequest(req.requestId)}
                >
                  <td className="whitespace-nowrap">
                    <div className={isLate ? "text-rose-700 font-medium" : "text-slate-900"}>
                      {isOpen
                        ? formatDueDay(req.preferredDate, isSinhala)
                        : new Date(req.preferredDate).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectRequest(req.requestId);
                      }}
                      className="text-[13px] text-slate-500 hover:underline"
                    >
                      {req.requestCode}
                    </button>
                  </td>
                  <td>
                    <div className="font-medium text-slate-900 truncate max-w-60">
                      {req.field?.fieldName || "–"}
                    </div>
                    <div className="text-[13px] text-slate-500 truncate max-w-60">
                      {req.farmer?.fullName}
                    </div>
                  </td>
                  <td>
                    <div className="text-slate-800">{formatServiceType(req.serviceType)}</div>
                    <div className="text-[13px] text-slate-500">
                      {[
                        req.field?.cropType,
                        req.field?.area && t(`${req.field.area} acres`, `අක්කර ${req.field.area}`),
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={req.status} />
                    {isUrgent && (
                      <div className="text-[13px] mt-1 text-rose-700 pl-2.5 whitespace-nowrap">
                        {priorityLabel(t, req.priority)}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className={req.assignedPilot ? "text-slate-800" : "text-slate-400"}>
                      {req.assignedPilot?.fullName ?? dict.admin.dashboard.unassigned}
                    </div>
                    {note && (
                      <div
                        className={`text-[13px] ${
                          note.tone === "attention" ? "text-amber-800" : "text-slate-500"
                        }`}
                      >
                        {isSinhala ? note.si : note.en}
                      </div>
                    )}
                  </td>
                  <td className="!text-right whitespace-nowrap text-slate-800">
                    {money(getMission(req)?.payment?.totalAmount ?? req.estimatedCost)}
                  </td>
                  <td
                    className="!text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {req.status === "PENDING" && onAssignPilot && (
                        <Button size="sm" variant="primary" onClick={() => onAssignPilot(req)}>
                          {t("Assign", "පවරන්න")}
                        </Button>
                      )}
                      {onDeleteRequest && (
                        <IconButton
                          tone="danger"
                          label={`${dict.common.delete} ${req.requestCode}`}
                          onClick={() => onDeleteRequest(req)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </IconButton>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default RequestsTable;
