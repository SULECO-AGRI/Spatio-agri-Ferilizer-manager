import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Layers, Maximize2, Minimize2, Minus, Plus } from "lucide-react";
import { useLeaflet, type LeafletTileStyle } from "@/hooks/useLeaflet";
import { useText } from "@/hooks/useText";
import { escapeHtml, parseArea } from "@/utils/geo";
import { IconButton } from "./Button";

interface MapControlsProps {
  onZoom: (step: 1 | -1) => void;
  satellite: boolean;
  onToggleSatellite: () => void;
  expanded: boolean;
  onToggleExpanded: () => void;
  mapsUrl?: string;
}

/** Zoom, satellite and full-screen buttons shared by every admin map */
export function MapControls({
  onZoom,
  satellite,
  onToggleSatellite,
  expanded,
  onToggleExpanded,
  mapsUrl,
}: MapControlsProps) {
  const t = useText();
  return (
    <div className="absolute top-3 right-3 z-[500] floating flex flex-col p-1 [&>*]:rounded-xl">
      <IconButton label={t("Zoom in", "විශාල කරන්න")} onClick={() => onZoom(1)}>
        <Plus className="w-4 h-4" />
      </IconButton>
      <IconButton label={t("Zoom out", "කුඩා කරන්න")} onClick={() => onZoom(-1)}>
        <Minus className="w-4 h-4" />
      </IconButton>
      <IconButton
        label={satellite ? t("Street map", "වීදි සිතියම") : t("Satellite", "චන්ද්‍රිකා දසුන")}
        aria-pressed={satellite}
        onClick={onToggleSatellite}
        className={satellite ? "bg-emerald-100 !text-emerald-900" : ""}
      >
        <Layers className="w-4 h-4" />
      </IconButton>
      <IconButton
        label={
          expanded
            ? t("Exit full screen", "පූර්ණ තිරයෙන් ඉවත් වන්න")
            : t("Full screen", "පූර්ණ තිරය")
        }
        onClick={onToggleExpanded}
      >
        {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </IconButton>
      {mapsUrl && (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={t("Open in Google Maps", "Google Maps හි විවෘත කරන්න")}
          aria-label={t("Open in Google Maps", "Google Maps හි විවෘත කරන්න")}
          className="w-9 h-9 rounded-xl transition-colors flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <ExternalLink className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

/** Full-screen state for a map: closes on Escape and lets Leaflet re-measure */
export function useMapExpand(invalidateSize: () => void) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    const timer = setTimeout(invalidateSize, 60);
    if (!expanded) return () => clearTimeout(timer);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [expanded, invalidateSize]);
  return [expanded, setExpanded] as const;
}

interface AreaMapProps {
  /** Raw coordinates as stored by the API */
  area: unknown;
  label: string;
  /** Dashed outline, for a pilot's service area rather than a field */
  dashed?: boolean;
  className?: string;
}

/** One boundary on a map. */
export function AreaMap({ area, label, dashed = false, className = "h-80" }: AreaMapProps) {
  const t = useText();
  const [tileStyle, setTileStyle] = useState<LeafletTileStyle>(dashed ? "osm" : "satellite");
  const parsed = useMemo(() => parseArea(area), [area]);
  const fittedRef = useRef<unknown>(null);

  const { L, isReady, mapContainerRef, mapInstanceRef, layerGroupRef, invalidateSize } = useLeaflet(
    { center: parsed?.center, zoom: 13, tileStyle },
  );
  const [expanded, setExpanded] = useMapExpand(invalidateSize);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layers = layerGroupRef.current;
    if (!L || !isReady || !map || !layers || !parsed) return;
    layers.clearLayers();

    const color = tileStyle === "satellite" ? "#ffffff" : "#15794a";
    if (parsed.polygon.length) {
      const shape = L.polygon(parsed.polygon, {
        color,
        weight: 2,
        fillColor: "#258c58",
        fillOpacity: dashed ? 0.12 : 0.3,
        dashArray: dashed ? "6 5" : undefined,
      })
        .bindTooltip(escapeHtml(label))
        .addTo(layers);
      if (fittedRef.current !== parsed) {
        map.fitBounds(shape.getBounds(), { padding: [32, 32], maxZoom: 17, animate: false });
      }
    } else {
      L.circleMarker(parsed.center, {
        radius: 8,
        color: "#fff",
        weight: 2,
        fillColor: "#15794a",
        fillOpacity: 1,
      })
        .bindTooltip(escapeHtml(label))
        .addTo(layers);
      if (fittedRef.current !== parsed) map.setView(parsed.center, 14, { animate: false });
    }
    fittedRef.current = parsed;
  }, [L, isReady, parsed, label, dashed, tileStyle, mapInstanceRef, layerGroupRef]);

  if (!parsed) {
    return (
      <div className="h-32 flex items-center justify-center text-sm text-slate-500 bg-slate-50">
        {t("No boundary has been drawn", "මායිමක් ඇඳ නැත")}
      </div>
    );
  }

  return (
    <div className={`isolate ${expanded ? "fixed inset-0 z-[9000]" : `relative ${className}`}`}>
      <div ref={mapContainerRef} className="w-full h-full !bg-slate-100" />
      <MapControls
        onZoom={(step) => mapInstanceRef.current?.setZoom(mapInstanceRef.current.getZoom() + step)}
        satellite={tileStyle === "satellite"}
        onToggleSatellite={() => setTileStyle((s) => (s === "satellite" ? "osm" : "satellite"))}
        expanded={expanded}
        onToggleExpanded={() => setExpanded((v) => !v)}
        mapsUrl={`https://www.google.com/maps?q=${parsed.center[0]},${parsed.center[1]}`}
      />
    </div>
  );
}
