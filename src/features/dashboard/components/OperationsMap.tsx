import { useEffect, useMemo, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button, IconButton, StatusBadge } from "@/components/common";
import { MapControls, useMapExpand } from "@/components/common/AreaMap";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useLeaflet, type LeafletTileStyle } from "@/hooks/useLeaflet";
import { escapeHtml, formatServiceType, parseArea, type ParsedArea } from "@/utils";
import { formatDueDay, getStageNote } from "@/features/requests/utils/requestStage";
import type { ApiPilotItem, ApiServiceRequestItem } from "@/types";
import type { OpenStatus } from "../hooks/useOperations";

export const STATUS_COLOR: Record<OpenStatus, string> = {
  PENDING: "#b45309",
  ASSIGNED: "#2563c9",
  IN_PROGRESS: "#15794a",
};
const STATUSES = Object.keys(STATUS_COLOR) as OpenStatus[];

interface OperationsMapProps {
  jobs: ApiServiceRequestItem[];
  counts: Record<OpenStatus, number>;
  pilots: ApiPilotItem[];
  isLoading: boolean;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpenRequest: (id: number) => void;
  onAssign: (request: ApiServiceRequestItem) => void;
}

export function OperationsMap({
  jobs,
  counts,
  pilots,
  isLoading,
  selectedId,
  onSelect,
  onOpenRequest,
  onAssign,
}: OperationsMapProps) {
  const { dict, isSinhala } = useLanguage();
  const t = useText();
  const [hidden, setHidden] = useState<OpenStatus[]>([]);
  const [showAreas, setShowAreas] = useState(false);
  const [tileStyle, setTileStyle] = useState<LeafletTileStyle>("osm");
  const hasFitted = useRef(false);

  const { L, isReady, mapContainerRef, mapInstanceRef, layerGroupRef, invalidateSize } = useLeaflet(
    { zoom: 7, tileStyle },
  );
  const [expanded, setExpanded] = useMapExpand(invalidateSize);

  const places = useMemo(
    () =>
      jobs
        .map((job) => ({ job, area: parseArea(job.field?.locationCoordinates) }))
        .filter((p): p is { job: ApiServiceRequestItem; area: ParsedArea } => p.area !== null),
    [jobs],
  );
  const selected = jobs.find((j) => j.requestId === selectedId) ?? null;
  const unmapped = jobs.length - places.length;

  const labels: Record<OpenStatus, string> = {
    PENDING: dict.admin.requests.pending,
    ASSIGNED: dict.admin.requests.assigned,
    IN_PROGRESS: dict.admin.requests.inProgress,
  };

  useEffect(() => {
    const layers = layerGroupRef.current;
    const map = mapInstanceRef.current;
    if (!L || !isReady || !layers || !map) return;
    layers.clearLayers();

    if (showAreas) {
      for (const pilot of pilots) {
        const area = parseArea(pilot.serviceArea);
        if (!area?.polygon.length) continue;
        L.polygon(area.polygon, {
          color: "#323d36",
          weight: 1.5,
          dashArray: "5 5",
          fillOpacity: 0.05,
        })
          .bindTooltip(escapeHtml(pilot.fullName), { sticky: true })
          .addTo(layers);
      }
    }

    for (const { job, area } of places) {
      const status = job.status as OpenStatus;
      if (hidden.includes(status)) continue;
      const color = STATUS_COLOR[status];
      const isActive = job.requestId === selectedId;
      const pick = () => onSelect(job.requestId);

      if (area.polygon.length) {
        L.polygon(area.polygon, { color, weight: isActive ? 3 : 2, fillOpacity: 0.3 })
          .on("click", pick)
          .addTo(layers);
      }
      L.marker(area.center, {
        title: `${job.requestCode}, ${job.field?.fieldName ?? ""}`,
        alt: `${job.requestCode}, ${labels[status]}`,
        zIndexOffset: isActive ? 1000 : 0,
        icon: L.divIcon({
          className: "",
          iconSize: [14, 14],
          html: `<span class="job-pin${isActive ? " is-active" : ""}" style="background:${color}"></span>`,
        }),
      })
        .on("click", pick)
        .addTo(layers);
    }
    // labels only change with the language, which re-renders through dict
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [L, isReady, places, pilots, hidden, showAreas, selectedId, dict, onSelect]);

  // Frame every job once, when the first data arrives
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!L || !isReady || !map || hasFitted.current || places.length === 0) return;
    map.fitBounds(L.latLngBounds(places.map((p) => p.area.center)), {
      padding: [40, 40],
      maxZoom: 12,
      animate: false,
    });
    hasFitted.current = true;
  }, [L, isReady, places, mapInstanceRef]);

  // Bring a job picked from the queue or schedule into view
  useEffect(() => {
    const map = mapInstanceRef.current;
    const place = places.find((p) => p.job.requestId === selectedId);
    if (!map || !place || map.getBounds().pad(-0.1).contains(place.area.center)) return;
    map.panTo(place.area.center);
  }, [selectedId, places, mapInstanceRef]);

  const toggle = (status: OpenStatus) =>
    setHidden((list) =>
      list.includes(status) ? list.filter((s) => s !== status) : [...list, status],
    );
  const note = selected && getStageNote(selected);

  return (
    <section
      aria-label={t("Job map", "රැකියා සිතියම")}
      className={`overflow-hidden flex flex-col ${
        expanded ? "fixed inset-0 z-[9000] bg-white" : "card h-[540px]"
      }`}
    >
      <div className="flex flex-wrap items-center gap-1 px-4 min-h-16 py-2">
        {STATUSES.map((status) => {
          const isOn = !hidden.includes(status);
          return (
            <button
              key={status}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(status)}
              className={`btn h-9 px-3 rounded-full flex items-center gap-2 text-[13px] font-medium hover:bg-slate-100 ${
                isOn ? "text-slate-800" : "text-slate-400 line-through"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full transition-colors"
                style={{ background: isOn ? STATUS_COLOR[status] : "#c0cac3" }}
              />
              {labels[status]}
              <span className="tabular-nums text-slate-500">{counts[status]}</span>
            </button>
          );
        })}
        <label className="ml-auto h-8 px-2 flex items-center gap-2 text-[13px] text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={showAreas}
            onChange={(e) => setShowAreas(e.target.checked)}
            className="accent-emerald-700"
          />
          {t("Pilot areas", "නියමු ප්‍රදේශ")}
        </label>
      </div>

      <div className="relative flex-1 min-h-0 isolate">
        <div ref={mapContainerRef} className="absolute inset-0 !bg-slate-100" />
        {(isLoading || !isReady) && (
          <div className="skeleton absolute inset-0 z-[400] !rounded-none" />
        )}
        <MapControls
          onZoom={(step) =>
            mapInstanceRef.current?.setZoom(mapInstanceRef.current.getZoom() + step)
          }
          satellite={tileStyle === "satellite"}
          onToggleSatellite={() => setTileStyle((s) => (s === "satellite" ? "osm" : "satellite"))}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((v) => !v)}
        />
        {!isLoading && jobs.length === 0 && (
          <p className="absolute top-3 left-3 z-[500] floating px-4 py-2.5 text-sm text-slate-700">
            {t("No open jobs", "විවෘත රැකියා නැත")}
          </p>
        )}
        {unmapped > 0 && !selected && (
          <p className="absolute bottom-3 left-3 z-[500] floating px-3 py-2 text-[13px] text-slate-600">
            {t(`${unmapped} without a location`, `ස්ථානයක් නැති ${unmapped}`)}
          </p>
        )}
        {selected && (
          <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:w-80 z-[500] floating p-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {selected.field?.fieldName || selected.requestCode}
                </p>
                <p className="text-[13px] text-slate-500 truncate">
                  {[selected.farmer?.fullName, selected.field?.district].filter(Boolean).join(", ")}
                </p>
              </div>
              <IconButton
                label={t("Close", "වසන්න")}
                onClick={() => onSelect(null)}
                className="-mt-1 -mr-1"
              >
                <X className="w-4 h-4" />
              </IconButton>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-slate-700">
              <StatusBadge status={selected.status} />
              <span>{formatServiceType(selected.serviceType)}</span>
              <span>{formatDueDay(selected.preferredDate, isSinhala)}</span>
            </div>
            {(selected.assignedPilot || note) && (
              <p className="mt-1.5 text-[13px] text-slate-600">
                {[selected.assignedPilot?.fullName, note && (isSinhala ? note.si : note.en)]
                  .filter(Boolean)
                  .join(": ")}
              </p>
            )}
            <div className="mt-3 flex gap-2">
              {selected.status === "PENDING" && (
                <Button size="sm" variant="primary" onClick={() => onAssign(selected)}>
                  {t("Assign pilot", "නියමුවා පවරන්න")}
                </Button>
              )}
              <Button size="sm" onClick={() => onOpenRequest(selected.requestId)}>
                {t("Open request", "ඉල්ලීම විවෘත කරන්න")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
