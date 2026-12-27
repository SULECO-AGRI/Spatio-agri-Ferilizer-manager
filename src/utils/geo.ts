export type LatLng = [number, number];

export interface ParsedArea {
  /** Boundary points; empty when only a single position is known */
  polygon: LatLng[];
  center: LatLng;
}

const toPoint = (value: unknown): LatLng | null => {
  if (!Array.isArray(value) || value.length < 2) return null;
  const lat = Number(value[0]);
  const lng = Number(value[1]);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) return null;
  return [lat, lng];
};

/**
 * Reads the coordinate formats the API stores: a JSON string, [lat, lng],
 * [[lat, lng], ...], {lat, lng} or an object with `coordinates`.
 * Returns null when there is no usable position.
 */
export function parseArea(raw: unknown): ParsedArea | null {
  let value: any = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return null;
    }
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    if (Array.isArray(value.coordinates)) value = value.coordinates;
    else if (value.lat !== undefined && value.lng !== undefined) value = [value.lat, value.lng];
  }
  // Nested ring: [[[lat, lng], ...]]
  if (Array.isArray(value?.[0]?.[0])) value = value[0];
  if (!Array.isArray(value) || value.length === 0) return null;

  if (!Array.isArray(value[0])) {
    const point = toPoint(value);
    return point && { polygon: [], center: point };
  }

  const points = value.map(toPoint).filter((p): p is LatLng => p !== null);
  if (points.length === 0) return null;
  if (points.length < 3) return { polygon: [], center: points[0] };

  const sum = points.reduce((acc, p) => [acc[0] + p[0], acc[1] + p[1]] as LatLng, [0, 0]);
  return { polygon: points, center: [sum[0] / points.length, sum[1] / points.length] };
}

/** Surface area of a polygon in square kilometres */
export function polygonKm2(points: LatLng[]): number {
  if (points.length < 3) return 0;
  const rad = Math.PI / 180;
  const total = points.reduce((acc, p1, i) => {
    const p2 = points[(i + 1) % points.length];
    return acc + (p2[1] - p1[1]) * rad * (2 + Math.sin(p1[0] * rad) + Math.sin(p2[0] * rad));
  }, 0);
  return Math.abs((total * 6378.137 ** 2) / 2);
}

/** Escape user-entered text before placing it in map popup markup */
export function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}
