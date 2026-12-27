import { useState, useRef } from "react";
import {
  FileText,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Send,
  Loader2,
  ExternalLink,
  Satellite,
  UserCheck,
  Link2,
  Globe,
  X,
  Info,
} from "lucide-react";
import type { ApiServiceRequestItem, ApiVraMap } from "@/types/request";
import { useUploadVraMapMutation } from "../api/requestApi";
import { API_BASE_URL } from "@/lib/apiClient";

interface VraPrescriptionCardProps {
  request: ApiServiceRequestItem;
}

export function VraPrescriptionCard({ request }: VraPrescriptionCardProps) {
  const [uploadVraMap, { isLoading }] = useUploadVraMapMutation();
  const [deliveryMethod, setDeliveryMethod] = useState<"file" | "link">("file");
  const [adminNotes, setAdminNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string>("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkName, setLinkName] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sType = (request.serviceType || "").toUpperCase();
  const isDroneMapping = sType.includes("MAPPING");

  // Drone mapping requests do not need NDVI to VRA maps
  if (isDroneMapping) {
    return null;
  }

  const mission = request.mission || request.missions?.[0];
  const assignedPilot = request.assignedPilot || mission?.pilot;

  let vra: ApiVraMap | null = mission?.vra || null;
  if (!vra && mission?.pilotNotes) {
    try {
      const parsed = JSON.parse(mission.pilotNotes);
      if (parsed?.vra) vra = parsed.vra;
    } catch (_) {}
  }

  const isRequested = vra?.status === "REQUESTED";
  const isUploaded = vra?.status === "UPLOADED";

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setErrorMessage(null);

    const reader = new FileReader();
    reader.onload = () => {
      setFileBase64(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleClearFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    setFileBase64("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!mission?.missionId) {
      setErrorMessage("No active mission found for this request.");
      return;
    }

    if (deliveryMethod === "file") {
      if (!selectedFile && !fileBase64) {
        setErrorMessage("Please select a prescription map file to send.");
        return;
      }
    } else {
      if (!linkUrl.trim()) {
        setErrorMessage("Please enter a valid prescription map or cloud storage URL.");
        return;
      }
    }

    try {
      setErrorMessage(null);

      let formattedUrl = linkUrl.trim();
      if (
        deliveryMethod === "link" &&
        formattedUrl &&
        !formattedUrl.startsWith("http://") &&
        !formattedUrl.startsWith("https://")
      ) {
        formattedUrl = `https://${formattedUrl}`;
      }

      await uploadVraMap({
        requestId: request.requestId,
        missionId: mission.missionId,
        deliveryType: deliveryMethod === "link" ? "LINK" : "FILE",
        fileName:
          deliveryMethod === "link"
            ? linkName.trim() || "Prescription Map Link (Cloud Storage)"
            : selectedFile?.name || "NDVI_to_VRA_Prescription_Map.pdf",
        fileType: deliveryMethod === "link" ? "application/url" : selectedFile?.type || "application/pdf",
        fileData: deliveryMethod === "file" ? fileBase64 : undefined,
        fileUrl: deliveryMethod === "link" ? formattedUrl : undefined,
        adminNotes:
          adminNotes.trim() ||
          (deliveryMethod === "link"
            ? "Prescription map accessible via external cloud storage link."
            : "3-zone variable rate application prescription map."),
      }).unwrap();

      setUploadSuccess(true);
      setSelectedFile(null);
      setFileBase64("");
      setLinkUrl("");
      setLinkName("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setTimeout(() => setUploadSuccess(false), 4000);
    } catch (err: any) {
      setErrorMessage(err?.data?.message || err?.message || "Failed to deliver prescription map to pilot.");
    }
  };

  const backendUrl = API_BASE_URL || "https://spatio-agri-ferilizer-manager-backend-2.onrender.com";

  const isCurrentVraLink =
    vra?.deliveryType === "LINK" ||
    Boolean(vra?.fileUrl && (vra.fileUrl.startsWith("http://") || vra.fileUrl.startsWith("https://")));

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return null;
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4 font-sans">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
            <Satellite className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              NDVI to VRA Prescription Map
            </h3>
            <p className="text-xs text-slate-400">
              Variable-rate aerial fertilizer / pesticide application zone file or cloud link
            </p>
          </div>
        </div>

        {isUploaded ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Prescription Sent
          </span>
        ) : isRequested ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 animate-pulse">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            Pilot Requested Map
          </span>
        ) : (
          <span className="text-[11px] font-medium text-slate-400 bg-slate-50 px-2.5 py-1 rounded-full border border-slate-200">
            Optional
          </span>
        )}
      </div>

      {assignedPilot && (
        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/70 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <div>
              <span className="text-xs font-semibold text-slate-800">
                Assigned Pilot: {assignedPilot.fullName}
              </span>
              <span className="text-[11px] text-slate-500 block">
                Phone: {assignedPilot.mobile} • License: {assignedPilot.licenceNumber || "Certified"}
              </span>
            </div>
          </div>
          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/60 px-2 py-0.5 rounded-md">
            Accepted by Pilot
          </span>
        </div>
      )}

      {isRequested && (
        <div className="p-3.5 bg-amber-50/80 border border-amber-200 rounded-xl flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-900">
              Pilot {assignedPilot?.fullName || "Assigned Pilot"} has requested an NDVI to VRA Prescription Map
            </p>
            {vra?.pilotNote && (
              <p className="text-xs text-amber-800 italic bg-amber-100/60 p-1.5 rounded-md">
                "{vra.pilotNote}"
              </p>
            )}
            <p className="text-[11px] text-amber-700">
              Please upload the prescription zones file (PDF, GeoTIFF, PNG, Shapefile) or provide an external cloud storage link (Google Drive, Dropbox, AWS S3) below so the pilot can commence variable-rate spraying.
            </p>
          </div>
        </div>
      )}

      {isUploaded && vra && (
        <div className="p-4 bg-emerald-50/50 border border-emerald-200/80 rounded-xl space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-2 bg-emerald-100/70 text-emerald-700 rounded-lg shrink-0">
                {isCurrentVraLink ? <Globe className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-xs font-semibold text-emerald-950 font-mono truncate">
                    {vra.fileName || (isCurrentVraLink ? "Cloud Prescription Link" : "NDVI_to_VRA_Prescription_Map.pdf")}
                  </p>
                  <span className="text-[10px] font-medium px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md shrink-0">
                    {isCurrentVraLink ? "External Cloud Link" : "Direct File"}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <p className="text-[10px] text-emerald-700">
                    Delivered on {new Date(vra.uploadedAt || "").toLocaleDateString()}
                  </p>
                  {vra.fileSize ? (
                    <span className="text-[10px] text-emerald-600">• {formatFileSize(vra.fileSize)}</span>
                  ) : null}
                </div>
                {isCurrentVraLink && vra.fileUrl && (
                  <p className="text-[11px] text-emerald-700 underline truncate max-w-sm mt-0.5" title={vra.fileUrl}>
                    {vra.fileUrl}
                  </p>
                )}
              </div>
            </div>

            {vra.fileUrl && (
              <a
                href={vra.fileUrl.startsWith("http") ? vra.fileUrl : backendUrl + vra.fileUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-emerald-300 text-emerald-800 rounded-lg text-xs font-semibold hover:bg-emerald-100 transition-colors shrink-0 shadow-2xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>{isCurrentVraLink ? "Open Link" : "View File"}</span>
              </a>
            )}
          </div>

          {vra.adminNotes && (
            <div className="text-xs text-emerald-900 bg-white/80 p-2.5 rounded-lg border border-emerald-100">
              <span className="font-semibold block text-[10px] text-emerald-700 uppercase tracking-wider mb-0.5">
                Prescription Dosage & Notes:
              </span>
              {vra.adminNotes}
            </div>
          )}
        </div>
      )}

      <div className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-semibold text-slate-700">
            {isUploaded ? "Replace / Update Prescription Map:" : "Provide Prescription Map for Pilot:"}
          </label>

          {/* Delivery Method Selector (Tabs) */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/60">
            <button
              type="button"
              onClick={() => {
                setDeliveryMethod("file");
                setErrorMessage(null);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                deliveryMethod === "file"
                  ? "bg-white text-slate-900 shadow-2xs font-semibold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload File</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDeliveryMethod("link");
                setErrorMessage(null);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                deliveryMethod === "link"
                  ? "bg-white text-emerald-800 shadow-2xs font-semibold"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Share Link</span>
            </button>
          </div>
        </div>

        {/* METHOD 1: Direct File Upload */}
        {deliveryMethod === "file" && (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/30 transition-all rounded-xl p-4 text-center cursor-pointer select-none group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,.geojson,.zip"
              onChange={handleFileChange}
              className="hidden"
            />
            <UploadCloud className="w-6 h-6 text-slate-400 group-hover:text-emerald-600 transition-colors mx-auto mb-1.5" />
            <p className="text-xs font-medium text-slate-700">
              {selectedFile ? (
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span>{selectedFile.name}</span>
                  <span className="text-[11px] font-normal text-emerald-600">({formatFileSize(selectedFile.size)})</span>
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="p-0.5 rounded-full hover:bg-rose-100 text-rose-500 ml-1 cursor-pointer"
                    title="Remove file"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ) : (
                "Click to browse or drag & drop NDVI / VRA map file"
              )}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              Supports PDF, GeoTIFF (.tif, .tiff), PNG, JPG, GeoJSON, or ZIP
            </p>
          </div>
        )}

        {/* METHOD 2: External Link / Cloud URL */}
        {deliveryMethod === "link" && (
          <div className="space-y-2.5 p-3.5 bg-slate-50/80 border border-slate-200/80 rounded-xl">
            <div className="flex items-start gap-2 bg-emerald-50/80 border border-emerald-100 p-2.5 rounded-lg text-emerald-800">
              <Info className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <p className="text-[11px] leading-relaxed">
                <strong className="font-semibold">Ideal for large files:</strong> Large GeoTIFF rasters, drone orthomosaics, or multi-file Shapefiles can be hosted on Google Drive, Dropbox, OneDrive, or AWS S3 and linked directly.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Cloud / Storage Map Link (URL) <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                  <Link2 className="w-4 h-4" />
                </div>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://drive.google.com/file/d/... or https://onedrive... or S3 link"
                  className="w-full text-xs pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Dataset / Map Label (Optional):
              </label>
              <input
                type="text"
                value={linkName}
                onChange={(e) => setLinkName(e.target.value)}
                placeholder="e.g. Field_North_Zoned_NDVI_Prescription_GeoTIFF.tif"
                className="w-full text-xs px-3 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            Prescription Notes & Application Instructions:
          </label>
          <textarea
            value={adminNotes}
            onChange={(e) => setAdminNotes(e.target.value)}
            placeholder="e.g. Zone 1 (High NDVI): 25 L/ha, Zone 2: 40 L/ha, Zone 3: 55 L/ha. Spray height: 3.5m."
            rows={2}
            className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
          />
        </div>

        {errorMessage && (
          <div className="p-2.5 bg-rose-50 text-rose-700 border border-rose-200 rounded-xl text-xs">
            {errorMessage}
          </div>
        )}

        {uploadSuccess && (
          <div className="p-2.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-medium flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Prescription map successfully delivered to Pilot!</span>
          </div>
        )}

        <button
          type="button"
          disabled={
            isLoading ||
            (deliveryMethod === "file" && !selectedFile && !fileBase64) ||
            (deliveryMethod === "link" && !linkUrl.trim())
          }
          onClick={handleUpload}
          className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center justify-center gap-1.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Delivering to Pilot...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>
                {deliveryMethod === "link" ? "Send VRA Map Link to Pilot" : "Send VRA Map to Pilot"}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
