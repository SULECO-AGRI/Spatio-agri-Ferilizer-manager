import { Skeleton } from "@/components/common";
import type { CostEstimationBreakdown } from "@/types/request";
import { useText } from "@/hooks/useText";
import { formatMoney } from "@/utils";

interface CostEstimationCardProps {
  estimation: CostEstimationBreakdown | null;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
}

/** The estimate and how it was worked out. */
export function CostEstimationCard({
  estimation,
  isLoading = false,
  isFetching = false,
  isError = false,
}: CostEstimationCardProps) {
  const t = useText();

  if (isError && !isFetching) {
    return (
      <p className="text-sm text-amber-800">
        {t(
          "The price could not be estimated. You can still create the request.",
          "මිල ගණනය කළ නොහැකි විය. ඔබට තවමත් ඉල්ලීම සෑදිය හැක.",
        )}
      </p>
    );
  }
  if (isLoading || !estimation) {
    return isLoading ? (
      <Skeleton className="h-20 w-full" />
    ) : (
      <p className="text-sm text-slate-500">
        {t("Choose a field to see the price.", "මිල බැලීමට බිමක් තෝරන්න.")}
      </p>
    );
  }

  const money = (value: number) => formatMoney(Math.round(value || 0), estimation.currency);

  const lines: Array<[string, string]> = [
    [
      t(
        `${estimation.area} acres at ${money(estimation.baseRatePerAcre)}`,
        `අක්කර ${estimation.area} × ${money(estimation.baseRatePerAcre)}`,
      ),
      money(estimation.baseRatePerAcre * estimation.area),
    ],
  ];
  if (estimation.cropMultiplier !== 1) {
    lines.push([`${t("Crop", "බෝගය")}: ${estimation.cropType}`, `× ${estimation.cropMultiplier}`]);
  }
  if (estimation.priorityMultiplier !== 1) {
    lines.push([t("Priority", "ප්‍රමුඛතාව"), `× ${estimation.priorityMultiplier}`]);
  }
  if (estimation.areaDiscountAmount > 0) {
    lines.push([
      t(
        `Large field, ${estimation.areaDiscountPercent}% off`,
        `විශාල බිම් වට්ටම ${estimation.areaDiscountPercent}%`,
      ),
      `− ${money(estimation.areaDiscountAmount)}`,
    ]);
  }
  if (estimation.isMinimumFeeApplied) {
    lines.push([t("Minimum fee applies", "අවම ගාස්තුව අදාළ වේ"), money(estimation.minimumFee)]);
  }

  return (
    <dl
      aria-live="polite"
      className={`bg-slate-50 rounded-lg px-4 py-3 text-sm ${isFetching ? "opacity-60" : ""}`}
    >
      {lines.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 py-0.5 text-slate-600">
          <dt>{label}</dt>
          <dd className="tabular-nums">{value}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 mt-2 pt-2 border-t border-slate-200 font-semibold text-slate-900">
        <dt>{t("Estimated price", "ඇස්තමේන්තුගත මිල")}</dt>
        <dd className="tabular-nums">{money(estimation.totalEstimatedCost)}</dd>
      </div>
    </dl>
  );
}

export default CostEstimationCard;
