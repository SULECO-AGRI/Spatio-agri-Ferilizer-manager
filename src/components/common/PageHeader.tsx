import { memo, type ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  /** Short live summary, e.g. "14 requests". Skip it when there is nothing useful to say. */
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export const PageHeader = memo(function PageHeader({
  title,
  meta,
  actions,
  className = "",
}: PageHeaderProps) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-4 min-h-10 pb-1 ${className}`}>
      <div className="flex items-baseline gap-3 min-w-0">
        <h1 className="text-[28px] leading-tight font-semibold text-slate-900">{title}</h1>
        {meta && <span className="text-sm text-slate-500 tabular-nums">{meta}</span>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
});

export default PageHeader;
