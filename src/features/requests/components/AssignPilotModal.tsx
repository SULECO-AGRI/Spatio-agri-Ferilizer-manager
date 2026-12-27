import { useEffect, useMemo, useState } from "react";
import {
  Button,
  EmptyState,
  ErrorBanner,
  Modal,
  Skeleton,
  errorMessage,
} from "@/components/common";
import { useText } from "@/hooks/useText";
import { formatDate, formatServiceType } from "@/utils";
import type { ApiServiceRequestItem, CandidatePilot } from "@/types/request";
import { useAssignPilotMutation, useGetCandidatePilotsQuery } from "../api/requestApi";

interface AssignPilotModalProps {
  isOpen: boolean;
  request: ApiServiceRequestItem | null;
  onClose: () => void;
  onAssignSuccess: (updatedRequest: ApiServiceRequestItem, candidate: CandidatePilot) => void;
}

type SortOption = "match" | "distance" | "rating" | "missions";

const comparators: Record<SortOption, (a: CandidatePilot, b: CandidatePilot) => number> = {
  match: (a, b) => b.matchScore - a.matchScore,
  distance: (a, b) => a.distanceKm - b.distanceKm,
  rating: (a, b) => b.rating - a.rating,
  missions: (a, b) => (b.completedMissions ?? 0) - (a.completedMissions ?? 0),
};

export function AssignPilotModal({
  isOpen,
  request,
  onClose,
  onAssignSuccess,
}: AssignPilotModalProps) {
  const t = useText();
  const [sortBy, setSortBy] = useState<SortOption>("match");
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [assignError, setAssignError] = useState<string | null>(null);

  const {
    currentData: candidates,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetCandidatePilotsQuery(request?.requestId ?? 0, {
    skip: !isOpen || !request,
    refetchOnMountOrArgChange: true,
  });
  const [assignPilot] = useAssignPilotMutation();

  useEffect(() => {
    if (isOpen) {
      setSortBy("match");
      setAssignError(null);
    }
  }, [isOpen, request?.requestId]);

  const sorted = useMemo(
    () => [...(candidates ?? [])].sort(comparators[sortBy]),
    [candidates, sortBy],
  );

  const handleAssign = async (pilot: CandidatePilot) => {
    if (!request) return;
    setAssigningId(pilot.pilotId);
    setAssignError(null);
    try {
      const updated = await assignPilot({
        requestId: request.requestId,
        pilotId: pilot.pilotId,
      }).unwrap();
      onAssignSuccess(updated, pilot);
      onClose();
    } catch (err) {
      setAssignError(
        errorMessage(
          err,
          t("Could not assign this pilot. Try again.", "පැවරීමට නොහැකි විය. නැවත උත්සාහ කරන්න."),
        ),
      );
    } finally {
      setAssigningId(null);
    }
  };

  return (
    <Modal
      open={isOpen && request !== null}
      flush
      busy={assigningId !== null}
      onClose={onClose}
      title={t("Assign a pilot", "නියමුවෙකු පවරන්න")}
      subtitle={
        request && (
          <>
            {request.field?.fieldName || request.requestCode}
            {", "}
            {formatServiceType(request.serviceType).toLowerCase()}
            {", "}
            {formatDate(request.preferredDate)}
          </>
        )
      }
    >
      {(assignError || isError) && (
        <div className="px-6 pb-3">
          <ErrorBanner
            message={
              assignError ??
              errorMessage(error, t("Could not load pilots.", "නියමුවන් පූරණය කළ නොහැකි විය."))
            }
            onRetry={assignError ? undefined : refetch}
          />
        </div>
      )}

      {isFetching && !candidates ? (
        <div aria-busy="true">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-slate-100">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3.5 w-48" />
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      ) : sorted.length === 0 ? (
        !isError && (
          <EmptyState
            title={t("No pilots cover this field", "මෙම බිම ආවරණය කරන නියමුවන් නැත")}
            description={t(
              "Only active pilots whose service area includes the field are listed.",
              "මෙම බිම සේවා ප්‍රදේශයට අයත් ක්‍රියාකාරී නියමුවන් පමණක් පෙන්වයි.",
            )}
          />
        )
      ) : (
        <>
          <div className="flex items-center justify-between px-6 py-2.5 border-b border-slate-100 text-[13px] text-slate-500">
            <span>
              {t(
                `${sorted.length} ${sorted.length === 1 ? "pilot" : "pilots"} in range`,
                `පරාසය තුළ නියමුවන් ${sorted.length}`,
              )}
            </span>
            <select
              aria-label={t("Sort pilots", "නියමුවන් පෙළගස්වන්න")}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="control !h-9 !text-[13px]"
            >
              <option value="match">{t("Best match", "හොඳම ගැළපීම")}</option>
              <option value="distance">{t("Nearest", "ආසන්නතම")}</option>
              <option value="rating">{t("Highest rated", "ඉහළම ඇගයුම")}</option>
              <option value="missions">{t("Most jobs", "වැඩිම රැකියා")}</option>
            </select>
          </div>
          <ul>
            {sorted.map((pilot) => {
              const score = Math.round(pilot.matchScore);
              return (
                <li
                  key={pilot.pilotId}
                  className="flex items-center gap-4 px-6 py-3.5 border-b border-slate-100 last:border-0"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{pilot.fullName}</p>
                    <p className="text-[13px] text-slate-500">
                      {t(`${pilot.distanceKm} km away`, `කි.මී. ${pilot.distanceKm}`)}
                      {", "}
                      {pilot.rating > 0
                        ? t(`rated ${pilot.rating.toFixed(1)}`, `ඇගයුම ${pilot.rating.toFixed(1)}`)
                        : t("not rated yet", "තවම ඇගයුම් නැත")}
                      {", "}
                      {t(
                        `${pilot.completedMissions ?? 0} jobs done`,
                        `රැකියා ${pilot.completedMissions ?? 0}`,
                      )}
                    </p>
                  </div>
                  <div className="w-24 hidden sm:block" title={t("Match score", "ගැළපීමේ ලකුණු")}>
                    <div className="text-[13px] text-slate-700 mb-1">
                      {t(`${score}% match`, `${score}% ගැළපේ`)}
                    </div>
                    <div className="h-1 rounded-full bg-slate-200">
                      <div
                        className="h-1 rounded-full bg-emerald-600"
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    busy={assigningId === pilot.pilotId}
                    disabled={assigningId !== null}
                    onClick={() => handleAssign(pilot)}
                  >
                    {t("Assign", "පවරන්න")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Modal>
  );
}

export default AssignPilotModal;
