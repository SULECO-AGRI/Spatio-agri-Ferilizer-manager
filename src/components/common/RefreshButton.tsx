import { useState, useCallback } from "react";
import { RefreshCw } from "lucide-react";
import { IconButton } from "./Button";

interface RefreshButtonProps {
  onRefresh: () => Promise<unknown> | void;
  isLoading?: boolean;
  isFetching?: boolean;
  label?: string;
  className?: string;
  disabled?: boolean;
}

export function RefreshButton({
  onRefresh,
  isLoading = false,
  isFetching = false,
  label = "Refresh",
  className = "",
  disabled = false,
}: RefreshButtonProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const isBusy = isRefreshing || isFetching || isLoading;

  const handleClick = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
    } catch (err) {
      console.error("Refresh failed:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, [onRefresh]);

  return (
    <IconButton
      label={label}
      onClick={handleClick}
      disabled={disabled || isBusy}
      className={`w-10 h-10 bg-white ring-1 ring-inset ring-slate-300 ${className}`}
    >
      <RefreshCw className={`w-4 h-4 ${isBusy ? "animate-spin" : ""}`} />
    </IconButton>
  );
}

export default RefreshButton;
