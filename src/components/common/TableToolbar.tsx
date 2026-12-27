import { memo, type ReactNode } from "react";
import { Search } from "lucide-react";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export const SearchInput = memo(function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  className = "",
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="control w-full !pl-10 !rounded-full"
      />
    </div>
  );
});

export interface TableToolbarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  searchPlaceholder?: string;
  /** Filters, shown on the left */
  children?: ReactNode;
  /** Extra controls beside the search box */
  actions?: ReactNode;
}

/** Filter row that sits on top of a table inside the same panel. */
export const TableToolbar = memo(function TableToolbar({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  children,
  actions,
}: TableToolbarProps) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-6 pt-5 pb-3">
      <div className="min-w-0">{children}</div>
      <div className="flex items-center gap-2">
        {actions}
        <SearchInput
          value={searchQuery}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          className="flex-1 lg:w-72"
        />
      </div>
    </div>
  );
});

export default TableToolbar;
