import { useMemo } from "react";
import { Trash2 } from "lucide-react";
import {
  DetailHeader,
  DetailList,
  DetailSkeleton,
  EmptyState,
  IconButton,
  Panel,
  SkeletonRows,
  StatusBadge,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useMoney } from "@/features/settings/hooks/useMoney";
import { formatDate, formatServiceType, parseArea, type LatLng } from "@/utils";
import type { TabId } from "@/types";
import {
  useGetFarmerByIdQuery,
  useGetFarmerFieldsQuery,
  useGetFarmerServicesQuery,
} from "./api/farmerApi";

interface FarmerProfileViewProps {
  farmerId: number;
  onBack: () => void;
  onDelete: (farmer: { userId: number; fullName: string }) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

export function FarmerProfileView({ farmerId, onBack, onDelete, onOpen }: FarmerProfileViewProps) {
  const { dict } = useLanguage();
  const t = useText();
  const { money } = useMoney();
  const { currentData: farmer, isFetching } = useGetFarmerByIdQuery(farmerId);
  const fieldsQuery = useGetFarmerFieldsQuery(farmerId);
  const services = useGetFarmerServicesQuery(farmerId);
  const fields: any[] = fieldsQuery.currentData ?? [];
  const history = services.currentData?.serviceHistory ?? [];

  if (!farmer) {
    return isFetching ? (
      <DetailSkeleton />
    ) : (
      <EmptyState
        title={t("This farmer could not be opened", "මෙම ගොවියා විවෘත කළ නොහැකි විය")}
        actionText={t("Back to farmers", "ගොවීන් වෙත ආපසු")}
        onAction={onBack}
      />
    );
  }

  const totalArea = fields.reduce((sum, f) => sum + (Number(f.area) || 0), 0);

  return (
    <div className="space-y-6">
      <DetailHeader
        backLabel={dict.admin.farmers.title}
        onBack={onBack}
        title={farmer.fullName}
        actions={
          <>
            {farmer.mobile && (
              <a
                href={`tel:${farmer.mobile.replace(/[^\d+]/g, "")}`}
                className="btn inline-flex items-center h-10 px-5 rounded-full ring-1 ring-inset ring-slate-300 bg-white text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {farmer.mobile}
              </a>
            )}
            <IconButton
              tone="danger"
              label={t("Delete farmer", "ගොවියා මකන්න")}
              onClick={() => onDelete(farmer)}
              className="w-10 h-10 bg-white ring-1 ring-inset ring-slate-300"
            >
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </>
        }
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-start">
        <Panel
          title={dict.admin.tabs.fields}
          aside={
            fields.length > 0 && (
              <span className="text-[13px] text-slate-500 tabular-nums">
                {fields.length},{" "}
                {t(`${+totalArea.toFixed(1)} acres`, `අක්කර ${+totalArea.toFixed(1)}`)}
              </span>
            )
          }
        >
          {fields.length === 0 ? (
            fieldsQuery.isFetching ? (
              <div className="skeleton h-28" />
            ) : (
              <p className="text-sm text-slate-500">
                {fieldsQuery.isError
                  ? t("Fields could not be loaded.", "බිම් පූරණය කළ නොහැකි විය.")
                  : t("No fields registered", "ලියාපදිංචි බිම් නැත")}
              </p>
            )
          ) : (
            <ul className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
              {fields.map((f) => (
                <li key={f.id ?? f.fieldId}>
                  <button
                    type="button"
                    onClick={() => onOpen("fields", f.id ?? f.fieldId)}
                    className="w-full h-full flex items-center gap-3 p-3 text-left border border-slate-200 rounded-lg hover:border-slate-400"
                  >
                    <FieldOutline area={f.locationCoordinates} />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-900 truncate">
                        {f.fieldName}
                      </span>
                      <span className="block text-[13px] text-slate-500">
                        {f.cropType}, {t(`${f.area} acres`, `අක්කර ${f.area}`)}
                      </span>
                      <span className="block text-[13px] text-slate-500 truncate">
                        {f.district}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("Details", "විස්තර")}>
          <DetailList
            items={[
              [dict.admin.farmers.nic, farmer.nic],
              [t("Email", "විද්‍යුත් තැපෑල"), farmer.email],
              [t("Address", "ලිපිනය"), farmer.address],
              [
                t("Joined", "එක් වූ දිනය"),
                (farmer.memberSince || farmer.createdAt) &&
                  formatDate(farmer.memberSince || farmer.createdAt),
              ],
            ]}
          />
        </Panel>
      </div>

      <Panel flush title={dict.admin.requests.title}>
        {history.length === 0 && !services.isFetching ? (
          <EmptyState
            title={
              services.isError
                ? t("Requests could not be loaded", "ඉල්ලීම් පූරණය කළ නොහැකි විය")
                : t("No requests yet", "තවම ඉල්ලීම් නැත")
            }
            actionText={services.isError ? dict.common.retry : undefined}
            onAction={services.refetch}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table min-w-[640px]">
              <thead>
                <tr>
                  <th>{dict.common.date}</th>
                  <th>{dict.admin.requests.field}</th>
                  <th>{dict.admin.requests.service}</th>
                  <th>{dict.common.status}</th>
                  <th className="!text-right">{dict.common.cost}</th>
                </tr>
              </thead>
              <tbody>
                {history.length === 0 ? (
                  <SkeletonRows rows={4} cols={5} />
                ) : (
                  history.map((r) => (
                    <tr
                      key={r.requestId}
                      className="is-link"
                      onClick={() => onOpen("requests", r.requestId)}
                    >
                      <td className="whitespace-nowrap">{formatDate(r.preferredDate)}</td>
                      <td>
                        <button
                          type="button"
                          className="text-left font-medium text-slate-900 hover:underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpen("requests", r.requestId);
                          }}
                        >
                          {r.fieldName}
                        </button>
                      </td>
                      <td>{formatServiceType(r.serviceType)}</td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="!text-right">{money(r.estimatedCost)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}

/** The real shape of the field, drawn from its boundary */
function FieldOutline({ area }: { area: unknown }) {
  const points = useMemo(() => {
    const polygon = parseArea(area)?.polygon ?? [];
    if (polygon.length < 3) return null;
    const lats = polygon.map((p) => p[0]);
    const lngs = polygon.map((p) => p[1]);
    const minLat = Math.min(...lats);
    const minLng = Math.min(...lngs);
    const height = Math.max(...lats) - minLat;
    const width = Math.max(...lngs) - minLng;
    const size = Math.max(width, height) || 1;
    const place = ([lat, lng]: LatLng) => {
      const x = 4 + (32 * (lng - minLng + (size - width) / 2)) / size;
      const y = 36 - (32 * (lat - minLat + (size - height) / 2)) / size;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };
    return polygon.map(place).join(" ");
  }, [area]);

  return (
    <svg viewBox="0 0 40 40" className="w-11 h-11 shrink-0 bg-slate-50 rounded" aria-hidden="true">
      {points ? (
        <polygon
          points={points}
          className="fill-emerald-100 stroke-emerald-700"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      ) : (
        <circle cx="20" cy="20" r="4" className="fill-emerald-700" />
      )}
    </svg>
  );
}

export default FarmerProfileView;
