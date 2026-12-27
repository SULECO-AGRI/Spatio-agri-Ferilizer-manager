export type PilotStatus = "ACTIVE" | "INACTIVE" | "ON_MISSION" | "SUSPENDED" | string;

/**
 * Backend Live Pilot Item shape matching GET /pilots
 */
export interface ApiPilotItem {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  mobile: string;
  licenceNumber: string;
  serviceArea?: [number, number][] | [number, number] | any;
  status: PilotStatus;
  ratings?: number | null;
  rating?: number | null;
  averageRatings?: number | null;
  completedMissions: number;
  totalFlightHours: number;
  activeMissionsCount: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * Alias Pilot to ApiPilotItem for consistent live data modeling
 */
export type Pilot = ApiPilotItem;

export interface PilotsPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PilotsListResponse {
  status: string;
  data: {
    pilots: ApiPilotItem[];
    pagination: PilotsPagination;
  };
}

export interface PilotQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  sortBy?: "createdAt" | "name" | "ratings" | "completedMissions" | "totalFlightHours" | string;
  sortOrder?: "asc" | "desc";
}

export interface PilotStatsDTO {
  ratings?: number | null;
  rating?: number | null;
  averageRatings?: number | null;
  completedMissions: number;
  totalFlightHours: number;
  scheduledMissions: number;
  inProgressMissions: number;
  failedMissions: number;
  totalEarnings: number;
  pendingPayouts: number;
  totalReviews: number;
}

export interface PilotProfileDetailDTO {
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  mobile: string;
  licenceNumber: string;
  serviceArea?: [number, number][] | [number, number] | any;
  status: string;
  role: string;
  stats: PilotStatsDTO;
  createdAt: string;
  updatedAt: string;
}

export interface PilotDetailsResponse {
  status: string;
  data: {
    pilot: PilotProfileDetailDTO;
  };
}

/** One row of GET /pilots/:id/missions */
export interface PilotMissionItem {
  missionId: number;
  requestId: number;
  requestCode: string;
  serviceType: string;
  preferredDate: string;
  status: string;
  completedAt?: string | null;
  field?: { id: number; fieldName: string; district?: string };
  payment?: { pilotEarnings?: number };
}
