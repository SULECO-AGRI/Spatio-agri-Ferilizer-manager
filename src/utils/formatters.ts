/**
 * Centralized formatting utilities for SpatioAgri
 */

/**
 * Format an amount with its currency code (e.g. "LKR 96,100")
 */
export function formatMoney(
  amount: number | string | null | undefined,
  currency: string,
  fallback = "–",
): string {
  if (amount === null || amount === undefined || amount === "") return fallback;
  const value = Number(amount);
  if (!Number.isFinite(value)) return fallback;
  return `${currency} ${value.toLocaleString("en-US")}`.trim();
}

/**
 * Short number for chart axes (e.g. 96100 -> "96.1k")
 */
export function formatCompact(value: number): string {
  if (value >= 1_000_000) return `${+(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1000) return `${+(value / 1000).toFixed(1)}k`;
  return String(value);
}

/**
 * Format numeric value with locale formatting and fallback
 */
export function formatNumber(val: unknown, fallback = "0"): string {
  if (typeof val === "number" && !isNaN(val)) {
    return val.toLocaleString("en-US");
  }
  if (typeof val === "string" && val.trim() !== "") {
    const num = Number(val);
    if (!isNaN(num)) return num.toLocaleString("en-US");
    return val;
  }
  return fallback;
}

/**
 * Format date string or Date object to standard display format (e.g. "24 Oct 2026")
 */
export function formatDate(
  date?: Date | string | number | null,
  options?: Intl.DateTimeFormatOptions,
): string {
  if (!date) return "–";
  try {
    const d = typeof date === "object" && date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return String(date);
    return d.toLocaleDateString(
      "en-GB",
      options || {
        month: "short",
        day: "numeric",
        year: "numeric",
      },
    );
  } catch {
    return String(date);
  }
}

/**
 * Format date with full month name (e.g. "24 October 2026")
 */
export function formatFullDate(date?: Date | string | number | null): string {
  return formatDate(date, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/**
 * Format service type string into Title Case (e.g. "FERTILIZER_SPRAY" -> "Fertilizer Spray")
 */
export function formatServiceType(service?: string): string {
  if (!service) return "–";
  return service
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Mask National Identity Card (NIC) for privacy protection
 */
export function maskNIC(nic: string): string {
  if (!nic || nic.length < 8) return nic;
  return `${nic.slice(0, 4)}••••${nic.slice(-4)}`;
}

/**
 * Format GPS decimal coordinates to 4 decimal places string
 */
export function formatCoordinates(lat?: number, lng?: number): string {
  if (lat === undefined || lng === undefined || isNaN(lat) || isNaN(lng)) return "–";
  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
}
