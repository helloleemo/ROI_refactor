
import { equipmentDataKeys } from "@/api/queryKeys";
import { evalSettingService } from "@/api/services/evelSetting";
import { useProject } from "@/contexts/ProjectContext";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";


export function useEquipmentParams() {
    const { currentProject } = useProject();
    const projectId = currentProject ? String(currentProject.id) : "";

    const query = useQuery({
        queryKey: equipmentDataKeys.unit(projectId),
        queryFn: ({ signal }) => evalSettingService.getEvalSetting(signal, projectId),
        enabled: Boolean(projectId),
        staleTime: 30 * 60 * 1000,
    });

    useEffect(() => {
        if (query.error) {
            console.error("Failed to get units:", query.error);
        }
    }, [query.error]);

    return { units: query.data };
}