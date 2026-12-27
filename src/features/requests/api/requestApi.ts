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
      query: (params) => ({
        url: "/service-requests/estimate-cost",
        method: "GET",
        params,
      }),
      transformResponse: (
        response:
          CostEstimationResponse | { data: CostEstimationBreakdown } | CostEstimationBreakdown,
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
          response?.data?.serviceRequest || response?.data?.request || response?.data || response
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
      transformResponse: ({ data }: CandidatePilotsResponse) =>
        (Array.isArray(data) ? data : (data?.candidates ?? [])).map((c) => ({
          ...c,
          // Decimal columns can arrive as text
          distanceKm: +Number(c.distanceKm).toFixed(1),
          rating: Number(c.rating) || 0,
          completedMissions: Number(c.completedMissions) || 0,
          matchScore: Number(c.matchScore) || 0,
        })),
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
          response?.data?.serviceRequest || response?.data?.request || response?.data || response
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
      invalidatesTags: (_result, _error, { requestId }) => [
        { type: "Requests" as const, id: requestId },
        { type: "Requests" as const, id: "LIST" },
      ],
    }),

    deleteServiceRequest: builder.mutation<{ success: boolean; message?: string }, number | string>(
      {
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
      },
    ),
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
