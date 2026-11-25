
import type { UpdateAvailableUnits } from "@/api/types/evalSetting";
import { API_ENDPOINTS, GET, POST } from "../base";
import type EvalSetting from "@/api/types/evalSetting";


export const evalSettingService = {
    getEvalSetting: async (signal?: AbortSignal, projectId?: string) => {
        return GET<EvalSetting>({
            endpoint: API_ENDPOINTS.UNIT_SETTINGS.EVAL_SETTINGS,
            signal,
            projectId,
        });
    },
    saveEvalSetting: async (body: UpdateAvailableUnits) => {
        return POST<EvalSetting>({
            endpoint: API_ENDPOINTS.UNIT_SETTINGS.EVAL_SETTINGS,
            body
        });

    }
}