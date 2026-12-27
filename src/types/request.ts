export interface ApiVraMap {
  status: "NOT_REQUESTED" | "REQUESTED" | "UPLOADED" | string;
  requestedAt?: string;
  uploadedAt?: string;
  uploadedBy?: number | null;
  fileName?: string;
  fileUrl?: string;
  fileSize?: number;
  deliveryType?: "FILE" | "LINK" | string;
  adminNotes?: string;
  pilotNote?: string;
}

import type { Priority } from "./common";

// These mirror the enums in the database schema
export type ApiRequestStatus =
  "PENDING" | "ASSIGNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "REJECTED";
export type ServiceType = "FERTILIZING" | "DRONE_MAPPING";
export type RequestPriority = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ApiPaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "REFUNDED";
export type ApiPayoutStatus = "UNSETTLED" | "QUEUED" | "SETTLED";

/** Created by the server when the farmer confirms the job is finished */
export interface ApiPayment {
  paymentId: number;
  totalAmount: number;
  companyCommission: number;
  pilotEarnings: number;
  paymentStatus: ApiPaymentStatus;
  payoutStatus: ApiPayoutStatus;
  paymentMethod?: string | null;
  paidAt?: string | null;
}

export interface ApiFarmer {
  userId: number;
  fullName: string;
  email: string;
  mobile: string;
  nic: string;
  address: string;
  memberSince?: string;
}

export interface ApiField {
  id: number;
  fieldName: string;
  cropType: string;
  area: number;
  district: string;
  province: string;
  city: string;
  village: string;
  locationCoordinates?: [number, number][];
  createdAt?: string;
}

export interface ApiAssignedPilot {
  userId: number;
  fullName: string;
  mobile: string;
  licenceNumber: string;
  status: string;
}

export interface ApiMission {
  missionId: number;
  status: string;
  startedAt?: string | null;
  completedAt?: string | null;
  pilot?: ApiAssignedPilot | null;
  /** JSON text the pilot app writes: response, start/finish requests and map details */
  pilotNotes?: string | null;
  vra?: ApiVraMap | null;
  payment?: ApiPayment | null;
}

export interface ApiServiceRequestItem {
  requestId: number;
  requestCode: string;
  serviceType: string;
  preferredDate: string;
  priority: "HIGH" | "MEDIUM" | "LOW" | string;
  status: ApiRequestStatus;
  estimatedCost: number;
  farmer: ApiFarmer;
  field: ApiField;
  assignedPilot?: ApiAssignedPilot | null;
  mission?: ApiMission | null;
  missions?: ApiMission[];
  createdAt: string;
  updatedAt: string;
}

export interface ServiceRequestsSummary {
  totalPending: number;
  totalAssigned: number;
  totalInProgress: number;
  totalCompleted: number;
  totalCancelled: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ServiceRequestsListResponse {
  status: "success";
  data: {
    requests: ApiServiceRequestItem[];
    summary: ServiceRequestsSummary;
    pagination: PaginationMeta;
  };
}

export interface ServiceRequestDetailsResponse {
  status: "success";
  data: {
    serviceRequest: ApiServiceRequestItem;
  };
}

export interface ScoreBreakdown {
  distanceScore?: number;
  ratingScore?: number;
  experienceScore?: number;
}

export interface CandidatePilot {
  pilotId: number;
  fullName: string;
  email?: string;
  mobile?: string;
  licenceNumber?: string;
  rating: number;
  completedMissions: number;
  totalFlightHours?: number;
  distanceKm: number;
  matchScore: number;
  status?: string;
  coverageType?: string;
  recommendationBadge?: string;
  scoreBreakdown?: ScoreBreakdown;
}

export interface CandidatePilotsData {
  requestId?: number;
  requestCode?: string;
  preferredDate?: string;
  field?: {
    id: number;
    fieldName: string;
    cropType: string;
    area: number;
    district: string;
    coordinates?: {
      lat: number;
      lng: number;
    };
  };
  totalCandidates?: number;
  candidates?: CandidatePilot[];
}

export interface CandidatePilotsResponse {
  status: "success" | string;
  message?: string;
  data: CandidatePilotsData | CandidatePilot[];
}

export interface AssignPilotResponse {
  status: "success" | string;
  message?: string;
  data?: {
    serviceRequest?: ApiServiceRequestItem;
    request?: ApiServiceRequestItem;
  };
}

/** The server takes the area and crop from the field itself */
export interface CostEstimationParams {
  fieldId?: number;
  serviceType: ServiceType;
  priority: RequestPriority;
}

export interface CostEstimationBreakdown {
  area: number;
  cropType: string;
  cropCategory: string;
  serviceType: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  baseRatePerAcre: number;
  cropMultiplier: number;
  areaDiscountPercent: number;
  areaDiscountAmount: number;
  priorityMultiplier: number;
  minimumFee: number;
  isMinimumFeeApplied: boolean;
  rawCalculatedCost: number;
  totalEstimatedCost: number;
  currency: string;
  breakdownSummary: string;
}

export interface CostEstimationResponse {
  status: "success" | string;
  data: CostEstimationBreakdown;
}

export interface CreateServiceRequestDTO {
  fieldId: number;
  farmerId?: number;
  serviceType: string;
  preferredDate: string;
  priority: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | string;
  notes?: string;
  estimatedCost?: number;
}

export interface ServiceRequestQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  search?: string;
}

// Backward compatibility legacy interface for existing components if needed
export type RequestStatus = "Pending" | "Assigned" | "In Progress" | "Completed" | "Cancelled";

export interface ServiceRequest {
  id: string;
  farmer: string;
  field: string;
  crop: string;
  area: string;
  service: string;
  prefDate: string;
  weather: string;
  priority: Priority;
  status: RequestStatus;
  raw?: ApiServiceRequestItem;
}

export interface DetailedRequestInfo {
  farmerName: string;
  phone: string;
  email: string;
  district: string;
  memberSince: string;
  fieldName: string;
  crop: string;
  growthStage: string;
  service: string;
  prefDate: string;
  duration: string;
  weather: string;
  risk: string;
  area: string;
  priority: string;
  status: string;
  svgPoints: string;
  locationCoordinates?: [number, number][];
  estimatedCost?: number;
  assignedPilot?: ApiAssignedPilot | null;
  mission?: ApiMission | null;
}
