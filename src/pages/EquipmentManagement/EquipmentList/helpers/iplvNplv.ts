import { formatThreeDecimals } from "./formatDecimal";

export interface IplvNplvRow {
    load_ratio?: string;
    cw_temp_in?: number | string | null;
    kw_per_rt?: number | string | null;
}

export type IplvNplvMode = "IPLV" | "NPLV";
export type IplvNplvData = Partial<Record<IplvNplvMode, IplvNplvRow[]>>;

const roundModeRows = (rows: unknown): unknown => {
    if (!Array.isArray(rows)) return rows;

    return rows.map((row: unknown) => {
        if (!row || typeof row !== "object" || Array.isArray(row)) return row;

        const roundedRow: Record<string, unknown> = { ...row };
        for (const key of ["cw_temp_in", "kw_per_rt"]) {
            const value = roundedRow[key];
            if (
                (typeof value !== "number" && typeof value !== "string") ||
                (typeof value === "string" && value.trim() === "") ||
                !Number.isFinite(Number(value))
            ) continue;

            const roundedValue = formatThreeDecimals(value);
            roundedRow[key] = typeof value === "string" ? String(roundedValue) : roundedValue;
        }
        return roundedRow;
    });
};

export const roundIplvNplvData = (value: unknown): unknown => {
    if (Array.isArray(value)) return roundModeRows(value);
    if (!value || typeof value !== "object") return value;

    const roundedData: Record<string, unknown> = { ...value };
    for (const mode of ["IPLV", "NPLV"]) {
        if (Object.hasOwn(roundedData, mode)) roundedData[mode] = roundModeRows(roundedData[mode]);
    }
    return roundedData;
};

export const getSelectedModes = (mode: unknown): IplvNplvMode[] => {
    const values = (Array.isArray(mode) ? mode : mode ? [mode] : [])
        .map((item) => String(item).toUpperCase());
    return (["IPLV", "NPLV"] as const).filter((item) => values.includes(item));
};

export const getModeRows = (value: unknown, mode: IplvNplvMode): IplvNplvRow[] => {
    const rows = Array.isArray(value)
        ? value
        : value && typeof value === "object"
            ? (value as IplvNplvData)[mode]
            : undefined;
    if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((row) => row && typeof row === "object" ? { ...row } : {});
    }
    return ["100%", "75%", "50%", "25%"].map((load_ratio) => ({
        load_ratio,
        cw_temp_in: "",
        kw_per_rt: "",
    }));
};

export const getModesWithData = (
    value: unknown,
    mode: unknown = ["IPLV", "NPLV"],
): IplvNplvMode[] =>
    getSelectedModes(mode).filter((selectedMode) =>
        getModeRows(value, selectedMode).some(({ kw_per_rt }) =>
            (typeof kw_per_rt === "number" || typeof kw_per_rt === "string") &&
            String(kw_per_rt).trim() !== "" &&
            Number.isFinite(Number(kw_per_rt)),
        ),
    );

export const updateModeCell = (
    value: unknown,
    selectedModes: IplvNplvMode[],
    mode: IplvNplvMode,
    index: number,
    key: "cw_temp_in" | "kw_per_rt",
    cellValue: string,
): IplvNplvData => {
    const data: IplvNplvData = Array.isArray(value)
        ? Object.fromEntries(selectedModes.map((item) => [item, getModeRows(value, item)]))
        : value && typeof value === "object" ? { ...value } : {};
    data[mode] = getModeRows(value, mode).map((row, rowIndex) =>
        rowIndex === index ? { ...row, [key]: cellValue } : row,
    );
    return data;
};

export const isModeDataEmpty = (value: unknown, mode: unknown) =>
    getSelectedModes(mode).some((selectedMode) =>
        getModeRows(value, selectedMode).some((row) =>
            [row.load_ratio, row.cw_temp_in, row.kw_per_rt].some((item) =>
                item === null || item === undefined || String(item).trim() === "",
            ),
        ),
    );

export const normalizeModeData = (value: unknown, mode: unknown): IplvNplvData =>
    Object.fromEntries(getSelectedModes(mode).map((selectedMode) => [
        selectedMode,
        getModeRows(value, selectedMode),
    ]));