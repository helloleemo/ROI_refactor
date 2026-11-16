import { tagMappingKeys } from "@/api/queryKeys";
import { tagMappingService } from "@/api/services/tagMapping";
import { useProjectQuery } from "@/hooks/useProjectQuery";

export function useTagMapping(projectId: string) {
    return useProjectQuery(projectId, tagMappingKeys.byProjectId, tagMappingService.get);
}
