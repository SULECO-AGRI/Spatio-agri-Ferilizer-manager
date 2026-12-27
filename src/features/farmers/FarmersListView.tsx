import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  ConfirmDelete,
  EmptyState,
  ErrorBanner,
  IconButton,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  SkeletonRows,
  TableToolbar,
  Toast,
  type ToastData,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import type { TabId } from "@/types";
import { useFarmers } from "./hooks/useFarmers";
import { FarmerProfileView } from "./FarmerProfileView";

interface FarmersListViewProps {
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

export function FarmersListView({ selectedId, onSelect, onOpen }: FarmersListViewProps) {
  const { dict } = useLanguage();
  const t = useText();
  const state = useFarmers();
  const [deleting, setDeleting] = useState<{ userId: number; fullName: string } | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const labels = dict.admin.farmers;

  return (
    <>
      {selectedId !== null ? (
        <FarmerProfileView
          farmerId={selectedId}
          onBack={() => onSelect(null)}
          onDelete={setDeleting}
          onOpen={onOpen}
        />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={labels.title}
            meta={state.isLoading ? undefined : state.total}
            actions={
              <RefreshButton
                onRefresh={state.refetch}
                isFetching={state.isFetching}
                label={dict.common.refresh}
              />
            }
          />
          {state.isError && (
            <ErrorBanner
              message={t("Farmers could not be loaded.", "ගොවීන් පූරණය කළ නොහැකි විය.")}
              onRetry={state.refetch}
            />
          )}
          <Panel flush>
            <TableToolbar
              searchQuery={state.searchQuery}
              onSearchChange={state.setSearchQuery}
              searchPlaceholder={t("Name, phone or address", "නම, දුරකථනය හෝ ලිපිනය")}
            />
            {!state.isLoading && state.farmers.length === 0 ? (
              !state.isError && <EmptyState title={labels.noFarmers} />
            ) : (
              <div
                className={`overflow-x-auto ${state.isFetching && !state.isLoading ? "opacity-60" : ""}`}
              >
                <table className="data-table min-w-[820px]" aria-busy={state.isLoading}>
                  <thead>
                    <tr>
                      <th>{labels.farmer}</th>
                      <th>{labels.contact}</th>
                      <th>{t("Address", "ලිපිනය")}</th>
                      <th className="!text-right">{labels.fieldsRegistered}</th>
                      <th className="!text-right">{dict.admin.fields.area}</th>
                      <th className="!text-right">{t("Requests", "ඉල්ලීම්")}</th>
                      <th>
                        <span className="sr-only">{dict.common.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.isLoading ? (
                      <SkeletonRows rows={6} cols={7} />
                    ) : (
                      state.farmers.map((farmer) => (
                        <tr
                          key={farmer.userId}
                          className="is-link"
                          onClick={() => onSelect(farmer.userId)}
                        >
                          <td>
                            <button
                              type="button"
                              className="text-left font-medium text-slate-900 hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect(farmer.userId);
                              }}
                            >
                              {farmer.fullName}
                            </button>
                            <div className="text-[13px] text-slate-500">{farmer.nic}</div>
                          </td>
                          <td>
                            <div className="text-slate-800">{farmer.mobile}</div>
                            <div className="text-[13px] text-slate-500">{farmer.email}</div>
                          </td>
                          <td className="text-slate-700 max-w-64 truncate">
                            {farmer.address || "–"}
                          </td>
                          <td className="!text-right">{farmer.totalFields ?? 0}</td>
                          <td className="!text-right whitespace-nowrap">
                            {t(
                              `${+Number(farmer.totalArea ?? 0).toFixed(1)} acres`,
                              `අක්කර ${+Number(farmer.totalArea ?? 0).toFixed(1)}`,
                            )}
                          </td>
                          <td className="!text-right">{farmer.totalServiceRequests ?? 0}</td>
                          <td className="!text-right" onClick={(e) => e.stopPropagation()}>
                            <IconButton
                              tone="danger"
                              label={`${dict.common.delete} ${farmer.fullName}`}
                              onClick={() => setDeleting(farmer)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </IconButton>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={state.page}
              limit={state.limit}
              total={state.total}
              totalPages={state.totalPages}
              onPageChange={state.setPage}
              onLimitChange={(n) => {
                state.setLimit(n);
                state.setPage(1);
              }}
            />
          </Panel>
        </div>
      )}

      <ConfirmDelete
        open={deleting !== null}
        title={t(`Delete ${deleting?.fullName}?`, `${deleting?.fullName} මකන්නද?`)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await state.deleteFarmer(deleting.userId);
          if (selectedId === deleting.userId) onSelect(null);
          setToast({ message: t("Farmer deleted", "ගොවියා මකන ලදී") });
        }}
      >
        {t(
          "Their account, fields and requests will be removed. This cannot be undone.",
          "ඔවුන්ගේ ගිණුම, බිම් සහ ඉල්ලීම් ඉවත් වේ. මෙය ආපසු හැරවිය නොහැක.",
        )}
      </ConfirmDelete>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

export default FarmersListView;
