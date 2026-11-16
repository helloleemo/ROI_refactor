import type { MAndVBaseline } from "@/api/types/mAndVBaseline";
import type { DataQuality, GlobalMappingType, TagMapping } from "@/api/types/tagMapping";

const requiredGlobalMappingKeys = [
    "col_t_out",
    "col_t_wb",
    "col_flow",
    "col_chw_in",
    "col_chw_out",
    "col_chw_setpoint",
    "col_cw_in",
    "col_cw_out",
] as const satisfies readonly (keyof GlobalMappingType)[];

export const hasUploadedCsv = (tagMapping: TagMapping): boolean => {
    const uploadId = tagMapping.upload_id;
    return uploadId !== undefined && uploadId !== null && String(uploadId).trim() !== "";
};

export const isDataCleaningCompleted = (tagMapping: TagMapping): boolean => {
    const globalMapping = tagMapping.global_mapping;
    if (!hasUploadedCsv(tagMapping) || !globalMapping) {
        return false;
    }

    return requiredGlobalMappingKeys.every((key) => {
        const value = globalMapping[key];
        return typeof value === "string" && value.trim() !== "";
    });
};

export const hasValidData = (dataQuality: DataQuality): boolean => {
    const finalValidLen = dataQuality.final_valid_len;
    const isValid = finalValidLen !== undefined && finalValidLen !== null && finalValidLen > 0;
    return isValid;
}

export const isDataQualityReportCompleted = (tagMapping: TagMapping): boolean => {
    const dataQuality = tagMapping.calculation_results?.data_quality;
    return dataQuality != null && hasValidData(dataQuality);
};

export const hasModelResults = (modelResults: MAndVBaseline): boolean => {
    const isModelResults = modelResults.model_results;
    return isModelResults != null;
}