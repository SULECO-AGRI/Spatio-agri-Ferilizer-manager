import { useEffect, useRef, useState } from "react";
import { Search, Undo2 } from "lucide-react";
import { Button } from "@/components/common";
import { MapControls, useMapExpand } from "@/components/common/AreaMap";
import { useLeaflet, type LeafletTileStyle } from "@/hooks/useLeaflet";
import { useText } from "@/hooks/useText";
import type { LatLng } from "@/utils";

interface PlaceResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface FieldLocationMapPickerProps {
  /** The saved boundary; the map opens on it */
  initialPoints: LatLng[];
  points: LatLng[];
  onChange: (points: LatLng[]) => void;
  /** Where to look before the first corner is placed */
  nearby: LatLng[];
}

/** Draw a field boundary: click to add corners, drag a corner to move it. */
export function FieldLocationMapPicker({
  initialPoints,
  points,
  onChange,
  nearby,
}: FieldLocationMapPickerProps) {
  const t = useText();
  const [tileStyle, setTileStyle] = useState<LeafletTileStyle>("satellite");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PlaceResult[] | null>(null);
  const [searchState, setSearchState] = useState<"idle" | "busy" | "error">("idle");

  // Leaflet handlers are bound once, so they read the latest values from here
  const latest = useRef({ points, onChange });
  latest.current = { points, onChange };
  const startedWith = useRef(initialPoints);

  const { L, isReady, mapContainerRef, mapInstanceRef, layerGroupRef, invalidateSize } = useLeaflet(
    {
      center: initialPoints[0],
      ...(initialPoints.length > 0 && { zoom: 16 }),
      tileStyle,
    },
  );
  const [expanded, setExpanded] = useMapExpand(invalidateSize);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!L || !isReady || !map) return;
    if (startedWith.current.length > 1) {
      map.fitBounds(L.latLngBounds(startedWith.current), { padding: [40, 40], animate: false });
    }
    const addCorner = (e: { latlng: { lat: number; lng: number } }) => {
      const corner: LatLng = [Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6))];
      latest.current.onChange([...latest.current.points, corner]);
    };
    map.on("click", addCorner);
    return () => {
      map.off("click", addCorner);
    };
  }, [L, isReady, mapInstanceRef]);

  // Show the area the company already works in until the first corner is placed
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!L || !isReady || !map || !nearby.length) return;
    if (startedWith.current.length || latest.current.points.length) return;
    map.fitBounds(L.latLngBounds(nearby), { padding: [40, 40], maxZoom: 13, animate: false });
  }, [L, nearby, isReady, mapInstanceRef]);

  useEffect(() => {
    const layers = layerGroupRef.current;
    if (!L || !isReady || !layers) return;
    layers.clearLayers();
    const style = { color: "#fff", weight: 2, fillColor: "#258c58", fillOpacity: 0.35 };
    const shape =
      points.length >= 3
        ? L.polygon(points, { ...style, interactive: false }).addTo(layers)
        : points.length === 2
          ? L.polyline(points, { ...style, interactive: false }).addTo(layers)
          : null;

    points.forEach((point, i) => {
      const move = (lat: number, lng: number) =>
        latest.current.points.map((p, j) => (j === i ? ([lat, lng] as LatLng) : p));
      L.marker(point, {
        draggable: true,
        icon: L.divIcon({
          className: "",
          iconSize: [14, 14],
          html: '<span class="job-pin" style="background:#15794a"></span>',
        }),
      })
        .on("drag", (e) => {
          const { lat, lng } = (e.target as ReturnType<typeof L.marker>).getLatLng();
          shape?.setLatLngs(move(lat, lng));
        })
        .on("dragend", (e) => {
          const { lat, lng } = (e.target as ReturnType<typeof L.marker>).getLatLng();
          latest.current.onChange(move(Number(lat.toFixed(6)), Number(lng.toFixed(6))));
        })
        .addTo(layers);
    });
  }, [L, isReady, points, layerGroupRef]);

  const search = async () => {
    const q = query.trim();
    if (q.length < 2) return;
    setSearchState("busy");
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&countrycodes=lk&limit=5&q=${encodeURIComponent(q)}`,
        { headers: { "Accept-Language": "en" } },
      );
      if (!res.ok) throw new Error(String(res.status));
      setResults(await res.json());
      setSearchState("idle");
    } catch {
      setResults(null);
      setSearchState("error");
    }
  };

  return (
    <div>
      <div className="relative flex gap-2 mb-2">
        <input
          type="text"
          value={query}
          aria-label={t("Find a place on the map", "සිතියමේ ස්ථානයක් සොයන්න")}
          placeholder={t("Find a town or village", "නගරයක් හෝ ගමක් සොයන්න")}
          onChange={(e) => {
            setQuery(e.target.value);
            setResults(null);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            // Do not submit the surrounding form
            e.preventDefault();
            search();
          }}
          className="input"
        />
        <Button
          icon={<Search className="w-4 h-4" />}
          busy={searchState === "busy"}
          onClick={search}
        >
          {t("Find", "සොයන්න")}
        </Button>
        {results && (
          <ul className="absolute left-0 right-0 top-full mt-1 z-[1100] floating p-1.5 max-h-48 overflow-y-auto">
            {results.length === 0 && (
              <li className="px-3 py-1.5 text-sm text-slate-500">
                {t("No place found", "ස්ථානයක් හමු නොවීය")}
              </li>
            )}
            {results.map((place) => (
              <li key={place.place_id}>
                <button
                  type="button"
                  onClick={() => {
                    mapInstanceRef.current?.setView([Number(place.lat), Number(place.lon)], 15);
                    setResults(null);
                  }}
                  className="w-full px-3 py-2 rounded-[10px] text-left text-sm truncate hover:bg-slate-100"
                >
                  {place.display_name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {searchState === "error" && (
        <p role="alert" className="mb-2 text-[13px] text-rose-700">
          {t("Place search is not available right now.", "ස්ථාන සෙවීම දැන් කළ නොහැක.")}
        </p>
      )}

      <div
        className={`isolate overflow-hidden ${
          expanded ? "fixed inset-0 z-[9000]" : "relative h-72 rounded-lg border border-slate-300"
        }`}
      >
        <div ref={mapContainerRef} className="w-full h-full !cursor-crosshair !bg-slate-100" />
        <MapControls
          onZoom={(step) =>
            mapInstanceRef.current?.setZoom(mapInstanceRef.current.getZoom() + step)
          }
          satellite={tileStyle === "satellite"}
          onToggleSatellite={() => setTileStyle((s) => (s === "satellite" ? "osm" : "satellite"))}
          expanded={expanded}
          onToggleExpanded={() => setExpanded((v) => !v)}
        />
      </div>

      <div className="mt-2 min-h-8 flex items-center justify-between gap-2 text-[13px] text-slate-600">
        <span role="status">
          {points.length === 0
            ? t("Click each corner of the field.", "බිමේ සෑම කොනක්ම ක්ලික් කරන්න.")
            : points.length < 3
              ? t(
                  `${3 - points.length} more ${points.length === 2 ? "corner" : "corners"} to close the shape.`,
                  `හැඩය සම්පූර්ණ කිරීමට තව කොන් ${3 - points.length}.`,
                )
              : t(
                  `${points.length} corners. Drag a corner to move it.`,
                  `කොන් ${points.length}. වෙනස් කිරීමට කොනක් අදින්න.`,
                )}
        </span>
        {points.length > 0 && (
          <span className="flex gap-1 shrink-0">
            <Button
              size="sm"
              variant="quiet"
              icon={<Undo2 className="w-4 h-4" />}
              onClick={() => onChange(points.slice(0, -1))}
            >
              {t("Undo", "අහෝසි කරන්න")}
            </Button>
            <Button size="sm" variant="quiet" onClick={() => onChange([])}>
              {t("Clear", "මකන්න")}
            </Button>
          </span>
        )}
      </div>
    </div>
  );
}

export default FieldLocationMapPicker;
