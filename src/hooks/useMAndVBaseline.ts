import { mAndVBaselineKeys } from "@/api/queryKeys";
import { mAndVBaselineService } from "@/api/services/mAndVBaseline";
import { useProjectQuery } from "@/hooks/useProjectQuery";

export function useMAndVBaseline(projectId: string, enabled: boolean) {
    return useProjectQuery(projectId, mAndVBaselineKeys.byProjectId, mAndVBaselineService.get, enabled);
}
