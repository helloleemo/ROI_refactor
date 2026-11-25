import type { PumpMappings, RequestTagMapping, TagMapping } from "@/api/types/tagMapping";

export type CleaningSection = "settings" | "global" | "chiller" | "power" | "load";
export type PercentageField = "min_chw_flow_pct" | "min_cw_flow_pct";
export type PercentageDrafts = Record<string, Partial<Record<PercentageField, string>>>;

export const getPumpMappings = (data: TagMapping): PumpMappings => ({
    chp: data.pump_mappings?.chp ?? data.chp_mappings ?? [],
    zp: data.pump_mappings?.zp ?? data.zp_mappings ?? [],
    cwp: data.pump_mappings?.cwp ?? data.cwp_mappings ?? [],
    ct: data.pump_mappings?.ct ?? data.ct_mappings ?? [],
});

export const buildCleaningRequest = (
    data: TagMapping,
    changed: ReadonlySet<CleaningSection>,
    percentageDrafts: PercentageDrafts,
): Partial<RequestTagMapping> => {
    const request: Partial<RequestTagMapping> = { upload_id: data.upload_id };
    if (changed.has("settings")) request.data_settings = data.data_settings;
    if (changed.has("global")) request.global_mapping = data.global_mapping;
    if (changed.has("chiller")) {
        request.chiller_mappings = data.chiller_mappings.map((mapping) => {
            const draft = percentageDrafts[mapping.equipment_name];
            const updated = { ...mapping };
            for (const field of ["min_chw_flow_pct", "min_cw_flow_pct"] as const) {
                if (draft?.[field] !== undefined) {
                    const value = draft[field].trim();
                    if (!value || !Number.isFinite(Number(value))) throw new Error("invalid-percentage");
                    updated[field] = Number(value);
                }
            }
            return updated;
        });
    }
    if (changed.has("power")) {
        const mappings = getPumpMappings(data);
        request.chp_mappings = mappings.chp;
        request.zp_mappings = mappings.zp;
        request.cwp_mappings = mappings.cwp;
        request.ct_mappings = mappings.ct;
    }
    if (changed.has("load")) request.load_mappings = data.load_mappings;
    return request;
};
