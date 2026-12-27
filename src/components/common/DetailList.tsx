import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Skeleton } from "./SkeletonLoader";

/** Label and value rows. Rows without a value are left out. */
export function DetailList({ items }: { items: Array<[label: string, value: ReactNode]> }) {
  return (
    <dl className="text-sm divide-y divide-slate-100">
      {items
        .filter(([, value]) => value !== null && value !== undefined && value !== "")
        .map(([label, value]) => (
          <div key={label} className="flex justify-between gap-6 py-3 first:pt-0 last:pb-0">
            <dt className="text-slate-500 shrink-0">{label}</dt>
            <dd className="text-slate-900 text-right min-w-0 break-words">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

interface DetailHeaderProps {
  backLabel: string;
  onBack: () => void;
  title: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}

export function DetailHeader({ backLabel, onBack, title, meta, actions }: DetailHeaderProps) {
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="group inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
        {backLabel}
      </button>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <h1 className="text-[28px] leading-tight font-semibold text-slate-900">{title}</h1>
          {meta}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true">
      <Skeleton className="h-4 w-28" />
      <Skeleton className="h-7 w-56" />
      <div className="grid lg:grid-cols-3 gap-5">
        <Skeleton className="lg:col-span-2 h-96 !rounded-2xl" />
        <Skeleton className="h-96 !rounded-2xl" />
      </div>
    </div>
  );
}
