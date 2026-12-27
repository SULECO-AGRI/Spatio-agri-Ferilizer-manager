import { memo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { SlidingPill } from "./SlidingPill";

export interface FilterPillsProps<T extends string = string> {
  items: readonly T[] | T[];
  active: T;
  onChange: (item: T) => void;
  formatLabel?: (item: T) => string;
  className?: string;
  counts?: Partial<Record<T, number>>;
}

const sinhalaPillLabels: Record<string, string> = {
  All: "සියල්ල",
  Pending: "පොරොත්තු",
  Assigned: "පවරා ඇත",
  "In Progress": "ක්‍රියාත්මක වෙමින්",
  Completed: "නිම කළ",
  Cancelled: "අවලංගු කළ",
  Available: "ලබාගත හැක",
  "On Mission": "මෙහෙයුමක",
  Offline: "විසන්ධි",
  Paddy: "වී",
  Tea: "තේ",
  Rubber: "රබර්",
  Coconut: "පොල්",
  Maize: "බඩඉරිඟු",
  Vegetables: "එළවළු",
  Sugarcane: "උක්",
  High: "ඉහළ",
  Medium: "මධ්‍යම",
  Low: "අඩු",
  Paid: "ගෙවා ඇත",
  Failed: "අසාර්ථක",
  Invoices: "ඉන්වොයිස්",
  "Pilot Payouts": "නියමු ගෙවීම්",
  Overview: "දළ විශ්ලේෂණය",
  Pilots: "නියමුවන්",
  Revenue: "ආදායම",
  Farmers: "ගොවීන්",
};

export const FilterPills = memo(function FilterPills<T extends string>({
  items,
  active,
  onChange,
  formatLabel,
  className = "",
  counts,
}: FilterPillsProps<T>) {
  const { isSinhala } = useLanguage();

  const resolveLabel = (item: T): string => {
    if (formatLabel) return formatLabel(item);
    if (isSinhala && sinhalaPillLabels[item]) return sinhalaPillLabels[item];
    return item;
  };

  return (
    <div
      role="group"
      className={`relative flex items-center w-fit max-w-full p-1 rounded-full bg-slate-100 overflow-x-auto no-scrollbar ${className}`}
    >
      <SlidingPill className="rounded-full bg-white shadow-sm" />
      {items.map((item) => {
        const isActive = active === item;
        const count = counts?.[item];
        return (
          <button
            key={item}
            type="button"
            aria-pressed={isActive}
            data-active={isActive}
            onClick={() => onChange(item)}
            className={`relative h-8 px-3.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
              isActive ? "text-slate-900" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            {resolveLabel(item)}
            {count !== undefined && (
              <span className={`tabular-nums ${isActive ? "text-emerald-700" : "text-slate-400"}`}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}) as <T extends string>(props: FilterPillsProps<T>) => React.ReactElement;

export default FilterPills;
