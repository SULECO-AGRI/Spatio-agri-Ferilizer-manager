import { useEffect, useMemo, useRef, useState } from "react";
import { Button, FormField, Modal, errorMessage } from "@/components/common";
import { useText } from "@/hooks/useText";
import { useGetFarmersQuery } from "@/features/farmers/api/farmerApi";
import { parseArea, polygonKm2, type LatLng } from "@/utils";
import type { CreateFieldDTO, Field, UpdateFieldDTO } from "@/types/field";
import { findPlace } from "../api/findPlace";
import { useFieldOptions } from "../hooks/useFieldOptions";
import { FieldLocationMapPicker } from "./FieldLocationMapPicker";

interface FieldFormModalProps {
  isOpen: boolean;
  /** The field to edit; leave empty to add a new one */
  field?: Field | null;
  onClose: () => void;
  onSubmit: (data: CreateFieldDTO | UpdateFieldDTO) => Promise<unknown>;
}

const emptyForm = {
  farmerId: "",
  name: "",
  crop: "",
  area: "",
  province: "",
  district: "",
  city: "",
  village: "",
};

const formFrom = (field: Field): typeof emptyForm => {
  return {
    farmerId: String(field.farmer_id || ""),
    name: field.field_name,
    crop: field.crop_type,
    area: String(field.area || ""),
    province: field.province,
    district: field.district,
    city: field.city,
    village: field.village,
  };
};

const pointsFrom = (field: Field): LatLng[] => {
  const area = parseArea(field.location_coordinates ?? field.locationCoordinates);
  if (!area) return [];
  return area.polygon.length ? area.polygon : [area.center];
};

