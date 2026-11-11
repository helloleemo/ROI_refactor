import CloseIcon from "@mui/icons-material/Close";
import {
    Box,
    Button,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Divider,
    IconButton,
    Typography,
} from "@mui/material";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import TitleText from "@/components/TitleText";
import type { EquipmentCategory, EquipmentField, EquipementResponse } from "@/api/types/equipment";
import IplvNplvDataField from "./IplvNplvDataField";
import BooleanChip from "@/components/BooleanChip";
import { formatOneDecimal, formatThreeDecimals, getEquipmentDecimalPlaces } from "../helpers/formatDecimal";
import { getModesWithData, roundIplvNplvData } from "../helpers/iplvNplv";

interface EquipmentViewDialogProps {
    open: boolean;
    equipment: EquipementResponse | null;
    category?: EquipmentCategory;
    onClose: () => void;
}

const getDisplayValue = (value: unknown, field: EquipmentField): ReactNode => {
    if (field.key === "iplv_nplv_data") value = roundIplvNplvData(value);
    if (value === null || value === undefined || value === "") return "-";
    if (typeof value === "boolean") return <BooleanChip value={value} />;
    if (Array.isArray(value)) {
        return value
            .map((point) => {
                if (!point || typeof point !== "object") return String(point);
                const row = point as {
                    load_ratio?: string;
                    cw_temp_in?: number | string;
                    kw_per_rt?: number | string;
                };
                return `${row.load_ratio ?? "-"} | ${row.cw_temp_in ?? "-"} °C | ${row.kw_per_rt ?? "-"} kW/RT`;
            })
            .join("\n");
    }
    if (!field.options?.length && ["number", "integer", "float"].includes(field.field_type.toLowerCase())) {
        return getEquipmentDecimalPlaces(field.key) === 3
            ? formatThreeDecimals(value)
            : formatOneDecimal(value);
    }
    return String(value);
};

const Row = ({ label, value }: { label: string; value?: ReactNode }) => (
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", py: 0.75, gap: 2 }}>
        <Typography variant="body2" color="text.primary" sx={{ minWidth: 110 }}>
            {label}
        </Typography>
        <Typography
            variant="body2"
            sx={{ textAlign: "right", wordBreak: "break-all", whiteSpace: "pre-wrap" }}
        >
            {value ?? "-"}
        </Typography>
    </Box>
);

const EquipmentViewDialog = ({
    open,
    equipment,
    category,
    onClose,
}: EquipmentViewDialogProps) => {
    const { t } = useTranslation();
    const selectedModes = getModesWithData(
        equipment?.specs.iplv_nplv_data,
        equipment?.specs.iplv_nplv_mode ?? ["IPLV", "NPLV"],
    );

    return (
        <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <TitleText title={t("equipment-list.detail")} />
                <IconButton onClick={onClose} size="small">
                    <CloseIcon fontSize="small" />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 1 }}>
                <Row label="ID" value={equipment?.id} />
                <Divider />
                <Row
                    label={t(`equipment-list.fields${category?.equipment_type}.equipment_name`, {
                        defaultValue: "設備名稱",
                    })}
                    value={equipment?.equipment_name}
                />
                <Divider />
                <Row label={t("equipment-list.equipment_type")} value={equipment?.equipment_type_name} />
                <Divider />
                {category?.fields.map((field) => (
                    <Box key={field.key}>
                        {field.key === "iplv_nplv_data" && selectedModes.length > 0 ? (
                            <Box sx={{ py: 1 }}>
                                <Typography variant="body2" color="text.primary" sx={{ mb: 1 }}>
                                    {t(`equipment-list.fields${category.equipment_type}.${field.key}`, {
                                        defaultValue: field.label,
                                    })}
                                </Typography>
                                <IplvNplvDataField
                                    value={roundIplvNplvData(equipment?.specs[field.key])}
                                    mode={selectedModes}
                                    disabled
                                    onChange={() => undefined}
                                />
                            </Box>
                        ) : (
                            <Row
                                label={t(`equipment-list.fields${category.equipment_type}.${field.key}`, {
                                    defaultValue: field.label,
                                })}
                                value={field.key === "iplv_nplv_mode"
                                    ? selectedModes.join(", ") || "-"
                                    : field.key === "iplv_nplv_data"
                                        ? "-"
                                        : getDisplayValue(equipment?.specs[field.key], field)}
                            />
                        )}

                        {/* {<Box key={field.key}>
                            {
                                field.key === "is_vfd" && (
                                    <Row
                                        label={t(`equipment-list.fields${category.equipment_type}.${field.key}`, {
                                            defaultValue: field.label,
                                        })}
                                        value={equipment?.specs[field.key] ? t("common.yes") : t("common.no")}
                                    />
                                )
                            }

                        </Box>} */}
                        <Divider />
                    </Box>
                ))}
                <Row label={t("equipment-list.add-dialog.remarks")} value={equipment?.remarks} />
                <Divider />
                <Row label={t("equipment-list.status")} value={equipment?.status} />
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose}>{t("common.close")}</Button>
            </DialogActions>
        </Dialog>
    );
};

export default EquipmentViewDialog;
