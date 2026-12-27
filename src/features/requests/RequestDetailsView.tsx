import { Check, Trash2 } from "lucide-react";
import {
  AreaMap,
  Button,
  DetailHeader,
  DetailList,
  IconButton,
  Panel,
  StatusBadge,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { useMoney } from "@/features/settings/hooks/useMoney";
import { formatDate, formatServiceType } from "@/lib/utils";
import type { ApiServiceRequestItem, TabId } from "@/types";
import { VraPrescriptionCard } from "./components/VraPrescriptionCard";
import {
  daysFromToday,
  formatDueDay,
  getMission,
  getStageNote,
  isClosedRequest,
} from "./utils/requestStage";

interface RequestDetailsViewProps {
  request: ApiServiceRequestItem;
  onBack: () => void;
  onAssignPilot: (request: ApiServiceRequestItem) => void;
  onDelete: (request: ApiServiceRequestItem) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

const STEP_OF: Record<string, number> = { PENDING: 0, ASSIGNED: 1, IN_PROGRESS: 2, COMPLETED: 3 };

export function RequestDetailsView({
  request,
  onBack,
  onAssignPilot,
  onDelete,
  onOpen,
}: RequestDetailsViewProps) {
  const { dict, isSinhala } = useLanguage();
  const t = useText();
  const { money } = useMoney();
  const { farmer, field, assignedPilot } = request;
  const mission = getMission(request);
  const payment = mission?.payment;
  const note = getStageNote(request);
  const labels = dict.admin.requests;
  const isClosed = isClosedRequest(request);
  const canAssign = request.status === "PENDING" || request.status === "ASSIGNED";
  const step = STEP_OF[request.status] ?? 0;

  const steps = [
    { label: t("Requested", "ඉල්ලුම් කළා"), date: request.createdAt },
    { label: labels.assigned, date: null },
    { label: labels.inProgress, date: mission?.startedAt },
    { label: labels.completed, date: mission?.completedAt },
  ];

  return (
    <div className="space-y-6">
      <DetailHeader
        backLabel={labels.title}
        onBack={onBack}
        title={request.requestCode}
        meta={<StatusBadge status={request.status} size="md" />}
        actions={
          <>
            {canAssign && (
              <Button
                variant={request.status === "PENDING" ? "primary" : "secondary"}
                onClick={() => onAssignPilot(request)}
              >
                {request.status === "PENDING"
                  ? t("Assign pilot", "නියමුවා පවරන්න")
                  : t("Change pilot", "නියමුවා වෙනස් කරන්න")}
              </Button>
            )}
            <IconButton
              tone="danger"
              label={t("Delete request", "ඉල්ලීම මකන්න")}
              onClick={() => onDelete(request)}
              className="w-10 h-10 bg-white ring-1 ring-inset ring-slate-300"
            >
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </>
        }
      />

      {!["CANCELLED", "REJECTED"].includes(request.status) && (
        <ol className="card flex px-6 py-5 overflow-x-auto">
          {steps.map((s, i) => {
            const isDone = i < step || request.status === "COMPLETED";
            const isCurrent = i === step && !isDone;
            return (
              <li
                key={s.label}
                aria-current={isCurrent ? "step" : undefined}
                className="flex-1 last:flex-none min-w-36"
              >
                <div className="flex items-center">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                      isDone
                        ? "bg-emerald-700 border-emerald-700 text-white"
                        : isCurrent
                          ? "border-emerald-700 ring-4 ring-emerald-100"
                          : "border-slate-300"
                    }`}
                  >
                    {isDone && <Check className="w-3 h-3" strokeWidth={3} />}
                    {isCurrent && <span className="w-2 h-2 rounded-full bg-emerald-700" />}
                  </span>
                  {i < steps.length - 1 && (
                    <span
                      className={`grow-right flex-1 h-0.5 mx-2 rounded-full ${i < step ? "bg-emerald-700" : "bg-slate-200"}`}
                    />
                  )}
                </div>
                <p
                  className={`mt-2 text-sm ${isDone || isCurrent ? "text-slate-900 font-medium" : "text-slate-500"}`}
                >
                  {s.label}
                </p>
                <p className="text-[13px] text-slate-500">
                  {isCurrent && note
                    ? isSinhala
                      ? note.si
                      : note.en
                    : s.date && i <= step
                      ? formatDate(s.date)
                      : ""}
                </p>
              </li>
            );
          })}
        </ol>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-start">
        <Panel
          flush
          title={field?.fieldName || t("Field", "බිම")}
          aside={
            field?.id && (
              <Button size="sm" variant="quiet" onClick={() => onOpen("fields", field.id)}>
                {t("Open field", "බිම විවෘත කරන්න")}
              </Button>
            )
          }
        >
          <AreaMap
            key={request.requestId}
            area={field?.locationCoordinates}
            label={field?.fieldName ?? ""}
            className="h-[380px]"
          />
          <div className="grid sm:grid-cols-2 gap-x-10 gap-y-4 p-6">
            <DetailList
              items={[
                [labels.service, formatServiceType(request.serviceType)],
                [
                  labels.date,
                  // The day in words only adds something when it is near or late
                  isClosed || daysFromToday(request.preferredDate) > 1 ? (
                    formatDate(request.preferredDate)
                  ) : (
                    <>
                      {formatDate(request.preferredDate)}
                      <span className="text-slate-500">
                        {" "}
                        ({formatDueDay(request.preferredDate, isSinhala)})
                      </span>
                    </>
                  ),
                ],
                [labels.priority, <StatusBadge key="p" status={request.priority} />],
              ]}
            />
            <DetailList
              items={[
                [dict.admin.fields.crop, field?.cropType],
                [
                  dict.admin.fields.area,
                  field?.area !== undefined
                    ? t(`${field.area} acres`, `අක්කර ${field.area}`)
                    : null,
                ],
                [
                  t("Location", "ස්ථානය"),
                  [field?.village, field?.city, field?.district].filter(Boolean).join(", "),
                ],
              ]}
            />
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title={payment ? t("Billed", "බිල් කළ මුදල") : labels.cost}>
            <p className="text-[34px] leading-none font-semibold tracking-[-0.035em] text-slate-900 tabular-nums">
              {money(payment?.totalAmount ?? request.estimatedCost)}
            </p>
            {payment && (
              <div className="mt-1.5">
                <StatusBadge
                  status={payment.paymentStatus === "COMPLETED" ? "Paid" : payment.paymentStatus}
                />
              </div>
            )}
          </Panel>

          <Panel
            title={labels.farmer}
            aside={farmer?.mobile && <CallLink number={farmer.mobile} name={farmer.fullName} />}
          >
            <button
              type="button"
              onClick={() => onOpen("farmers", farmer?.userId)}
              className="text-sm font-medium text-slate-900 hover:underline"
            >
              {farmer?.fullName}
            </button>
            <p className="text-[13px] text-slate-500">{farmer?.mobile}</p>
            <p className="text-[13px] text-slate-500 break-words">{farmer?.address}</p>
          </Panel>

          <Panel
            title={labels.pilot}
            aside={
              assignedPilot?.mobile && (
                <CallLink number={assignedPilot.mobile} name={assignedPilot.fullName} />
              )
            }
          >
            {assignedPilot ? (
              <>
                <button
                  type="button"
                  onClick={() => onOpen("pilots", assignedPilot.userId)}
                  className="text-sm font-medium text-slate-900 hover:underline"
                >
                  {assignedPilot.fullName}
                </button>
                <p className="text-[13px] text-slate-500">{assignedPilot.mobile}</p>
                <p className="text-[13px] text-slate-500">{assignedPilot.licenceNumber}</p>
              </>
            ) : (
              <p className="text-sm text-slate-500">{dict.admin.dashboard.unassigned}</p>
            )}
          </Panel>

          <VraPrescriptionCard request={request} />
        </div>
      </div>
    </div>
  );
}

function CallLink({ number, name }: { number: string; name: string }) {
  const t = useText();
  return (
    <a
      href={`tel:${number.replace(/[^\d+]/g, "")}`}
      aria-label={t(`Call ${name}`, `${name} අමතන්න`)}
      className="inline-flex items-center gap-1.5 h-8 px-2.5 -mr-1.5 rounded-lg text-[13px] font-medium text-emerald-700 hover:bg-emerald-50"
    >
      {t("Call", "අමතන්න")}
    </a>
  );
}

export default RequestDetailsView;
