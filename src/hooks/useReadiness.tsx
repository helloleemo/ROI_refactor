import { useEffect } from "react"
import { subscribeMutationSuccess } from "../api/base"
import { projectReadinessKeys } from "../api/queryKeys"
import { ProjectService } from "../api/services/project"
import { useQuery, useQueryClient } from "@tanstack/react-query"


export function useReadiness(projectId: string) {
    const queryClient = useQueryClient()

    useEffect(() => subscribeMutationSuccess(() => {
        void queryClient.invalidateQueries({ queryKey: projectReadinessKeys.byId(projectId) })
    }), [queryClient, projectId])

    return useQuery({
        queryKey: projectReadinessKeys.byId(projectId),
        queryFn: () => ProjectService.READINESS(projectId),
        enabled: Boolean(projectId),
    })
}