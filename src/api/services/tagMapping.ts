import { API_ENDPOINTS } from "@/api/base/apiEndpoint";
import type { CalculateLoad, cleaningReason, CleaningLogsResponse, PatchTagMapping, RequestTagMapping, TagMapping } from "../types/tagMapping";
import { GET, PATCH, POST, PUT } from "../base";

export const tagMappingService = {
    get: async (signal?: AbortSignal, projectId?: string) => {
        return GET<TagMapping>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.TAG_MAPPING,
            signal,
            projectId,

        });

    },
    update: async (body: Partial<RequestTagMapping>) => {
        return PUT<TagMapping>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.TAG_MAPPING,
            body
        });
    },
    patchCell: async (body: Partial<PatchTagMapping>) => {
        return PATCH<TagMapping>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.TAG_MAPPING_CELL_UPDATE,
            body
        });
    },
    calculate: async () => {
        return POST<CalculateLoad>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.TAG_MAPPING_CALCULATE,
        })
    },
    reset: async () => {
        return POST<void>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.TAG_MAPPING_RESET,
        });
    },
    cleaningLogs: async (reason?: cleaningReason, page = 1, pageSize = 1000, signal?: AbortSignal, projectId?: string) => {
        return GET<CleaningLogsResponse>({
            endpoint: API_ENDPOINTS.TAG_MAPPING.CLEANING_LOGS,
            query: {
                reason,
                page,
                page_size: pageSize
            },
            signal,
            projectId,
        });
    },
    exportCsv: async () => {
        return GET({
            endpoint: API_ENDPOINTS.TAG_MAPPING.EXPORT_CSV,
        });
    },

}