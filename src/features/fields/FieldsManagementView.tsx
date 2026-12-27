import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import {
  AreaMap,
  Button,
  ConfirmDelete,
  DetailHeader,
  DetailList,
  DetailSkeleton,
  EmptyState,
  ErrorBanner,
  IconButton,
  PageHeader,
  Pagination,
  Panel,
  RefreshButton,
  SkeletonRows,
  TableToolbar,
  Toast,
  type ToastData,
} from "@/components/common";
import { useLanguage } from "@/context/LanguageContext";
import { useText } from "@/hooks/useText";
import { formatDate } from "@/utils";
import type { CreateFieldDTO, Field, TabId, UpdateFieldDTO } from "@/types";
import { useGetFieldByIdQuery } from "./api/fieldApi";
import { useFieldOptions } from "./hooks/useFieldOptions";
import { useFields } from "./hooks/useFields";
import { FieldFormModal } from "./components/FieldFormModal";

interface FieldsManagementViewProps {
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

const nameOf = (f: Field | null | undefined) => f?.field_name || f?.fieldName || "";

export function FieldsManagementView({ selectedId, onSelect, onOpen }: FieldsManagementViewProps) {
  const { dict } = useLanguage();
  const t = useText();
  const state = useFields();
  const options = useFieldOptions();
  const [form, setForm] = useState<{ open: boolean; field: Field | null }>({
    open: false,
    field: null,
  });
  const [deleting, setDeleting] = useState<Field | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const labels = dict.admin.fields;

  const save = async (data: CreateFieldDTO | UpdateFieldDTO) => {
    if (form.field) await state.updateField(form.field.id, data as UpdateFieldDTO);
    else await state.createField(data as CreateFieldDTO);
    setToast({
      message: form.field
        ? t(`${data.field_name} saved`, `${data.field_name} සුරකින ලදී`)
        : t(`${data.field_name} added`, `${data.field_name} එක් කරන ලදී`),
    });
  };

  const edit = (field: Field) => setForm({ open: true, field });
  const selectClass = "control !rounded-full";

  return (
    <>
      {selectedId !== null ? (
        <FieldDetails
          fieldId={selectedId}
          onBack={() => onSelect(null)}
          onEdit={edit}
          onDelete={setDeleting}
          onOpen={onOpen}
        />
      ) : (
        <div className="space-y-6">
          <PageHeader
            title={dict.admin.tabs.fields}
            meta={state.isLoading ? undefined : state.total}
            actions={
              <>
                <RefreshButton
                  onRefresh={state.refetch}
                  isFetching={state.isFetching}
                  label={dict.common.refresh}
                />
                <Button variant="primary" onClick={() => setForm({ open: true, field: null })}>
                  {labels.addField}
                </Button>
              </>
            }
          />
          {state.isError && (
            <ErrorBanner
              message={t("Fields could not be loaded.", "බිම් පූරණය කළ නොහැකි විය.")}
              onRetry={state.refetch}
            />
          )}
          <Panel flush>
            <TableToolbar
              searchQuery={state.searchQuery}
              onSearchChange={state.setSearchQuery}
              searchPlaceholder={t("Field, crop or district", "බිම, බෝගය හෝ දිස්ත්‍රික්කය")}
            >
              <div className="flex gap-2">
                <select
                  aria-label={labels.crop}
                  className={selectClass}
                  value={state.crop}
                  onChange={(e) => state.setCrop(e.target.value)}
                >
                  <option value="">{t("All crops", "සියලු බෝග")}</option>
                  {options.crops.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <select
                  aria-label={labels.district}
                  className={selectClass}
                  value={state.district}
                  onChange={(e) => state.setDistrict(e.target.value)}
                >
                  <option value="">{t("All districts", "සියලු දිස්ත්‍රික්ක")}</option>
                  {options.districts.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
            </TableToolbar>
            {!state.isLoading && state.fields.length === 0 ? (
              !state.isError && <EmptyState title={labels.noFields} />
            ) : (
              <div
                className={`overflow-x-auto ${state.isFetching && !state.isLoading ? "opacity-60" : ""}`}
              >
                <table className="data-table min-w-[760px]" aria-busy={state.isLoading}>
                  <thead>
                    <tr>
                      <th>{t("Field", "බිම")}</th>
                      <th>{labels.farmer}</th>
                      <th>{labels.crop}</th>
                      <th>{t("Location", "ස්ථානය")}</th>
                      <th className="!text-right">{labels.area}</th>
                      <th>
                        <span className="sr-only">{dict.common.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.isLoading ? (
                      <SkeletonRows rows={8} cols={6} />
                    ) : (
                      state.fields.map((field) => (
                        <tr key={field.id} className="is-link" onClick={() => onSelect(field.id)}>
                          <td>
                            <button
                              type="button"
                              className="text-left font-medium text-slate-900 hover:underline"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelect(field.id);
                              }}
                            >
                              {nameOf(field)}
                            </button>
                          </td>
                          <td>{field.farmer?.fullName ?? "–"}</td>
                          <td>{field.crop_type}</td>
                          <td className="text-slate-700">
                            {[field.city, field.district].filter(Boolean).join(", ")}
                          </td>
                          <td className="!text-right whitespace-nowrap">
                            {t(`${field.area} acres`, `අක්කර ${field.area}`)}
                          </td>
                          <td
                            className="!text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <IconButton
                              label={`${dict.common.edit} ${nameOf(field)}`}
                              onClick={() => edit(field)}
                            >
                              <Pencil className="w-4 h-4" />
                            </IconButton>
                            <IconButton
                              tone="danger"
                              label={`${dict.common.delete} ${nameOf(field)}`}
                              onClick={() => setDeleting(field)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </IconButton>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={state.page}
              limit={state.limit}
              total={state.total}
              totalPages={state.totalPages}
              onPageChange={state.setPage}
              onLimitChange={(n) => {
                state.setLimit(n);
                state.setPage(1);
              }}
            />
          </Panel>
        </div>
      )}

      <FieldFormModal
        isOpen={form.open}
        field={form.field}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
        onSubmit={save}
      />
      <ConfirmDelete
        open={deleting !== null}
        title={t(`Delete ${nameOf(deleting)}?`, `${nameOf(deleting)} මකන්නද?`)}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await state.deleteField(deleting.id);
          if (selectedId === deleting.id) onSelect(null);
          setToast({ message: t("Field deleted", "බිම මකන ලදී") });
        }}
      >
        {t("This cannot be undone.", "මෙය ආපසු හැරවිය නොහැක.")}
      </ConfirmDelete>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </>
  );
}

interface FieldDetailsProps {
  fieldId: number;
  onBack: () => void;
  onEdit: (field: Field) => void;
  onDelete: (field: Field) => void;
  onOpen: (tab: TabId, id?: number) => void;
}

function FieldDetails({ fieldId, onBack, onEdit, onDelete, onOpen }: FieldDetailsProps) {
  const { dict } = useLanguage();
  const t = useText();
  const { currentData: field, isFetching } = useGetFieldByIdQuery(fieldId);
  const labels = dict.admin.fields;

  if (!field) {
    return isFetching ? (
      <DetailSkeleton />
    ) : (
      <EmptyState
        title={t("This field could not be opened", "මෙම බිම විවෘත කළ නොහැකි විය")}
        actionText={t("Back to fields", "බිම් වෙත ආපසු")}
        onAction={onBack}
      />
    );
  }
  const farmer = field.farmer || field.owner;

  return (
    <div className="space-y-6">
      <DetailHeader
        backLabel={dict.admin.tabs.fields}
        onBack={onBack}
        title={nameOf(field)}
        actions={
          <>
            <Button icon={<Pencil className="w-4 h-4" />} onClick={() => onEdit(field)}>
              {dict.common.edit}
            </Button>
            <IconButton
              tone="danger"
              label={t("Delete field", "බිම මකන්න")}
              onClick={() => onDelete(field)}
              className="w-10 h-10 bg-white ring-1 ring-inset ring-slate-300"
            >
              <Trash2 className="w-4 h-4" />
            </IconButton>
          </>
        }
      />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-start">
        <Panel flush>
          <AreaMap
            key={fieldId}
            area={field.location_coordinates ?? field.locationCoordinates}
            label={nameOf(field)}
            className="h-[460px]"
          />
        </Panel>
        <Panel title={t("Details", "විස්තර")}>
          <DetailList
            items={[
              [
                labels.farmer,
                farmer && (
                  <button
                    type="button"
                    className="font-medium hover:underline"
                    onClick={() => onOpen("farmers", farmer.userId ?? farmer.id)}
                  >
                    {farmer.fullName}
                  </button>
                ),
              ],
              [labels.crop, field.crop_type],
              [labels.area, t(`${field.area} acres`, `අක්කර ${field.area}`)],
              [t("Village", "ගම"), field.village],
              [t("Town", "නගරය"), field.city],
              [labels.district, field.district],
              [t("Added", "එක් කළ දිනය"), field.created_at && formatDate(field.created_at)],
            ]}
          />
        </Panel>
      </div>
    </div>
  );
}

export default FieldsManagementView;
