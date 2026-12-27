import type { RequestPriority, ServiceType } from "@/types/request";

interface Option<T> {
  id: T;
  en: string;
  si: string;
}

/**
 * Names for the ServiceType and RequestPriority values in the database schema.
 * The API has no endpoint that lists them, so this is their only copy here.
 */
export const SERVICE_TYPES: Option<ServiceType>[] = [
  { id: "FERTILIZING", en: "Fertilizing", si: "පොහොර යෙදීම" },
  { id: "DRONE_MAPPING", en: "Mapping", si: "සිතියම්ගත කිරීම" },
];

export const PRIORITIES: Option<RequestPriority>[] = [
  { id: "LOW", en: "Low", si: "අඩු" },
  { id: "MEDIUM", en: "Medium", si: "මධ්‍යම" },
  { id: "HIGH", en: "High", si: "ඉහළ" },
  { id: "CRITICAL", en: "Critical", si: "හදිසි" },
];

/** "High priority" */
export function priorityLabel(t: (en: string, si: string) => string, id: string): string {
  const option = PRIORITIES.find((p) => p.id === id);
  return option ? t(`${option.en} priority`, `${option.si} ප්‍රමුඛතාව`) : "";
}
