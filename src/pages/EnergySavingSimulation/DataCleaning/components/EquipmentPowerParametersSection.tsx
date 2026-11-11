import { Box, MenuItem, Select, Typography } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { PumpMappings } from "@/api/types/tagMapping";
import { tagMappingService } from "@/api/services/tagMapping";
import DataGridNoRowsOverlay from "@/components/DataGridNoRowsOverlay";

interface EquipmentPowerParametersSectionProps {
    pumpMappings?: PumpMappings;
    tags: string[];
    onMappingsChange: (mappings: PumpMappings, category: keyof PumpMappings, cellId: string) => void;
    onLoading: (loading: boolean) => void;
    onSaveError: (error: unknown, cellId: string) => void;
    failedCells: string[];
    loading: boolean;
}

type PumpCategory = keyof PumpMappings;

interface PowerMappingRow {
    id: string;
    category: PumpCategory;
    index: number;
    equipment_name: string;
    power_tags: (string | null)[];
}

const categories: PumpCategory[] = ["chp", "zp", "cwp", "ct"];

const EquipmentPowerParametersSection = ({
    pumpMappings,
    tags,
    onMappingsChange,
    onLoading,
    onSaveError,
    failedCells,
    loading,
}: EquipmentPowerParametersSectionProps) => {
    const { t } = useTranslation();
    const [openTagCell, setOpenTagCell] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);
    const isSaving = loading || saving;
    const rows = categories.flatMap<PowerMappingRow>((category) => {
        if (category === "ct") {
            return (pumpMappings?.ct ?? []).map((mapping, index) => ({
                id: `${category}:${index}`,
                category,
                index,
                equipment_name: mapping.equipment_name,
                power_tags: mapping.power_tags ?? [],
            }));
        }

        return (pumpMappings?.[category] ?? []).map((mapping, index) => ({
            id: `${category}:${index}`,
            category,
            index,
            equipment_name: mapping.equipment_name,
            power_tags: [mapping.power_tag ?? null],
        }));
    });

    const powerLabel = t("dataCleaning.equipment_power_parameters.columns.power_tag");
    const unselected = t("dataCleaning.equipment_power_parameters.columns.unselected");
    const tagOptions = Array.from(new Set(tags.filter((tag) => tag !== "")));

    const handleTagChange = async (row: PowerMappingRow, tagIndex: number, value: string) => {
        const cellId = `${row.id}:${tagIndex}`;
        if (
            !pumpMappings ||
            isSaving ||
            savingRef.current ||
            (!failedCells.includes(cellId) && (row.power_tags[tagIndex] ?? "") === value)
        ) return;

        const { category, index } = row;
        savingRef.current = true;
        setSaving(true);
        onLoading(true);
        try {
            if (category === "ct") {
                const ctMappings = pumpMappings.ct.map((mapping, mappingIndex) => mappingIndex === index
                    ? {
                        ...mapping,
                        power_tags: (mapping.power_tags ?? []).map((tag, currentIndex) =>
                            currentIndex === tagIndex ? value || null : tag),
                    }
                    : mapping);
                const savedData = await tagMappingService.update({ ct_mappings: ctMappings });
                const savedMapping = savedData.ct_mappings?.[index];
                const expectedTags = ctMappings[index].power_tags ?? [];
                if (
                    savedMapping?.equipment_name !== row.equipment_name ||
                    savedMapping.power_tags?.length !== expectedTags.length ||
                    !savedMapping.power_tags.every((tag, currentIndex) =>
                        (tag ?? "") === (expectedTags[currentIndex] ?? ""))
                ) {
                    throw new Error(t("dataCleaning.error"));
                }
                onMappingsChange({ ...pumpMappings, ct: savedData.ct_mappings }, category, cellId);
            } else {
                await tagMappingService.patchCell({
                    category,
                    target_id: row.equipment_name,
                    field: "power_tag",
                    value,
                });
                onMappingsChange({
                    ...pumpMappings,
                    [category]: pumpMappings[category].map((mapping, mappingIndex) => mappingIndex === index
                        ? { ...mapping, power_tag: value }
                        : mapping),
                }, category, cellId);
            }
        } finally {
            savingRef.current = false;
            setSaving(false);
            onLoading(false);
        }
    };

    const columns: GridColDef<PowerMappingRow>[] = [
        {
            field: "equipment_name",
            headerName: t("equipment-list.fields2.equipment_name"),
            minWidth: 180,
            flex: 1,
            sortable: false,
            disableColumnMenu: true,
        },
        {
            field: "power_tags",
            headerName: powerLabel,
            minWidth: 220,
            flex: 1,
            sortable: false,
            disableColumnMenu: true,
            renderCell: ({ row }) => (
                <Box sx={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 0.5, height: "100%", width: "100%" }}>
                    {row.power_tags.map((tag, tagIndex) => {
                        const field = row.category === "ct" ? `power_tag_${tagIndex + 1}` : "power_tag";
                        const cellValue = tag ?? "";
                        const cellId = `${row.id}:${tagIndex}`;
                        const failed = failedCells.includes(cellId);
                        return (
                            <Box key={tagIndex} sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                                {row.category === "ct" && <Typography sx={{ fontSize: 12, flexShrink: 0 }}>{tagIndex + 1}</Typography>}
                                {openTagCell === `${row.id}:${field}` ? (
                                    <Select
                                        autoFocus
                                        fullWidth
                                        size="small"
                                        displayEmpty
                                        open
                                        disabled={isSaving}
                                        onClose={() => setOpenTagCell(null)}
                                        value={cellValue}
                                        inputProps={{ "aria-label": `${row.equipment_name} ${field}` }}
                                        onChange={(event) => {
                                            void handleTagChange(row, tagIndex, event.target.value)
                                                .catch((error: unknown) => onSaveError(error, cellId));
                                            setOpenTagCell(null);
                                        }}
                                        renderValue={(value) => value || unselected}
                                        sx={{ minWidth: 0, cursor: "pointer", "& .MuiSelect-select": { py: 0.5 } }}
                                    >
                                        <MenuItem value="">{unselected}</MenuItem>
                                        {cellValue && !tagOptions.includes(cellValue) && <MenuItem value={cellValue}>{cellValue}</MenuItem>}
                                        {tagOptions.map((tag) => <MenuItem key={tag} value={tag}>{tag}</MenuItem>)}
                                    </Select>
                                ) : (
                                    <Box
                                        component="button"
                                        type="button"
                                        aria-label={`${row.equipment_name} ${field}`}
                                        aria-haspopup="listbox"
                                        aria-invalid={failed}
                                        disabled={isSaving}
                                        onClick={() => setOpenTagCell(`${row.id}:${field}`)}
                                        sx={{
                                            display: "flex", alignItems: "center", width: "100%", minWidth: 0,
                                            height: 34, p: 0, border: 0, bgcolor: "transparent",
                                            color: "inherit", font: "inherit", textAlign: "left", cursor: isSaving ? "default" : "pointer",
                                        }}
                                    >
                                        <Typography
                                            component="span"
                                            variant="body2"
                                            noWrap
                                            title={cellValue || unselected}
                                            sx={{
                                                fontSize: cellValue ? "inherit" : "0.8rem",
                                                color: failed ? "error.main" : cellValue ? "inherit" : "grey.200",
                                                fontStyle: cellValue ? "normal" : "italic",
                                            }}
                                        >
                                            {cellValue || unselected}
                                        </Typography>
                                    </Box>
                                )}
                            </Box>
                        );
                    })}
                </Box>
            ),
        },
    ];

    return (
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, gap: 2, minWidth: 0 }}>
            {categories.map((category) => {
                const categoryRows = rows.filter((row) => row.category === category);
                return (
                    <Box key={category} sx={{ minWidth: 0 }}>
                        <Typography sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 14, fontWeight: 700, mb: 1 }}>
                            <img src="/energy-ai-favicon.svg" alt="icon" style={{ width: 18, height: 18, color: "grey.200", flexShrink: 0 }} />
                            {/* <ElectricBoltOutlinedIcon sx={{ fontSize: 18, color: "grey.200", flexShrink: 0 }} /> */}
                            {t(`equipment-list.categories.${category.toUpperCase()}`)}
                        </Typography>
                        <Box sx={{ minWidth: 0, p: 0, mx: 1, my: 2, border: "1px solid", borderColor: "divider", borderRadius: 1 }}>
                            <DataGrid<PowerMappingRow>
                                rows={categoryRows}
                                columns={columns}
                                slots={{ noRowsOverlay: DataGridNoRowsOverlay }}
                                hideFooter
                                disableRowSelectionOnClick
                                showCellVerticalBorder
                                showColumnVerticalBorder
                                columnHeaderHeight={40}
                                getRowHeight={({ id }) => Math.max(
                                    40,
                                    (categoryRows.find((row) => row.id === id)?.power_tags.length ?? 0) * 40,
                                )}
                                sx={{
                                    height: "100%",
                                    minHeight: 0
                                }}
                            />
                        </Box>
                    </Box>
                );
            })}
        </Box>
    );
};

export default EquipmentPowerParametersSection;