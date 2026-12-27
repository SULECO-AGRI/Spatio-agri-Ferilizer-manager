import { useMemo } from "react";
import { parseArea, type LatLng } from "@/utils";
import type { Field } from "@/types/field";
import { useGetAllFieldsQuery } from "../api/fieldApi";

/** Distinct values, ignoring case, in alphabetical order */
function distinct(fields: Field[], getValue: (field: Field) => string | undefined): string[] {
  const seen = new Map<string, string>();
  for (const field of fields) {
    const value = getValue(field)?.trim();
    if (value && !seen.has(value.toLowerCase())) seen.set(value.toLowerCase(), value);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Crops and places in use, read from the fields in the database. */
export function useFieldOptions(skip = false) {
  const { data } = useGetAllFieldsQuery(undefined, { skip });

  return useMemo(() => {
    const fields = data ?? [];
    return {
      crops: distinct(fields, (f) => f.crop_type),
      provinces: distinct(fields, (f) => f.province),
      districts: distinct(fields, (f) => f.district),
      cities: distinct(fields, (f) => f.city),
      villages: distinct(fields, (f) => f.village),
      /** Where fields already are: in the given district, or everywhere */
      positionsIn(district: string): LatLng[] {
        const inDistrict = fields.filter((f) => same(f.district, district));
        return (inDistrict.length ? inDistrict : fields)
          .map((f) => parseArea(f.location_coordinates)?.center)
          .filter((p): p is LatLng => p !== undefined);
      },
    };
  }, [data]);
}
