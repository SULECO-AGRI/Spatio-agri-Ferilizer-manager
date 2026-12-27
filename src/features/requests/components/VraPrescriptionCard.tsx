import { useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import { Button, FormField, Panel, Segmented, errorMessage } from "@/components/common";
import { useText } from "@/hooks/useText";
import { API_BASE_URL } from "@/lib/apiClient";
import { formatDate } from "@/lib/utils";
import type { ApiServiceRequestItem, ApiVraMap } from "@/types/request";
import { useUploadVraMapMutation } from "../api/requestApi";
import { getMission } from "../utils/requestStage";

function readVra(notes?: string | null): ApiVraMap | null {
  if (!notes) return null;
  try {
    return JSON.parse(notes)?.vra ?? null;
  } catch {
    return null;
  }
}

const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

/** Sends the variable-rate prescription map to the assigned pilot. */
export function VraPrescriptionCard({ request }: { request: ApiServiceRequestItem }) {
  const t = useText();
  const [uploadVraMap, { isLoading }] = useUploadVraMapMutation();
  const [method, setMethod] = useState<"file" | "link">("file");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<{ file: File; data: string } | null>(null);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const [isReplacing, setIsReplacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Mapping flights produce the map, so they never need one
  if ((request.serviceType || "").toUpperCase().includes("MAPPING")) return null;

  const mission = getMission(request);
  if (!mission?.missionId || !request.assignedPilot) return null;

  const vra = mission.vra || readVra(mission.pilotNotes);
  const isUploaded = vra?.status === "UPLOADED";
  const isRequested = vra?.status === "REQUESTED";
  const showForm = !isUploaded || isReplacing;
  if (showForm && ["CANCELLED", "REJECTED"].includes(request.status)) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    if (!picked) return;
    setError(null);
    const reader = new FileReader();
    reader.onload = () => setFile({ file: picked, data: reader.result as string });
    reader.onerror = () => setError(t("Could not read that file.", "ගොනුව කියවිය නොහැකි විය."));
    reader.readAsDataURL(picked);
  };

  const handleSend = async () => {
    setError(null);
    const url = linkUrl.trim();
    try {
      await uploadVraMap({
        requestId: request.requestId,
        missionId: mission.missionId,
        adminNotes: notes.trim() || undefined,
        ...(method === "link"
          ? {
              deliveryType: "LINK" as const,
              fileName: linkName.trim() || "Prescription map link",
              fileType: "application/url",
              fileUrl: /^https?:\/\//i.test(url) ? url : `https://${url}`,
            }
          : {
              deliveryType: "FILE" as const,
              fileName: file!.file.name,
              fileType: file!.file.type || "application/octet-stream",
              fileData: file!.data,
            }),
      }).unwrap();
      setFile(null);
      setLinkUrl("");
      setLinkName("");
      setNotes("");
      setIsReplacing(false);
    } catch (err) {
      setError(
        errorMessage(err, t("Could not send the map. Try again.", "සිතියම යැවිය නොහැකි විය.")),
      );
    }
  };

  return (
    <Panel
      title={t("Prescription map", "පොහොර යෙදීමේ සිතියම")}
      aside={
        isRequested && (
          <span className="text-[13px] text-amber-800">
            {t("Asked for by pilot", "නියමුවා ඉල්ලා ඇත")}
          </span>
        )
      }
    >
      {isUploaded && vra && (
        <div className="text-sm">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium text-slate-900 truncate" title={vra.fileName}>
                {vra.fileName || t("Map", "සිතියම")}
              </p>
              <p className="text-[13px] text-slate-500">
                {[
                  vra.uploadedAt &&
                    t(
                      `Sent ${formatDate(vra.uploadedAt)}`,
                      `යැවූ දිනය ${formatDate(vra.uploadedAt)}`,
                    ),
                  vra.fileSize && formatFileSize(vra.fileSize),
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
            {vra.fileUrl && /^(https?:\/\/|\/)/i.test(vra.fileUrl) && (
              <a
                href={vra.fileUrl.startsWith("/") ? API_BASE_URL + vra.fileUrl : vra.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 shrink-0 text-[13px] font-medium text-emerald-700 hover:underline"
              >
                {t("Open", "විවෘත කරන්න")}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
          {vra.adminNotes && <p className="mt-2 text-slate-700">{vra.adminNotes}</p>}
          {!isReplacing && request.status !== "COMPLETED" && (
            <Button size="sm" className="mt-3" onClick={() => setIsReplacing(true)}>
              {t("Replace", "වෙනස් කරන්න")}
            </Button>
          )}
        </div>
      )}

      {isRequested && vra?.pilotNote && (
        <p className="mb-3 text-sm text-slate-700">“{vra.pilotNote}”</p>
      )}

      {showForm && (
        <div className={`space-y-3 ${isUploaded ? "mt-4 pt-4 border-t border-slate-200" : ""}`}>
          <Segmented
            label={t("How to send", "යවන ආකාරය")}
            value={method}
            onChange={(m) => {
              setMethod(m);
              setError(null);
            }}
            options={[
              { id: "file", label: t("File", "ගොනුව") },
              { id: "link", label: t("Link", "සබැඳිය") },
            ]}
          />
          {method === "file" ? (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.geojson,.zip"
                onChange={handleFileChange}
                className="hidden"
              />
              <Button
                className="w-full"
                onClick={() => {
                  // Clear first so the same file can be picked again
                  if (fileInputRef.current) fileInputRef.current.value = "";
                  fileInputRef.current?.click();
                }}
              >
                <span className="truncate">
                  {file
                    ? `${file.file.name} (${formatFileSize(file.file.size)})`
                    : t("Choose file", "ගොනුවක් තෝරන්න")}
                </span>
              </Button>
              <p className="text-[13px] text-slate-500">PDF, GeoTIFF, PNG, JPG, GeoJSON, ZIP</p>
            </>
          ) : (
            <>
              <input
                type="url"
                aria-label={t("Map link", "සිතියම් සබැඳිය")}
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://"
                className="input"
              />
              <input
                type="text"
                aria-label={t("Link name", "සබැඳියේ නම")}
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder={t("Name (optional)", "නම (අවශ්‍ය නම්)")}
                className="input"
              />
            </>
          )}
          <FormField label={t("Notes for the pilot", "නියමුවාට සටහන්")}>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input"
            />
          </FormField>
          {error && (
            <p role="alert" className="text-sm text-rose-700">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              variant="primary"
              busy={isLoading}
              disabled={method === "file" ? !file : !linkUrl.trim()}
              onClick={handleSend}
              className="flex-1"
            >
              {t("Send to pilot", "නියමුවාට යවන්න")}
            </Button>
            {isReplacing && (
              <Button onClick={() => setIsReplacing(false)} disabled={isLoading}>
                {t("Cancel", "අවලංගු කරන්න")}
              </Button>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
