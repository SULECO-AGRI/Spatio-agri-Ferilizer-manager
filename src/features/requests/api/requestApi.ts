import { baseApi } from "@/store/api/baseApi";
import type {
  ApiServiceRequestItem,
  ServiceRequestsListResponse,
  ServiceRequestDetailsResponse,
  ServiceRequestQueryParams,
  CandidatePilot,
  CandidatePilotsResponse,
  AssignPilotResponse,
  CostEstimationParams,
  CostEstimationBreakdown,
  CostEstimationResponse,
  CreateServiceRequestDTO,
} from "@/types/request";

export const requestApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getServiceRequests: builder.query<
      ServiceRequestsListResponse["data"],
      ServiceRequestQueryParams | void
    >({
      query: (params) => {
        const queryParams: Record<string, string | number | boolean | undefined> = {};
        if (params) {
          if (params.page !== undefined) queryParams.page = params.page;
          if (params.limit !== undefined) queryParams.limit = params.limit;
          if (params.status && params.status !== "ALL") queryParams.status = params.status;
          if (params.priority && params.priority !== "ALL") queryParams.priority = params.priority;
          if (params.sortBy) queryParams.sortBy = params.sortBy;
          if (params.sortOrder) queryParams.sortOrder = params.sortOrder;
          if (params.search && params.search.trim()) queryParams.search = params.search.trim();
        }

        return {
          url: "/service-requests",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (response: ServiceRequestsListResponse) => response.data,
      providesTags: (result) =>
        result?.requests
          ? [
              ...result.requests.map(({ requestId }) => ({
                type: "Requests" as const,
                id: requestId,
              })),
              { type: "Requests" as const, id: "LIST" },
            ]
          : [{ type: "Requests" as const, id: "LIST" }],
    }),

    getServiceRequestById: builder.query<ApiServiceRequestItem, number | string>({
      query: (id) => ({
        url: `/service-requests/${id}`,
        method: "GET",
      }),
      transformResponse: (response: ServiceRequestDetailsResponse) => response.data.serviceRequest,
      providesTags: (_result, _error, id) => [{ type: "Requests" as const, id }],
    }),

    estimateCost: builder.query<CostEstimationBreakdown, CostEstimationParams>({
      query: (params) => {
        const queryParams: Record<string, string | number | undefined> = {};
        if (params.fieldId !== undefined) queryParams.fieldId = params.fieldId;
        if (params.area !== undefined) queryParams.area = params.area;
        if (params.cropType) queryParams.cropType = params.cropType;
        if (params.serviceType) queryParams.serviceType = params.serviceType;
        if (params.priority) queryParams.priority = params.priority;

        return {
          url: "/service-requests/estimate-cost",
          method: "GET",
          params: queryParams,
        };
      },
      transformResponse: (
        response: CostEstimationResponse | { data: CostEstimationBreakdown } | CostEstimationBreakdown,
      ) => {
        if ("data" in response && response.data) {
          return response.data;
        }
        return response as CostEstimationBreakdown;
      },
    }),

    createServiceRequest: builder.mutation<ApiServiceRequestItem, CreateServiceRequestDTO>({
      query: (body) => ({
        url: "/service-requests",
        method: "POST",
        body,
      }),
      transformResponse: (response: any) => {
        return (
          response?.data?.serviceRequest ||
          response?.data?.request ||
          response?.data ||
          response
        );
      },
      invalidatesTags: [
        { type: "Requests" as const, id: "LIST" },
        { type: "Analytics" as const },
        { type: "Fields" as const, id: "LIST" },
      ],
    }),

    getCandidatePilots: builder.query<CandidatePilot[], number | string>({
      query: (requestId) => ({
        url: `/service-requests/${requestId}/candidate-pilots`,
        method: "GET",
      }),
      transformResponse: (response: CandidatePilotsResponse | any) => {
        let list: unknown[] = [];
        const rawData = response?.data !== undefined ? response.data : response;

        if (Array.isArray(rawData)) {
          list = rawData;
        } else if (rawData && typeof rawData === "object") {
          const obj = rawData as Record<string, unknown>;
          if (Array.isArray(obj.candidates)) {
            list = obj.candidates;
          } else if (Array.isArray(obj.candidatePilots)) {
            list = obj.candidatePilots;
          } else if (Array.isArray(obj.pilots)) {
            list = obj.pilots;
          }
        }

        const normalized: CandidatePilot[] = list.map((item: unknown, index: number) => {
          const c = (item || {}) as Record<string, unknown>;
          const user = (c.user || {}) as Record<string, unknown>;
          const profile = (c.profile || user.profile || {}) as Record<string, unknown>;

          const pilotId = Number(c.pilotId || c.userId || user.userId || c.id || index + 1);
          const fullName = String(
            c.fullName ||
              user.fullName ||
              (c.firstName ? `${c.firstName} ${c.lastName || ""}` : "") ||
              (user.firstName ? `${user.firstName} ${user.lastName || ""}` : "") ||
              c.name ||
              `Pilot #${pilotId}`,
          ).trim();

          const email = String(c.email || user.email || "");
          const mobile = String(c.mobile || user.mobile || c.phone || "");
          const licenceNumber = String(
            c.licenceNumber || c.licenseNumber || profile.licenceNumber || c.license || "N/A",
          );

          const rawDistance = Number(c.distanceKm ?? c.distance_km ?? c.distance ?? 0);
          const distanceKm =
            !isNaN(rawDistance) && rawDistance > 0 ? Number(rawDistance.toFixed(1)) : 0;

          const rawRating = Number(c.rating ?? c.starRating ?? profile.rating ?? c.ratings ?? 0);
          const rating = !isNaN(rawRating) && rawRating > 0 ? Number(rawRating.toFixed(1)) : 0;

          const rawMissions = Number(
            c.completedMissions ??
              c.totalMissions ??
              profile.completedMissions ??
              profile.totalMissions ??
              0,
          );
          const totalMissions = !isNaN(rawMissions) ? rawMissions : 0;
          const completedMissions = totalMissions;
          const totalFlightHours = Number(c.totalFlightHours ?? profile.totalFlightHours ?? 0);

          let matchScore = Number(c.matchScore ?? c.matchPercentage ?? c.match ?? 0);
          if (matchScore > 0 && matchScore <= 1) {
            matchScore = Math.round(matchScore * 100);
          }
          if (isNaN(matchScore) || matchScore < 0) {
            matchScore = 0;
          }
          matchScore = Math.min(100, Math.max(0, matchScore));

          const recommendationBadge = c.recommendationBadge
            ? String(c.recommendationBadge)
            : undefined;
          const coverageType = c.coverageType ? String(c.coverageType) : undefined;
          const scoreBreakdown =
            c.scoreBreakdown && typeof c.scoreBreakdown === "object"
              ? (c.scoreBreakdown as any)
              : undefined;

          return {
            pilotId,
            fullName,
            email,
            mobile,
            licenceNumber,
            distanceKm,
            rating,
            totalMissions,
            completedMissions,
            totalFlightHours,
            matchScore: Math.round(matchScore * 10) / 10,
            coverageType,
            recommendationBadge,
            scoreBreakdown,
            status: String(c.status || "ACTIVE"),
            availabilityStatus: String(c.availabilityStatus || "READY"),
          };
        });

        normalized.sort((a, b) => b.matchScore - a.matchScore);
        return normalized;
      },
      providesTags: (_result, _error, requestId) => [
        { type: "Requests" as const, id: `CANDIDATES_${requestId}` },
      ],
    }),

    assignPilot: builder.mutation<
      ApiServiceRequestItem,
      { requestId: number | string; pilotId: number | string }
    >({
      query: ({ requestId, pilotId }) => ({
        url: `/service-requests/${requestId}/assign`,
        method: "POST",
        body: { pilotId: Number(pilotId) },
      }),
      transformResponse: (response: AssignPilotResponse | any) => {
        return (
          response?.data?.serviceRequest ||
          response?.data?.request ||
          response?.data ||
          response
        );
      },
      invalidatesTags: (_result, _error, { requestId }) => [
        { type: "Requests" as const, id: requestId },
        { type: "Requests" as const, id: "LIST" },
        { type: "Pilots" as const, id: "LIST" },
        { type: "Analytics" as const },
      ],
    }),

    uploadVraMap: builder.mutation<
      any,
      {
        requestId: number;
        missionId: number;
        fileName?: string;
        fileType?: string;
        fileData?: string;
        fileUrl?: string;
        deliveryType?: "FILE" | "LINK";
        adminNotes?: string;
      }
    >({
      query: ({ requestId, missionId, ...body }) => ({
        url: "/service-requests/" + requestId + "/missions/" + missionId + "/vra-map/upload",
        method: "POST",
        body,
      }),
      invalidatesTags: (result, error, { requestId }) => [
        { type: "ServiceRequest" as const, id: requestId },
        { type: "ServiceRequest" as const, id: "LIST" },
      ],
    }),

deleteServiceRequest: builder.mutation<
      { success: boolean; message?: string },
      number | string
    >({
      query: (id) => ({
        url: `/service-requests/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: [
        { type: "Requests" as const, id: "LIST" },
        { type: "Analytics" as const },
      ],
      async onQueryStarted(id, { dispatch, queryFulfilled, getState }) {
        const patches: Array<{ undo: () => void }> = [];
        const state = getState() as any;
        const queries = state?.api?.queries || state?.[baseApi.reducerPath]?.queries || {};

        Object.keys(queries).forEach((queryKey) => {
          if (queryKey.startsWith("getServiceRequests(")) {
            const originalArgs = queries[queryKey]?.originalArgs;
            const patch = dispatch(
              requestApi.util.updateQueryData(
                "getServiceRequests" as any,
                originalArgs,
                (draft: any) => {
                  if (draft && Array.isArray(draft.requests)) {
                    draft.requests = draft.requests.filter(
                      (r: any) =>
                        r.requestId !== Number(id) &&
                        String(r.requestId) !== String(id) &&
                        r.id !== Number(id) &&
                        String(r.id) !== String(id),
                    );
                    if (draft.pagination && draft.pagination.total > 0) {
                      draft.pagination.total = draft.pagination.total - 1;
                    }
                  }
                },
              ),
            );
            patches.push(patch);
          }
        });

        try {
          await queryFulfilled;
        } catch {
          patches.forEach((p) => p.undo());
        }
      },
    }),
  }),
});

export const {
  useGetServiceRequestsQuery,
  useLazyGetServiceRequestsQuery,
  useGetServiceRequestByIdQuery,
  useEstimateCostQuery,
  useLazyEstimateCostQuery,
  useCreateServiceRequestMutation,
  useGetCandidatePilotsQuery,
  useAssignPilotMutation,
  useDeleteServiceRequestMutation,
  useUploadVraMapMutation,
} = requestApi;
