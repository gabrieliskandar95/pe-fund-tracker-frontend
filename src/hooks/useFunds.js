import { useInfiniteQuery } from "@tanstack/react-query";
import { getFunds } from "../api/client";

export function useFunds(params = {}) {
  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      queryKey: ["funds", params],
      queryFn: ({ pageParam = 1 }) => getFunds({ ...params, page: pageParam }),
      getNextPageParam: (lastPage, allPages) => {
        const loaded = allPages.reduce((sum, p) => sum + p.results.length, 0);
        return loaded < lastPage.total ? allPages.length + 1 : undefined;
      },
      keepPreviousData: true,
    });

  const funds = data?.pages.flatMap((p) => p.results) ?? [];
  const total = data?.pages[0]?.total ?? 0;

  return { funds, total, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage };
}
