import type { LatLng } from "@/utils";

export interface Place {
  province: string;
  district: string;
  city: string;
  village: string;
}

/** Looks up the address of a point on OpenStreetMap. */
export async function findPlace([lat, lng]: LatLng): Promise<Place> {
  const query = new URLSearchParams({
    format: "json",
    zoom: "16",
    "accept-language": "en",
    lat: lat.toFixed(5),
    lon: lng.toFixed(5),
  });
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${query}`);
  if (!res.ok) throw new Error(String(res.status));
  const { address: a = {} } = (await res.json()) as { address?: Record<string, string> };
  return {
    province: (a.state ?? "").replace(/ Province$/, ""),
    district: (a.state_district ?? a.county ?? "").replace(/ District$/, ""),
    city: a.city ?? a.town ?? a.municipality ?? "",
    village: a.village ?? a.hamlet ?? a.suburb ?? a.quarter ?? a.neighbourhood ?? "",
  };
}
