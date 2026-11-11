import type { EquipmentField } from "@/api/types/equipment";


export const formatOneDecimal = (value: unknown) => {
    if (value === null || value === undefined || value === "") return "-";

    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? Number(numericValue.toFixed(1)) : String(value);
};

export const formatTwoDecimals = (value: unknown) => {
    if (value === null || value === undefined || value === "") return "-";

    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? Number(numericValue.toFixed(2)) : String(value);
};

export const formatThreeDecimals = (value: unknown) => {
    if (value === null || value === undefined || value === "") return "-";

    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? Number(numericValue.toFixed(3)) : String(value);
};


export const normalizeLeadingZeros = (input: string) =>
    input.replace(/^([+-]?)0+(?=\d)/, "$1");

export const getEquipmentDecimalPlaces = (fieldKey: string) =>
    ["efficiency_kw_per_rt", "cop"].includes(fieldKey.toLowerCase()) ? 3 : 1;

export const roundEquipmentSpecs = (
    specs: Record<string, unknown>,
    fields: EquipmentField[] = [],
) => {
    const roundedSpecs = { ...specs };
    for (const field of fields) {
        if (
            field.options?.length ||
            field.key === "iplv_nplv_data" ||
            !["number", "integer", "float"].includes(field.field_type.toLowerCase())
        ) continue;

        const value = specs[field.key];
        if (value === null || value === undefined || value === "") continue;

        const numericValue = Number(value);
        if (!Number.isFinite(numericValue)) continue;

        roundedSpecs[field.key] = getEquipmentDecimalPlaces(field.key) === 3
            ? formatThreeDecimals(numericValue)
            : formatOneDecimal(numericValue);
    }
    return roundedSpecs;
};

export const normalizeEquipmentDecimalInput = (input: string, fieldKey: string) => {
    if (!/^[+-]?\d*\.?\d*$/.test(input)) return null;

    const [integerPart, decimalPart] = normalizeLeadingZeros(input).split(".");
    return decimalPart === undefined
        ? integerPart
        : `${integerPart}.${decimalPart.slice(0, getEquipmentDecimalPlaces(fieldKey))}`;
};

export const normalizeDecimalInput = (input: string) => {
    if (input === "") return "";

    if (!/^\d*\.?\d*$/.test(input)) return null;

    const [integerPart, decimalPart] = input.split(".");
    const normalizedInteger = integerPart.replace(/^0+(?=\d)/, "") || "0";

    return decimalPart === undefined
        ? normalizedInteger
        : `${normalizedInteger}.${decimalPart.slice(0, 3)}`;
};