import { memo } from "react";
import { Button } from "./Button";

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState = memo(function EmptyState({
  title,
  description,
  actionText,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}
    >
      <p className="text-[15px] font-medium text-slate-900">{title}</p>
      {description && <p className="mt-1.5 text-sm text-slate-500 max-w-xs">{description}</p>}
      {actionText && onAction && (
        <Button size="sm" className="mt-4" onClick={onAction}>
          {actionText}
        </Button>
      )}
    </div>
  );
});

export default EmptyState;
