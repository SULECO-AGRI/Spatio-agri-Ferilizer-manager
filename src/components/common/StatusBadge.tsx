import { memo } from "react";
import { useLanguage } from "@/context/LanguageContext";

export type BadgeVariant = "emerald" | "amber" | "rose" | "blue" | "slate" | "indigo";

export interface StatusBadgeProps {
  status: string;
  variant?: BadgeVariant | "auto";
  size?: "sm" | "md";
  dot?: boolean;
  className?: string;
}

const dotStyles: Record<BadgeVariant, string> = {
  emerald: "bg-(--st-progress)",
  amber: "bg-(--st-pending)",
  rose: "bg-(--st-cancelled)",
  blue: "bg-(--st-assigned)",
  slate: "bg-(--st-done)",
  indigo: "bg-(--st-assigned)",
};

const tone = {
  progress: "text-(--st-progress) bg-[color-mix(in_srgb,var(--st-progress)_10%,white)]",
  pending: "text-(--st-pending) bg-[color-mix(in_srgb,var(--st-pending)_10%,white)]",
  cancelled: "text-(--st-cancelled) bg-[color-mix(in_srgb,var(--st-cancelled)_8%,white)]",
  assigned: "text-(--st-assigned) bg-[color-mix(in_srgb,var(--st-assigned)_9%,white)]",
  done: "text-slate-600 bg-slate-100",
};
const toneStyles: Record<BadgeVariant, string> = {
  emerald: tone.progress,
  amber: tone.pending,
  rose: tone.cancelled,
  blue: tone.assigned,
  slate: tone.done,
  indigo: tone.assigned,
};

function inferVariant(status: string): BadgeVariant {
  const s = status.toLowerCase();
  if (
    s === "paid" ||
    s === "settled" ||
    s === "available" ||
    s === "low risk" ||
    s === "approved" ||
    s === "active" ||
    s === "ready" ||
    s === "in progress" ||
    s === "in_progress"
  ) {
    return "emerald";
  }
  if (
    s === "pending" ||
    s === "queued" ||
    s === "busy" ||
    s === "medium" ||
    s === "medium risk" ||
    s === "on_mission" ||
    s === "on mission"
  ) {
    return "amber";
  }
  if (
    s === "high" ||
    s === "critical" ||
    s === "overdue" ||
    s === "cancelled" ||
    s === "rejected" ||
    s === "error" ||
    s === "suspended" ||
    s === "failed"
  ) {
    return "rose";
  }
  if (s === "assigned" || s === "online" || s === "scheduled") {
    return "blue";
  }
  if (s === "inactive" || s === "offline") {
    return "slate";
  }
  return "slate";
}

const sinhalaStatusMap: Record<string, string> = {
  ACTIVE: "ක්‍රියාත්මක",
  Active: "ක්‍රියාත්මක",
  INACTIVE: "අක්‍රිය",
  Inactive: "අක්‍රිය",
  ON_MISSION: "මෙහෙයුමක",
  "On Mission": "මෙහෙයුමක",
  SUSPENDED: "අත්හිටුවූ",
  Suspended: "අත්හිටුවූ",
  IN_PROGRESS: "ක්‍රියාත්මක වෙමින්",
  "In Progress": "ක්‍රියාත්මක වෙමින්",
  PENDING: "පොරොත්තු",
  Pending: "පොරොත්තු",
  ASSIGNED: "පවරා ඇත",
  Assigned: "පවරා ඇත",
  COMPLETED: "නිම කළ",
  Completed: "නිම කළ",
  CANCELLED: "අවලංගු කළ",
  Cancelled: "අවලංගු කළ",
  PAID: "ගෙවා ඇත",
  Paid: "ගෙවා ඇත",
  NOT_BILLED: "බිල් කර නැත",
  REFUNDED: "ආපසු ගෙවූ",
  REJECTED: "ප්‍රතික්ෂේප කළ",
  CRITICAL: "හදිසි",
  FAILED: "අසාර්ථක",
  Failed: "අසාර්ථක",
  HIGH: "ඉහළ",
  High: "ඉහළ",
  MEDIUM: "මධ්‍යම",
  Medium: "මධ්‍යම",
  LOW: "අඩු",
  Low: "අඩු",
  NORMAL: "සාමාන්‍ය",
  Normal: "සාමාන්‍ය",
  ONLINE: "සබැඳි",
  Online: "සබැඳි",
  OFFLINE: "විසන්ධි",
  Offline: "විසන්ධි",
  AVAILABLE: "ලබාගත හැක",
  Available: "ලබාගත හැක",
  BUSY: "කාර්යබහුල",
  Busy: "කාර්යබහුල",
};

function formatStatusText(status: string, isSinhala: boolean): string {
  if (isSinhala && sinhalaStatusMap[status]) {
    return sinhalaStatusMap[status];
  }
  // "IN_PROGRESS" -> "In progress"
  const text = status.replace(/_/g, " ").toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const StatusBadge = memo(function StatusBadge({
  status,
  variant = "auto",
  size = "sm",
  className = "",
}: StatusBadgeProps) {
  const { isSinhala } = useLanguage();
  const resolvedVariant = variant === "auto" ? inferVariant(status) : variant;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 h-6 rounded-full font-medium whitespace-nowrap ${toneStyles[resolvedVariant]} ${
        size === "sm" ? "text-[13px]" : "text-sm"
      } ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyles[resolvedVariant]}`} />
      {formatStatusText(status, isSinhala)}
    </span>
  );
});

export default StatusBadge;
