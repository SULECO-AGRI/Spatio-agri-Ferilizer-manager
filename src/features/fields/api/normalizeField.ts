import type { Field, FieldFarmer } from "@/types/field";

/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * The API answers in snake_case or camelCase depending on the endpoint.
 * Fills in both spellings. A value the server did not send stays empty.
 */
export function normalizeField(raw: any): Field {
  if (!raw || typeof raw !== "object") return raw;

  const source = raw.farmer || raw.owner;
  const farmerId = Number(
    raw.farmer_id ?? raw.farmerId ?? source?.id ?? source?.userId ?? raw.farmer?.userId ?? 0,
  );
  const farmer: FieldFarmer | undefined =
    source && typeof source === "object"
      ? {
          ...source,
          id: source.id ?? source.userId ?? farmerId,
          userId: source.userId ?? source.id ?? farmerId,
          fullName:
            source.fullName || [source.firstName, source.lastName].filter(Boolean).join(" "),
        }
      : undefined;

  const name = raw.field_name ?? raw.fieldName ?? "";
  const crop = raw.crop_type ?? raw.cropType ?? "";
  const coordinates = raw.location_coordinates ?? raw.locationCoordinates ?? null;
  const createdAt = raw.created_at ?? raw.createdAt;
  const updatedAt = raw.updated_at ?? raw.updatedAt;

  return {
    ...raw,
    id: Number(raw.id ?? raw.fieldId),
    farmer_id: farmerId,
    farmerId,
    field_name: name,
    fieldName: name,
    crop_type: crop,
    cropType: crop,
    area: Number(raw.area) || 0,
    province: raw.province ?? "",
    district: raw.district ?? "",
    city: raw.city ?? "",
    village: raw.village ?? "",
    location_coordinates: coordinates,
    locationCoordinates: coordinates,
    created_at: createdAt,
    createdAt,
    updated_at: updatedAt,
    updatedAt,
    farmer,
    owner: farmer,
  };
}
