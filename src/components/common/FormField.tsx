import { SlidingPill } from "./SlidingPill";
import { type ReactNode } from "react";

export interface FormFieldProps {
  label: ReactNode;
  required?: boolean;
  hint?: ReactNode;
  className?: string;
  /** The control. It is wrapped by the label, so no id is needed. */
  children: ReactNode;
}

export function FormField({ label, required, hint, className = "", children }: FormFieldProps) {
  return (
    <label className={`block ${className}`}>
      <span className="block mb-1.5 text-[13px] font-medium text-slate-700">
        {label}
        {required && <span className="text-rose-700"> *</span>}
      </span>
      {children}
      {hint && <span className="block mt-1 text-[13px] text-slate-500">{hint}</span>}
    </label>
  );
}

interface SegmentedProps<T extends string> {
  label: string;
  options: Array<{ id: T; label: ReactNode; note?: ReactNode }>;
  value: T;
  onChange: (value: T) => void;
}

/** One choice out of a few, shown side by side */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="relative flex p-1 rounded-xl bg-slate-100">
      <SlidingPill className="rounded-[9px] bg-white shadow-sm" />
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          role="radio"
          aria-checked={value === opt.id}
          data-active={value === opt.id}
          onClick={() => onChange(opt.id)}
          className={`relative flex-1 min-h-[34px] px-2 py-1 rounded-[9px] text-sm font-medium transition-colors ${
            value === opt.id ? "text-slate-900" : "text-slate-500 hover:text-slate-900"
          }`}
        >
          {opt.label}
          {opt.note && <span className="ml-1 font-normal text-slate-500">{opt.note}</span>}
        </button>
      ))}
    </div>
  );
}
