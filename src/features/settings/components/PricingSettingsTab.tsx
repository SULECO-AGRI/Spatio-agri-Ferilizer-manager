import { useEffect, useState } from "react";
import {
  Button,
  ErrorBanner,
  FormField,
  Panel,
  Skeleton,
  Toast,
  errorMessage,
  type ToastData,
} from "@/components/common";
import { useText } from "@/hooks/useText";
import { formatServiceType } from "@/utils";
import { SERVICE_TYPES } from "@/features/requests/options";
import type { SystemSettings } from "@/services/settingsService";
import { useMoney } from "../hooks/useMoney";
import { useSettings } from "../hooks/useSettings";

const formFrom = (s: SystemSettings) => ({
  percent: String(s.pilotCommissionPercentage),
  cost: String(s.costPerHectare),
  minimum: String(s.minimumDispatchFee ?? ""),
  rates: Object.fromEntries(Object.entries(s.operationRates ?? {}).map(([k, v]) => [k, String(v)])),
});

export function PricingSettingsTab() {
  const t = useText();
  const { money, withCurrency } = useMoney();
  const { settings, isLoading, refetch, updateSettings, isUpdating } = useSettings();
  const [form, setForm] = useState<ReturnType<typeof formFrom> | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);

  useEffect(() => {
    if (settings) setForm(formFrom(settings));
  }, [settings]);

  const title = t("Pricing", "මිල ගණන්");
  // Without the saved prices there is nothing safe to edit
  if (!isLoading && !settings) {
    return (
      <ErrorBanner
        message={t("Prices could not be loaded.", "මිල ගණන් පූරණය කළ නොහැකි විය.")}
        onRetry={refetch}
      />
    );
  }
  if (!settings || !form) {
    return (
      <Panel title={title}>
        <Skeleton className="h-56 w-full" />
      </Panel>
    );
  }

  const percent = Number(form.percent) || 0;
  const saved = formFrom(settings);
  const isChanged = JSON.stringify(form) !== JSON.stringify(saved);

  /** A new base cost moves every service by the same proportion */
  const setCost = (cost: string) => {
    const ratio = Number(cost) / settings.costPerHectare;
    const rates =
      Number.isFinite(ratio) && ratio > 0
        ? Object.fromEntries(
            Object.entries(saved.rates).map(([k, v]) => [k, String(Math.round(Number(v) * ratio))]),
          )
        : form.rates;
    setForm({ ...form, cost, rates });
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const rates = Object.entries(form.rates).map(([k, v]) => [k, Number(v)] as const);
    try {
      await updateSettings({
        pilotCommissionPercentage: percent,
        costPerHectare: Number(form.cost),
        minimumDispatchFee: Number(form.minimum),
        ...(rates.length > 0 && { operationRates: Object.fromEntries(rates) }),
      });
      setToast({ message: t("Prices saved", "මිල ගණන් සුරකින ලදී") });
    } catch (err) {
      setToast({
        type: "error",
        message: errorMessage(err, t("Could not save prices.", "මිල ගණන් සුරැකිය නොහැකි විය.")),
      });
    }
  };

  const serviceName = (key: string) => {
    const known = SERVICE_TYPES.find((s) => s.id === key);
    return known ? t(known.en, known.si) : formatServiceType(key);
  };

  return (
    <Panel title={title} flush>
      <form onSubmit={save}>
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-6 px-6 pt-1 pb-6">
          <div className="space-y-4">
            <FormField label={withCurrency(t("Cost per hectare", "හෙක්ටයාරයක මිල"))} required>
              <input
                className="input"
                type="number"
                min="1"
                step="any"
                required
                value={form.cost}
                onChange={(e) => setCost(e.target.value)}
              />
            </FormField>
            <FormField
              label={withCurrency(t("Minimum fee per job", "රැකියාවක අවම ගාස්තුව"))}
              required
            >
              <input
                className="input"
                type="number"
                min="1"
                step="any"
                required
                value={form.minimum}
                onChange={(e) => setForm({ ...form, minimum: e.target.value })}
              />
            </FormField>
            <FormField
              label={t("Pilot share (%)", "නියමු කොටස (%)")}
              required
              hint={t(
                `Company keeps ${Math.max(0, 100 - percent)}%`,
                `සමාගමට ${Math.max(0, 100 - percent)}%`,
              )}
            >
              <input
                className="input"
                type="number"
                min="0"
                max="100"
                step="any"
                required
                value={form.percent}
                onChange={(e) => setForm({ ...form, percent: e.target.value })}
              />
            </FormField>
          </div>
          {Object.keys(form.rates).length > 0 && (
            <table className="w-full self-start text-sm">
              <thead>
                <tr className="text-[13px] text-slate-500 text-right border-b border-slate-200">
                  <th className="pb-2 font-medium text-left">{t("Service", "සේවාව")}</th>
                  <th className="pb-2 font-medium">
                    {withCurrency(t("Per hectare", "හෙක්ටයාරයට"))}
                  </th>
                  <th className="pb-2 font-medium">{t("Pilot gets", "නියමුවාට")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {Object.entries(form.rates).map(([key, rate]) => (
                  <tr key={key} className="text-right">
                    <td className="py-1.5 text-left text-slate-900">{serviceName(key)}</td>
                    <td className="py-1.5">
                      <input
                        className="input !w-28 text-right"
                        type="number"
                        min="1"
                        step="any"
                        required
                        aria-label={serviceName(key)}
                        value={rate}
                        onChange={(e) =>
                          setForm({ ...form, rates: { ...form.rates, [key]: e.target.value } })
                        }
                      />
                    </td>
                    <td className="py-1.5">{money(Math.round((Number(rate) * percent) / 100))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-100">
          {isChanged && (
            <Button disabled={isUpdating} onClick={() => setForm(saved)}>
              {t("Undo changes", "වෙනස්කම් අහෝසි කරන්න")}
            </Button>
          )}
          <Button type="submit" variant="primary" busy={isUpdating} disabled={!isChanged}>
            {t("Save prices", "මිල ගණන් සුරකින්න")}
          </Button>
        </div>
      </form>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </Panel>
  );
}
