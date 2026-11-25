import { Box, MenuItem, Select, TextField, Typography } from "@mui/material";
import { DataGrid, type GridColDef, useGridApiRef } from "@mui/x-data-grid";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import DataGridNoRowsOverlay from "@/components/DataGridNoRowsOverlay";
import { showToast } from "@/components/ToasterCustom";
import type { ChillerMapping } from "@/api/types/tagMapping";
import type { PercentageDrafts, PercentageField } from "../draft";

interface ChillerMappingSectionProps {
    chillerMappings: ChillerMapping[];
    tags: string[];
    onMappingChange: (equipmentName: string, changes: Partial<ChillerMapping>) => void;
    percentageDrafts: PercentageDrafts;
    onPercentageChange: (equipmentName: string, field: PercentageField, value: string) => void;
    disabled: boolean;
}

type ChillerMappingRow = ChillerMapping & { id: number };

const ChillerMappingSection = ({ chillerMappings, tags, onMappingChange,
    percentageDrafts, onPercentageChange, disabled }: ChillerMappingSectionProps) => {

    // console.log("chillerMappings", chillerMappings)
    // console.log("tags", tags);

    const tagFields = chillerMappings[0] ? Object.keys(chillerMappings[0]).filter(key => key.endsWith("_tag")) as (keyof ChillerMapping)[] : [];
    const percentageFields: PercentageField[] = ["min_chw_flow_pct", "min_cw_flow_pct"];

    const { t } = useTranslation();
    const apiRef = useGridApiRef();
    const [openTagCell, setOpenTagCell] = useState<string | null>(null);
    const rows = useMemo<ChillerMappingRow[]>(
        () => chillerMappings.map((mapping, id) => ({ ...mapping, id })),
        [chillerMappings],
    );


    const handleTagChange = async (name: string, id: number, field: typeof tagFields[number], value: string) => {
        const gridApi = apiRef.current;
        if (gridApi?.getCellMode(id, field) === "edit") {
            await gridApi.setEditCellValue({ id, field, value });
            gridApi.stopCellEditMode({ id, field });
        }
        onMappingChange(name, { [field]: value });
    };

    const columns = useMemo<GridColDef<ChillerMappingRow>[]>(() => [
        {
            field: "equipment_name",
            headerName: t("dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.equipment_name"),
            minWidth: 180,
            flex: 1,
            sortable: false,
            disableColumnMenu: true,
        },
        ...tagFields.map((field): GridColDef<ChillerMappingRow> => ({
            field,
            headerName: t(`dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.${field}`),
            type: "singleSelect",
            valueOptions: [
                {
                    value: "",
                    label: t("dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.unselected"),
                },
                ...tags.filter((tag) => tag !== ""),
            ],
            minWidth: 180,
            flex: 1,
            editable: true,
            sortable: false,
            disableColumnMenu: true,
            renderEditCell: (params) => (
                <Select
                    autoFocus
                    fullWidth
                    size="small"
                    disabled={disabled}
                    open={openTagCell === `${params.id}:${field}`}
                    onOpen={() => setOpenTagCell(`${params.id}:${field}`)}
                    onClose={() => setOpenTagCell(null)}
                    value={params.value ?? ""}
                    onChange={(event) => {
                        setOpenTagCell(null);
                        void handleTagChange(params.row.equipment_name, params.id as number, field, event.target.value)
                            .catch((error: unknown) => showToast(error instanceof Error ? error.message : t("dataCleaning.error"), "error"));
                    }}
                    sx={{
                        cursor: "pointer",
                    }}

                >
                    <MenuItem value="">
                        {t("dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.unselected")}
                    </MenuItem>
                    {tags.filter((tag) => tag !== "").map((tag) => (
                        <MenuItem key={tag} value={tag}>{tag}</MenuItem>
                    ))}
                </Select>
            ),
            renderCell: (params) => params.value == null || params.value === ""
                ? (
                    <Typography
                        variant="body2"
                        color="grey.200"
                        sx={{ height: "100%", color: "grey.200", fontStyle: "italic", display: "flex", alignItems: "center", fontSize: "0.8rem", cursor: "pointer" }}
                    >
                        {t("dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.unselected")}
                    </Typography>
                )
                : params.value,
        })),
        ...percentageFields.map((field): GridColDef<ChillerMappingRow> => ({
            field,
            headerName: t(`dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.${field}`),
            type: "number",
            width: 170,
            sortable: false,
            disableColumnMenu: true,
            renderCell: ({ row }) => (
                <TextField
                    type="number"
                    size="small"
                    fullWidth
                    disabled={disabled}
                    value={percentageDrafts[row.equipment_name]?.[field] ?? row[field]}
                    onChange={(event) => onPercentageChange(row.equipment_name, field, event.target.value)}
                    slotProps={{ htmlInput: { "aria-label": `${row.equipment_name} ${t(`dataCleaning.chiller_sensor_mapping_and_boundary_conditions.columns.${field}`)}` } }}
                />
            ),
        })),
    ], [t, tags, openTagCell, chillerMappings, onMappingChange, percentageDrafts, onPercentageChange, disabled]);

    return (
        <Box sx={{ width: "100%", minWidth: 0, minHeight: 0 }}>
            <DataGrid
                apiRef={apiRef}
                rows={rows}
                columns={columns}
                getRowId={(row) => row.id}
                isCellEditable={(params) => !disabled && params.field !== "equipment_name"}
                onCellClick={(params) => {
                    const gridApi = apiRef.current;
                    if (params.isEditable && gridApi?.getCellMode(params.id, params.field) === "view") {
                        const tagField = tagFields.find((field) => field === params.field);
                        setOpenTagCell(tagField ? `${params.id}:${tagField}` : null);
                        gridApi.startCellEditMode({ id: params.id, field: params.field });
                    }
                }}
                slots={{ noRowsOverlay: DataGridNoRowsOverlay }}
                hideFooter
                disableRowSelectionOnClick
                showCellVerticalBorder
                showColumnVerticalBorder
                columnHeaderHeight={40}
                rowHeight={40}
                sx={{ width: "100%", height: "100%", minWidth: 0, minHeight: 0, "& .MuiDataGrid-cell--editable": { cursor: "pointer" } }}
            />
        </Box>
    );
};

export default ChillerMappingSection;