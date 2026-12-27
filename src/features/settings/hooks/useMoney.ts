import { useCallback } from "react";
import { formatMoney } from "@/utils";
import { useSettings } from "./useSettings";

/** Formats amounts in the currency from the system settings. */
export function useMoney() {
  const { settings } = useSettings();
  const currency = settings?.currency ?? "";
  const money = useCallback(
    (amount: number | string | null | undefined, fallback?: string) =>
      formatMoney(amount, currency, fallback),
    [currency],
  );
  /** Adds the currency to a title or column name */
  const withCurrency = (label: string) => (currency ? `${label} (${currency})` : label);
  return { money, withCurrency, currency };
}
