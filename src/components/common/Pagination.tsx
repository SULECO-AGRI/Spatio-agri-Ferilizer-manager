import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { IconButton } from "./Button";

interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  limitOptions?: number[];
  disabled?: boolean;
}

export function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 25, 50],
  disabled = false,
}: PaginationProps) {
  const { isSinhala } = useLanguage();
  if (total === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);

  return (
    <div className="flex items-center justify-between gap-3 px-6 py-3 border-t border-slate-100 text-[13px] text-slate-500">
      <span className="tabular-nums">
        {isSinhala ? `${total} න් ${start}–${end}` : `${start}–${end} of ${total}`}
      </span>
      <div className="flex items-center gap-1">
        {onLimitChange && total > Math.min(...limitOptions) && (
          <select
            aria-label={isSinhala ? "පිටුවකට පේළි" : "Rows per page"}
            value={limit}
            onChange={(e) => onLimitChange(Number(e.target.value))}
            className="control !h-9 mr-2 !text-[13px]"
          >
            {[...new Set([...limitOptions, limit])]
              .sort((a, b) => a - b)
              .map((n) => (
                <option key={n} value={n}>
                  {isSinhala ? `පේළි ${n}` : `${n} rows`}
                </option>
              ))}
          </select>
        )}
        <IconButton
          label={isSinhala ? "පෙර පිටුව" : "Previous page"}
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="w-4 h-4" />
        </IconButton>
        <span className="tabular-nums text-slate-700">
          {page} / {Math.max(1, totalPages)}
        </span>
        <IconButton
          label={isSinhala ? "ඊළඟ පිටුව" : "Next page"}
          disabled={disabled || page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="w-4 h-4" />
        </IconButton>
      </div>
    </div>
  );
}
