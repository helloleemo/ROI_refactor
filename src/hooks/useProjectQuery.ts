import { useEffect } from "react";
import { useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { subscribeMutationSuccess } from "@/api/base";

export function useProjectQuery<T>(
    projectId: string,
    getQueryKey: (projectId: string) => QueryKey,
    getData: (signal: AbortSignal, projectId: string) => Promise<T>,
    enabled = true,
) {
    const queryClient = useQueryClient();

    useEffect(
        () =>
            subscribeMutationSuccess(() => {
                const queryKey = getQueryKey(projectId);
                void queryClient.cancelQueries({ queryKey, exact: true }).then(() =>
                    queryClient.invalidateQueries({ queryKey, exact: true }),
                );
            }),
        [getQueryKey, projectId, queryClient],
    );

    return useQuery({
        queryKey: getQueryKey(projectId),
        queryFn: ({ signal }) => getData(signal, projectId),
        enabled: Boolean(projectId) && enabled,
    });
}
