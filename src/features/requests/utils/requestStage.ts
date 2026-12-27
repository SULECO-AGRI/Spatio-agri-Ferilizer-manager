import type { ApiMission, ApiServiceRequestItem } from "@/types/request";

/** The mission that currently matters: the linked one, else the newest */
export function getMission(request: ApiServiceRequestItem): ApiMission | undefined {
  if (request.mission) return request.mission;
  return [...(request.missions ?? [])].sort((a, b) => b.missionId - a.missionId)[0];
}

/** When a completed job was finished */
export const getFinishedDate = (request: ApiServiceRequestItem): string =>
  getMission(request)?.completedAt ?? request.preferredDate;

/** Nothing more will happen on this request */
export const isClosedRequest = (request: ApiServiceRequestItem): boolean =>
  ["COMPLETED", "CANCELLED", "REJECTED"].includes(request.status);

/** What a finished job was billed; 0 when it has no valid payment */
export function getBilledAmount(request: ApiServiceRequestItem): number {
  const payment = getMission(request)?.payment;
  if (!payment || payment.paymentStatus === "FAILED" || payment.paymentStatus === "REFUNDED") {
    return 0;
  }
  return Number(payment.totalAmount) || 0;
}

export interface StageNote {
  en: string;
  si: string;
  tone: "neutral" | "attention";
}

/**
 * What a job is waiting for, beyond its plain status. The pilot app records
 * its replies in the mission notes, so they are read from there.
 */
export function getStageNote(request: ApiServiceRequestItem): StageNote | null {
  const mission = getMission(request);
  if (!mission || isClosedRequest(request)) return null;

  const status = (mission.status || "").toUpperCase();
  const notes = mission.pilotNotes || "";
  const lower = notes.toLowerCase();

  if (request.status === "PENDING") {
    const declined =
      ["FAILED", "REJECTED", "CANCELLED"].includes(status) ||
      lower.includes("rejected") ||
      lower.includes("cancelled");
    return declined
      ? { en: "Declined by the last pilot", si: "පෙර නියමුවා ප්‍රතික්ෂේප කළා", tone: "attention" }
      : null;
  }
  if (notes.includes("COMPLETE_REQUESTED") && status !== "COMPLETED") {
    return {
      en: "Farmer to confirm finish",
      si: "ගොවියා නිමාව තහවුරු කළ යුතුයි",
      tone: "attention",
    };
  }
  if (request.status === "IN_PROGRESS" || status === "IN_PROGRESS") return null;
  if (notes.includes("START_REQUESTED")) {
    return {
      en: "Farmer to confirm start",
      si: "ගොවියා ආරම්භය තහවුරු කළ යුතුයි",
      tone: "attention",
    };
  }
  if (
    status === "ACCEPTED" ||
    notes.includes('"pilotResponse":"ACCEPTED"') ||
    notes.includes('"status":"ACCEPTED"')
  ) {
    return { en: "Accepted by pilot", si: "නියමුවා පිළිගත්තා", tone: "neutral" };
  }
  return { en: "Waiting for pilot", si: "නියමුවාගේ පිළිතුර බලාපොරොත්තුවෙන්", tone: "attention" };
}

const startOfDay = (value: Date) =>
  new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();

/** Whole days from today; negative means the date has passed */
export function daysFromToday(date: string | Date): number {
  return Math.round((startOfDay(new Date(date)) - startOfDay(new Date())) / 86_400_000);
}

/** "Today", "Tomorrow", "3 days late", or a short date */
export function formatDueDay(date: string, isSinhala: boolean): string {
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "–";
  const days = daysFromToday(value);
  if (days === 0) return isSinhala ? "අද" : "Today";
  if (days === 1) return isSinhala ? "හෙට" : "Tomorrow";
  if (days < 0) {
    return isSinhala
      ? `දින ${-days} ක් ප්‍රමාදයි`
      : `${-days} ${days === -1 ? "day" : "days"} late`;
  }
  return value.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
