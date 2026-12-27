import type { ReactNode } from "react";

interface PanelProps {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Remove the inner padding, for tables, lists and maps */
  flush?: boolean;
}

export function Panel({ title, aside, children, className = "", flush = false }: PanelProps) {
  const hasHeader = Boolean(title || aside);
  return (
    <section className={`card overflow-hidden flex flex-col ${className}`}>
      {hasHeader && (
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 pt-5 pb-4">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          {aside}
        </header>
      )}
      <div className={`flex-1 min-h-0 ${flush ? "" : `px-6 pb-6 ${hasHeader ? "" : "pt-6"}`}`}>
        {children}
      </div>
    </section>
  );
}
