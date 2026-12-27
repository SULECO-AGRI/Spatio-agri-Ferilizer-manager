import { useState } from "react";
import {
  Button,
  ConfirmDelete,
  DetailSkeleton,
  EmptyState,
  ErrorBanner,
  FilterPills,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  TableToolbar,
  Toast,
  type ToastData,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import type { ApiServiceRequestItem, TabId } from "@/types";
import { useServiceRequests, requestFilterTabs } from "./hooks/useServiceRequests";
import { PRIORITIES } from "./options";
import { RequestsTable } from "./components/RequestsTable";
import { RequestDetailsView } from "./RequestDetailsView";
import { AssignPilotModal } from "./components/AssignPilotModal";
import { CreateServiceRequestModal } from "./components/CreateServiceRequestModal";

interface ServiceRequestsViewProps {
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

export function ServiceRequestsView({ selectedId, onSelect, onOpen }: ServiceRequestsViewProps) {
  const { dict } = useLanguage();
  const t = useText();
  const state = useServiceRequests({ selectedId, onSelect });
  const { summary, pagination } = state;

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [assigning, setAssigning] = useState<ApiServiceRequestItem | null>(null);
  const [deleting, setDeleting] = useState<ApiServiceRequestItem | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  const labels = dict.admin.requests;
  const filterLabels = {
    All: dict.common.all,
    Pending: labels.pending,
    Assigned: labels.assigned,
    "In Progress": labels.inProgress,
    Completed: labels.completed,
    Cancelled: labels.cancelled,
  };
  const counts = {
    All:
      summary.totalPending +
      summary.totalAssigned +
      summary.totalInProgress +
      summary.totalCompleted +
      summary.totalCancelled,
    Pending: summary.totalPending,
    Assigned: summary.totalAssigned,
    "In Progress": summary.totalInProgress,
    Completed: summary.totalCompleted,
    Cancelled: summary.totalCancelled,
  };

  return (
    <>
      {selectedId !== null ? (
        state.selectedRequest ? (
          <RequestDetailsView
            request={state.selectedRequest}
            onBack={() => onSelect(null)}
            onAssignPilot={setAssigning}
            onDelete={setDeleting}
            onOpen={onOpen}
          />
        ) : state.isDetailsLoading ? (
          <DetailSkeleton />
        ) : (
          <EmptyState
            title={t("This request could not be opened", "මෙම ඉල්ලීම විවෘත කළ නොහැකි විය")}
            actionText={t("Back to requests", "ඉල්ලීම් වෙත ආපසු")}
            onAction={() => onSelect(null)}
          />
        )
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={labels.title}
            actions={
              <>
                <RefreshButton
                  onRefresh={state.refetch}
                  isFetching={state.isFetching}
                  label={dict.common.refresh}
                />
                <Button variant="primary" onClick={() => setIsCreateOpen(true)}>
                  {labels.newRequest}
                </Button>
              </>
            }
          />

          {state.isError && <ErrorBanner message={state.error} onRetry={state.refetch} />}

          <Panel flush>
            <TableToolbar
              searchQuery={state.searchQuery}
              onSearchChange={state.setSearchQuery}
              searchPlaceholder={t("Farmer, field or request ID", "ගොවියා, බිම හෝ ඉල්ලීම් අංකය")}
              actions={
                <select
                  value={state.priorityFilter}
                  onChange={(e) => {
                    state.setPriorityFilter(e.target.value);
                    state.setPage(1);
                  }}
                  className="control !rounded-full"
                  aria-label={labels.priority}
                >
                  <option value="ALL">{t("Any priority", "ඕනෑම ප්‍රමුඛතාවක්")}</option>
                  {PRIORITIES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {t(p.en, p.si)}
                    </option>
                  ))}
                </select>
              }
            >
              <FilterPills
                items={requestFilterTabs}
                active={state.activeFilter}
                onChange={state.setActiveFilter}
                formatLabel={(tab) => filterLabels[tab]}
                counts={state.isLoading || state.isError ? undefined : counts}
              />
            </TableToolbar>
            <div className={state.isFetching && !state.isLoading ? "opacity-60" : ""}>
              {!(state.isError && state.requests.length === 0) && (
                <RequestsTable
                  requests={state.requests}
                  isLoading={state.isLoading}
                  sortOrder={state.sortOrder}
                  onToggleSort={state.toggleSort}
                  onSelectRequest={onSelect}
                  onAssignPilot={setAssigning}
                  onDeleteRequest={setDeleting}
                />
              )}
            </div>
            <Pagination
              page={state.page}
              limit={state.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              onPageChange={state.setPage}
              onLimitChange={(n) => {
                state.setLimit(n);
                state.setPage(1);
              }}
            />
          </Panel>
        </div>
      )}

      <CreateServiceRequestModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSuccess={(created) =>
          setToast({
            message: t(
              `Request ${created?.requestCode ?? ""} created`,
              `ඉල්ලීම ${created?.requestCode ?? ""} සාදන ලදී`,
            ),
          })
        }
      />
      <AssignPilotModal
        isOpen={assigning !== null}
        request={assigning}
        onClose={() => setAssigning(null)}
        onAssignSuccess={(_request, pilot) =>
          setToast({
            message: t(
              `${pilot.fullName} assigned to ${assigning?.requestCode ?? ""}`,
              `${pilot.fullName} පවරන ලදී`,
            ),
          })
        }
      />
      <ConfirmDelete
        open={deleting !== null}
        title={t(
          `Delete ${deleting?.requestCode ?? ""}?`,
          `${deleting?.requestCode ?? ""} මකන්නද?`,
        )}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await state.deleteRequest(deleting.requestId);
          setToast({ message: t("Request deleted", "ඉල්ලීම මකන ලදී") });
        }}
      >
        {t(
          `The request from ${deleting?.farmer?.fullName ?? "this farmer"} and its schedule will be removed. This cannot be undone.`,
          `${deleting?.farmer?.fullName ?? ""} ගේ ඉල්ලීම සහ එහි කාලසටහන ඉවත් වේ. මෙය ආපසු හැරවිය නොහැක.`,
        )}
      </ConfirmDelete>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

export default ServiceRequestsView;
