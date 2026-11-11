
import type { EquipmentCategory, EquipmentField, EquipementResponse } from "@/api/types/equipment";
import { getModesWithData, getSelectedModes, isModeDataEmpty, normalizeModeData } from "../helpers/iplvNplv";

// interface FieldExceptionProps {
//     field: EquipmentField;
// }

const isDesignApproachTemp = (field: EquipmentField) => field.key === "design_approach_temp";
// const isDesignApproachTemp = (fields: EquipmentField) => field.key === "design_approach_temp";

const isDataGridHiddenField = (field: EquipmentField) => field.key === "iplv_nplv_data" || field.key === "iplv_nplv_mode";

// const isFieldReadonly = (field: EquipmentField) =>
//     field.key === "motor_power_kw" || field.readonly || isWetBulbTemperature(field);


const getFieldExceptionValue = (field: EquipmentField, value?: unknown) =>
    isOtherDefualtField(field, value);

const getInitialSpecs = (
    category?: EquipmentCategory,
    equipment?: EquipementResponse | null,
    exceptionFields?: Record<string, unknown>,
) => {
    if (!category) return {};

    const initialSpecs = category.fields.reduce<Record<string, unknown>>((specs, field) => {
        specs[field.key] =
            equipment?.specs[field.key] ??
            getFieldExceptionValue(field, exceptionFields?.[field.key]) ??
            category.default_specs[field.key] ??
            field.default ??
            "";
        return specs;
    }, {});

    if (equipment && category.fields.some((field) => field.key === "iplv_nplv_mode")) {
        initialSpecs.iplv_nplv_mode = getModesWithData(
            equipment.specs.iplv_nplv_data,
            equipment.specs.iplv_nplv_mode ?? ["IPLV", "NPLV"],
        );
    }

    return initialSpecs;
};

const normalizeFieldValue = (field: EquipmentField, value: unknown, mode?: unknown) => {
    if (field.key === "iplv_nplv_mode") {
        return getSelectedModes(value);
    }

    if (field.key === "iplv_nplv_data") {
        return normalizeModeData(value, mode);
    }

    const fieldType = field.field_type.toLowerCase();
    if (["number", "integer", "float"].includes(fieldType)) {
        return value === "" ? null : Number(value);
    }
    return value;
};

const isRequiredFieldEmpty = (field: EquipmentField, value: unknown, mode?: unknown) => {
    const fieldType = field.field_type.toLowerCase();
    if (fieldType === "boolean" || fieldType === "bool") return false;
    if (field.key === "iplv_nplv_mode") return false;

    if (field.key === "iplv_nplv_data") {
        return isModeDataEmpty(value, mode);
    }

    return value === null || value === undefined || String(value).trim() === "";
};

// const FieldException = ({ field }: FieldExceptionProps) => {
//     return isFieldReadonly(field) ? <span aria-label="不可編輯" /> : null;
// };

const isOtherDefualtField = (field: EquipmentField, value?: unknown) => {
    return field.key === "design_approach_temp" ? value : undefined;
}

export {
    getInitialSpecs,
    // isFieldReadonly,
    isDataGridHiddenField,
    isRequiredFieldEmpty,
    isDesignApproachTemp,
    normalizeFieldValue,
    getFieldExceptionValue,
};
// export default FieldException;