export function FieldFormModal({ isOpen, field, onClose, onSubmit }: FieldFormModalProps) {
  const t = useText();
  const [form, setForm] = useState(emptyForm);
  const savedPoints = useMemo(() => (field ? pointsFrom(field) : []), [field]);
  const [points, setPoints] = useState<LatLng[]>([]);
  const [boundaryChanged, setBoundaryChanged] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const farmersQuery = useGetFarmersQuery(
    { limit: 100, sortBy: "name", sortOrder: "asc" },
    { skip: !isOpen },
  );
  const farmers = farmersQuery.data?.farmers ?? [];

  useEffect(() => {
    if (!isOpen) return;
    setForm(field ? formFrom(field) : emptyForm);
    setPoints(savedPoints);
    setBoundaryChanged(false);
    setError(null);
  }, [isOpen, field, savedPoints]);

  const set = (patch: Partial<typeof emptyForm>) => setForm((f) => ({ ...f, ...patch }));

  const drawnAcres = polygonKm2(points) * 247.105;
  const options = useFieldOptions(!isOpen);
  const nearby = useMemo(() => options.positionsIn(form.district), [options, form.district]);

  // Fill in the address the first time a shape is drawn. What was typed is kept.
  const [placeState, setPlaceState] = useState<"idle" | "busy" | "failed">("idle");
  const lookup = useRef(0);
  useEffect(() => {
    lookup.current = 0;
    setPlaceState("idle");
  }, [isOpen, field]);

  const fillPlace = async (corner: LatLng) => {
    const id = Date.now();
    lookup.current = id;
    setPlaceState("busy");
    try {
      const place = await findPlace(corner);
      if (lookup.current !== id) return;
      setForm((f) => ({
        ...f,
        province: f.province.trim() || place.province,
        district: f.district.trim() || place.district,
        city: f.city.trim() || place.city,
        village: f.village.trim() || place.village,
      }));
      setPlaceState("idle");
    } catch {
      if (lookup.current === id) setPlaceState("failed");
    }
  };

  const changePoints = (next: LatLng[]) => {
    setPoints(next);
    setBoundaryChanged(true);
    const isIncomplete = [form.province, form.district, form.city, form.village].some(
      (v) => !v.trim(),
    );
    if (next.length === 3 && !lookup.current && isIncomplete) fillPlace(next[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if ((!field || boundaryChanged) && points.length < 3) {
      setError(
        t(
          "Mark at least three corners of the field on the map.",
          "සිතියමේ බිමේ කොන් තුනක්වත් සලකුණු කරන්න.",
        ),
      );
      return;
    }
    const owner = farmers.find((f) => String(f.userId) === form.farmerId);
    setIsSaving(true);
    try {
      await onSubmit({
        farmer_id: Number(form.farmerId),
        field_name: form.name.trim(),
        crop_type: form.crop.trim(),
        area: Number(Number(form.area).toFixed(2)),
        // An untouched boundary is left out, so editing a name cannot alter it
        ...((!field || boundaryChanged) && { location_coordinates: points }),
        province: form.province.trim(),
        district: form.district.trim(),
        city: form.city.trim(),
        village: form.village.trim(),
        farmer: owner && {
          id: owner.userId,
          fullName: owner.fullName,
          email: owner.email,
          mobile: owner.mobile,
        },
      });
      onClose();
    } catch (err) {
      setError(
        errorMessage(err, t("Could not save the field. Try again.", "බිම සුරැකීමට නොහැකි විය.")),
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      size="lg"
      busy={isSaving}
      onClose={onClose}
      title={field ? t("Edit field", "බිම සංස්කරණය") : t("Add field", "බිමක් එක් කරන්න")}
      footer={
        <>
          <Button onClick={onClose} disabled={isSaving}>
            {t("Cancel", "අවලංගු කරන්න")}
          </Button>
          <Button type="submit" form="field-form" variant="primary" busy={isSaving}>
            {field ? t("Save changes", "වෙනස්කම් සුරකින්න") : t("Add field", "බිම එක් කරන්න")}
          </Button>
        </>
      }
    >
      <form id="field-form" onSubmit={handleSubmit} className="grid lg:grid-cols-2 gap-x-6 gap-y-4">
        <div className="space-y-4">
          <FormField label={t("Farmer", "ගොවියා")} required>
            {field ? (
              <input
                className="input"
                disabled
                value={
                  field.farmer?.fullName ||
                  farmers.find((f) => String(f.userId) === form.farmerId)?.fullName ||
                  ""
                }
              />
            ) : (
              <select
                className="input"
                required
                value={form.farmerId}
                disabled={farmersQuery.isLoading}
                onChange={(e) => set({ farmerId: e.target.value })}
              >
                <option value="">
                  {farmersQuery.isLoading
                    ? t("Loading…", "පූරණය වෙමින්…")
                    : t("Choose a farmer", "ගොවියෙකු තෝරන්න")}
                </option>
                {farmers.map((f) => (
                  <option key={f.userId} value={f.userId}>
                    {f.fullName}
                  </option>
                ))}
              </select>
            )}
          </FormField>
          <FormField label={t("Field name", "බිමේ නම")} required>
            <input
              className="input"
              required
              pattern=".*\S.*"
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t("Crop", "බෝගය")} required>
              <input
                className="input"
                list="field-crops"
                required
                pattern=".*\S.*"
                value={form.crop}
                onChange={(e) => set({ crop: e.target.value })}
              />
            </FormField>
            <FormField label={t("Area (acres)", "ප්‍රමාණය (අක්කර)")} required>
              <input
                className="input"
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.area}
                onChange={(e) => set({ area: e.target.value })}
              />
            </FormField>
          </div>
          {boundaryChanged && drawnAcres > 0 && Math.abs(drawnAcres - Number(form.area)) > 0.01 && (
            <button
              type="button"
              onClick={() => set({ area: drawnAcres.toFixed(2) })}
              className="block text-[13px] font-medium text-emerald-700 hover:underline"
            >
              {t(
                `Use the drawn area, ${drawnAcres.toFixed(2)} acres`,
                `ඇඳි ප්‍රමාණය යොදන්න, අක්කර ${drawnAcres.toFixed(2)}`,
              )}
            </button>
          )}
          <div className="grid grid-cols-2 gap-4">
            <FormField label={t("Province", "පළාත")} required>
              <input
                className="input"
                list="field-provinces"
                required
                pattern=".*\S.*"
                value={form.province}
                onChange={(e) => set({ province: e.target.value })}
              />
            </FormField>
            <FormField label={t("District", "දිස්ත්‍රික්කය")} required>
              <input
                className="input"
                list="field-districts"
                required
                pattern=".*\S.*"
                value={form.district}
                onChange={(e) => set({ district: e.target.value })}
              />
            </FormField>
            <FormField label={t("Town", "නගරය")} required>
              <input
                className="input"
                list="field-cities"
                required
                pattern=".*\S.*"
                value={form.city}
                onChange={(e) => set({ city: e.target.value })}
              />
            </FormField>
            <FormField label={t("Village", "ගම")} required>
              <input
                className="input"
                list="field-villages"
                required
                pattern=".*\S.*"
                value={form.village}
                onChange={(e) => set({ village: e.target.value })}
              />
            </FormField>
          </div>
          <p role="status" className="min-h-5 text-[13px] text-slate-500">
            {placeState === "busy" && t("Finding the address…", "ලිපිනය සොයමින්…")}
            {placeState === "failed" &&
              t(
                "The address could not be found. Type it in.",
                "ලිපිනය සොයාගත නොහැකි විය. එය ටයිප් කරන්න.",
              )}
          </p>
          {(["crops", "provinces", "districts", "cities", "villages"] as const).map((list) => (
            <datalist key={list} id={`field-${list}`}>
              {options[list].map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          ))}
        </div>

        <div>
          <p className="mb-1 text-[13px] font-medium text-slate-700">
            {t("Boundary", "මායිම")}
            {!field && <span className="text-rose-600"> *</span>}
          </p>
          <FieldLocationMapPicker
            key={field?.id ?? "new"}
            initialPoints={savedPoints}
            points={points}
            nearby={nearby}
            onChange={changePoints}
          />
        </div>

        {error && (
          <p role="alert" className="lg:col-span-2 text-sm text-rose-700">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
