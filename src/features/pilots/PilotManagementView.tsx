import { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  ConfirmDelete,
  EmptyState,
  ErrorBanner,
  FilterPills,
  IconButton,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  SkeletonRows,
  StatusBadge,
  TableToolbar,
  Toast,
  errorMessage,
  type ToastData,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import type { ApiPilotItem, TabId } from "@/types";
import { pilotFilterTabs, readRating, usePilots } from "./hooks/usePilots";
import { PilotDetailsView } from "./PilotDetailsView";

interface PilotManagementViewProps {
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

export function PilotManagementView({ selectedId, onSelect, onOpen }: PilotManagementViewProps) {
  const { dict, isSinhala } = useLanguage();
  const t = useText();
  const state = usePilots();
  const [deleting, setDeleting] = useState<{ userId: number; fullName: string } | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const labels = dict.admin.pilots;

  const toggleStatus = async (pilot: ApiPilotItem) => {
    const next = pilot.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    try {
      await state.updateStatus(pilot.userId, next);
      setToast({
        message:
          next === "ACTIVE"
            ? t(`${pilot.fullName} can take jobs again`, `${pilot.fullName} නැවත ක්‍රියාකාරීයි`)
            : t(`${pilot.fullName} will not be offered jobs`, `${pilot.fullName} අක්‍රිය කරන ලදී`),
      });
    } catch (err) {
      setToast({
        type: "error",
        message: errorMessage(
          err,
          t("Could not change the status.", "තත්ත්වය වෙනස් කළ නොහැකි විය."),
        ),
      });
    }
  };

  return (
    <>
      {selectedId !== null ? (
        <PilotDetailsView
          pilotId={selectedId}
          onBack={() => onSelect(null)}
          onDelete={setDeleting}
          onOpen={onOpen}
        />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={dict.admin.tabs.pilots}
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
              message={t("Pilots could not be loaded.", "නියමුවන් පූරණය කළ නොහැකි විය.")}
              onRetry={state.refetch}
            />
          )}
          <Panel flush>
            <TableToolbar
              searchQuery={state.searchQuery}
              onSearchChange={state.setSearchQuery}
              searchPlaceholder={t("Name, phone or licence", "නම, දුරකථනය හෝ බලපත්‍රය")}
            >
              <FilterPills
                items={pilotFilterTabs}
                active={state.activeFilter}
                onChange={state.setActiveFilter}
              />
            </TableToolbar>
            {!state.isLoading && state.pilots.length === 0 ? (
              !state.isError && <EmptyState title={labels.noPilots} />
            ) : (
              <div
                className={`overflow-x-auto ${state.isFetching && !state.isLoading ? "opacity-60" : ""}`}
              >
                <table className="data-table min-w-[900px]" aria-busy={state.isLoading}>
                  <thead>
                    <tr>
                      <th>{dict.admin.requests.pilot}</th>
                      <th>{dict.admin.farmers.contact}</th>
                      <th>{dict.common.status}</th>
                      <th className="!text-right">{t("Open jobs", "විවෘත රැකියා")}</th>
                      <th className="!text-right">{t("Completed", "නිම කළ")}</th>
                      <th className="!text-right">{t("Flight hours", "පියාසැරි පැය")}</th>
                      <th className="!text-right">{labels.rating}</th>
                      <th>{t("Takes jobs", "රැකියා ගනී")}</th>
                      <th>
                        <span className="sr-only">{dict.common.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.isLoading ? (
                      <SkeletonRows rows={6} cols={9} />
                    ) : (
                      state.pilots.map((pilot) => (
                        <tr
                          key={pilot.userId}
                          className="is-link"
                          onClick={() => onSelect(pilot.userId)}
                        >
                          <td>
                            <button
                              type="button"
                              className="text-left font-medium text-slate-900 hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect(pilot.userId);
                              }}
                            >
                              {pilot.fullName}
                            </button>
                            <div className="text-[13px] text-slate-500">{pilot.licenceNumber}</div>
                          </td>
                          <td>
                            <div className="text-slate-800">{pilot.mobile}</div>
                            <div className="text-[13px] text-slate-500">{pilot.email}</div>
                          </td>
                          <td>
                            <StatusBadge status={pilot.status} />
                          </td>
                          <td className="!text-right">{pilot.activeMissionsCount}</td>
                          <td className="!text-right">{pilot.completedMissions}</td>
                          <td className="!text-right">{pilot.totalFlightHours}</td>
                          <td className="!text-right">{readRating(pilot)?.toFixed(1) ?? "–"}</td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <Switch
                              checked={pilot.status === "ACTIVE" || pilot.status === "ON_MISSION"}
                              disabled={
                                pilot.status === "ON_MISSION" ||
                                state.busyIds.includes(pilot.userId)
                              }
                              label={t(
                                `${pilot.fullName} takes jobs`,
                                `${pilot.fullName} රැකියා ගනී`,
                              )}
                              onChange={() => toggleStatus(pilot)}
                            />
                          </td>
                          <td className="!text-right" onClick={(e) => e.stopPropagation()}>
                            <IconButton
                              tone="danger"
                              label={`${dict.common.delete} ${pilot.fullName}`}
                              onClick={() => setDeleting(pilot)}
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
        title={isSinhala ? `${deleting?.fullName} මකන්නද?` : `Delete ${deleting?.fullName}?`}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await state.deletePilot(deleting.userId);
          if (selectedId === deleting.userId) onSelect(null);
          setToast({ message: t("Pilot deleted", "නියමුවා මකන ලදී") });
        }}
      >
        {t(
          "Their account will be removed. Pilots with open jobs cannot be deleted. This cannot be undone.",
          "ඔවුන්ගේ ගිණුම ඉවත් වේ. විවෘත රැකියා ඇති නියමුවන් මැකිය නොහැක. මෙය ආපසු හැරවිය නොහැක.",
        )}
      </ConfirmDelete>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

interface SwitchProps {
  checked: boolean;
  disabled?: boolean;
  label: string;
  onChange: () => void;
}

function Switch({ checked, disabled, label, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={`relative block w-9 h-5 rounded-full transition-colors disabled:opacity-50 ${
        checked ? "bg-emerald-700" : "bg-slate-300"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
          checked ? "translate-x-4" : ""
        }`}
      />
    </button>
  );
}

export default PilotManagementView;
