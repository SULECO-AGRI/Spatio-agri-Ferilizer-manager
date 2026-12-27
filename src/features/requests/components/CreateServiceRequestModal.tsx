import { useEffect, useMemo, useState } from "react";
import { Button, FormField, Modal, Segmented, errorMessage } from "@/components/common";
import { useText } from "@/hooks/useText";
import { useGetFarmersQuery } from "@/features/farmers/api/farmerApi";
import { useGetFieldsQuery } from "@/features/fields/api/fieldApi";
import type { Field } from "@/types/field";
import type { ApiServiceRequestItem, RequestPriority, ServiceType } from "@/types/request";
import { useCreateServiceRequestMutation } from "../api/requestApi";
import { useCostEstimation } from "../hooks/useCostEstimation";
import { PRIORITIES, SERVICE_TYPES } from "../options";
import { CostEstimationCard } from "./CostEstimationCard";

interface CreateServiceRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (created: ApiServiceRequestItem) => void;
}

const ownerOf = (f: Field) => f.farmer_id || f.farmerId || f.farmer?.id || f.owner?.id;

const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const defaultDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return toDateInput(d);
};

export function CreateServiceRequestModal({
  isOpen,
  onClose,
  onSuccess,
}: CreateServiceRequestModalProps) {
  const t = useText();
  const [farmerId, setFarmerId] = useState("");
  const [fieldId, setFieldId] = useState("");
  const [serviceType, setServiceType] = useState<ServiceType>("FERTILIZING");
  const [priority, setPriority] = useState<RequestPriority>("MEDIUM");
  const [preferredDate, setPreferredDate] = useState(defaultDate);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const skip = { skip: !isOpen };
  const farmers = useGetFarmersQuery({ limit: 100, sortBy: "name", sortOrder: "asc" }, skip);
  const fieldsQuery = useGetFieldsQuery({ limit: 100 }, skip);
  const isLoadingData = farmers.isLoading || fieldsQuery.isLoading;
  const loadFailed = farmers.isError || fieldsQuery.isError;
  const [createServiceRequest, { isLoading: isSubmitting }] = useCreateServiceRequestMutation();

  // Start with a clean form each time it opens
  useEffect(() => {
    if (!isOpen) return;
    setFarmerId("");
    setFieldId("");
    setServiceType("FERTILIZING");
    setPriority("MEDIUM");
    setPreferredDate(defaultDate());
    setNotes("");
    setError(null);
  }, [isOpen]);

  const allFields = useMemo(() => fieldsQuery.data?.fields ?? [], [fieldsQuery.data]);
  const fields = farmerId ? allFields.filter((f) => String(ownerOf(f)) === farmerId) : allFields;
  const field = allFields.find((f) => String(f.id) === fieldId);

  const {
    estimation,
    isLoading: isEstimating,
    isFetching: isRefreshingEstimate,
    isError: isEstimateError,
  } = useCostEstimation({ fieldId: field?.id, serviceType, priority }, { skip: !isOpen || !field });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!field) return;
    setError(null);
    try {
      const owner = ownerOf(field);
      const created = await createServiceRequest({
        fieldId: field.id,
        farmerId: owner ? Number(owner) : undefined,
        serviceType,
        preferredDate: new Date(preferredDate).toISOString(),
        priority,
        notes: notes.trim() || undefined,
        estimatedCost: estimation?.totalEstimatedCost,
      }).unwrap();
      onSuccess?.(created);
      onClose();
    } catch (err) {
      setError(
        errorMessage(
          err,
          t("Could not create the request. Try again.", "ඉල්ලීම සෑදීමට නොහැකි විය."),
        ),
      );
    }
  };

  return (
    <Modal
      open={isOpen}
      busy={isSubmitting}
      onClose={onClose}
      title={t("New request", "නව ඉල්ලීම")}
      footer={
        <>
          <Button onClick={onClose} disabled={isSubmitting}>
            {t("Cancel", "අවලංගු කරන්න")}
          </Button>
          <Button
            type="submit"
            form="create-request"
            variant="primary"
            busy={isSubmitting}
            disabled={!field || isEstimating || isRefreshingEstimate}
          >
            {t("Create request", "ඉල්ලීම සාදන්න")}
          </Button>
        </>
      }
    >
      <form id="create-request" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label={t("Farmer", "ගොවියා")}>
            <select
              value={farmerId}
              onChange={(e) => {
                setFarmerId(e.target.value);
                if (field && e.target.value && String(ownerOf(field)) !== e.target.value) {
                  setFieldId("");
                }
              }}
              disabled={isLoadingData}
              className="input"
            >
              <option value="">
                {isLoadingData ? t("Loading…", "පූරණය වෙමින්…") : t("All farmers", "සියලු ගොවීන්")}
              </option>
              {(farmers.data?.farmers ?? []).map((f) => (
                <option key={f.userId} value={f.userId}>
                  {f.fullName}
                </option>
              ))}
            </select>
          </FormField>
          <FormField
            label={t("Field", "බිම")}
            required
            hint={
              field &&
              [
                field.crop_type || field.cropType,
                t(`${field.area} acres`, `අක්කර ${field.area}`),
                field.district,
              ]
                .filter(Boolean)
                .join(", ")
            }
          >
            <select
              value={fieldId}
              onChange={(e) => {
                setFieldId(e.target.value);
                const picked = allFields.find((f) => String(f.id) === e.target.value);
                const owner = picked && ownerOf(picked);
                if (owner) setFarmerId(String(owner));
              }}
              disabled={isLoadingData}
              required
              className="input"
            >
              <option value="">{t("Choose a field", "බිමක් තෝරන්න")}</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.field_name || f.fieldName}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <p className="mb-1 text-[13px] font-medium text-slate-700">{t("Service", "සේවාව")}</p>
            <Segmented
              label={t("Service", "සේවාව")}
              value={serviceType}
              onChange={setServiceType}
              options={SERVICE_TYPES.map((s) => ({ id: s.id, label: t(s.en, s.si) }))}
            />
          </div>
          <FormField label={t("Date", "දිනය")} required>
            <input
              type="date"
              value={preferredDate}
              min={toDateInput(new Date())}
              onChange={(e) => setPreferredDate(e.target.value)}
              required
              className="input"
            />
          </FormField>
        </div>

        <div>
          <p className="mb-1 text-[13px] font-medium text-slate-700">
            {t("Priority", "ප්‍රමුඛතාව")}
          </p>
          <Segmented
            label={t("Priority", "ප්‍රමුඛතාව")}
            value={priority}
            onChange={setPriority}
            options={PRIORITIES.map((p) => ({ id: p.id, label: t(p.en, p.si) }))}
          />
        </div>

        <FormField label={t("Notes", "සටහන්")}>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t(
              "Power lines, access, anything the pilot should know",
              "විදුලි රැහැන්, ප්‍රවේශය වැනි නියමුවා දැනගත යුතු දේ",
            )}
            className="input"
          />
        </FormField>

        <CostEstimationCard
          estimation={field ? estimation : null}
          isLoading={Boolean(field) && isEstimating}
          isFetching={isRefreshingEstimate}
          isError={Boolean(field) && isEstimateError}
        />

        {(error || loadFailed) && (
          <p role="alert" className="text-sm text-rose-700">
            {error ??
              t("Farmers and fields could not be loaded.", "ගොවීන් සහ බිම් පූරණය කළ නොහැකි විය.")}
          </p>
        )}
      </form>
    </Modal>
  );
}

export default CreateServiceRequestModal;
