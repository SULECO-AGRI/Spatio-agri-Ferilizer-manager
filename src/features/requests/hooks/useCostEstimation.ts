import { useState, useEffect } from "react";
import { useEstimateCostQuery } from "../api/requestApi";
import type { CostEstimationParams } from "@/types/request";

interface UseCostEstimationOptions {
  debounceMs?: number;
  skip?: boolean;
}

export function useCostEstimation(
  params: CostEstimationParams,
  options: UseCostEstimationOptions = {},
) {
  const { debounceMs = 300, skip = false } = options;

  const [debouncedParams, setDebouncedParams] = useState<CostEstimationParams>(params);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedParams(params);
    }, debounceMs);
    return () => clearTimeout(handler);
  }, [params.fieldId, params.serviceType, params.priority, debounceMs]);

  const shouldSkip = skip || !debouncedParams.fieldId;

  const {
    data: estimation,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useEstimateCostQuery(debouncedParams, {
    skip: shouldSkip,
    refetchOnMountOrArgChange: true,
  });

  return {
    estimation: estimation || null,
    isLoading: isLoading || (isFetching && !estimation),
    isFetching,
    isError,
    error,
    refetch,
    isReady: !shouldSkip && Boolean(estimation),
  };
}

export default useCostEstimation;
