import { useQuery } from "@tanstack/react-query";
import { getMeta } from "../api/client";

export function useMeta() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["meta"],
    queryFn: getMeta,
    staleTime: 60 * 60 * 1000,
  });

  return {
    jurisdictions: data?.jurisdictions ?? [],
    states: data?.states ?? [],
    isLoading,
    isError,
  };
}
