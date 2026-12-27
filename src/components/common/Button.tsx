import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-(--admin-ink) text-white hover:bg-(--admin-ink-soft)",
  secondary:
    "bg-white text-slate-800 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 hover:ring-slate-400",
  quiet: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
  danger: "bg-rose-700 text-white hover:bg-rose-800",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  icon?: ReactNode;
  busy?: boolean;
}

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  busy = false,
  disabled,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`btn inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap disabled:opacity-45 ${
        size === "sm" ? "h-8 px-3.5 text-[13px]" : "h-10 px-5 text-sm"
      } ${variants[variant]} ${className}`}
      {...rest}
    >
      {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  tone?: "default" | "danger";
}

export function IconButton({
  label,
  tone = "default",
  className = "",
  children,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex items-center justify-center btn w-9 h-9 rounded-full text-slate-500 disabled:opacity-40 ${
        tone === "danger"
          ? "hover:bg-rose-50 hover:text-rose-700"
          : "hover:bg-slate-100 hover:text-slate-900"
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
