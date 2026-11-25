import CloseIcon from "@mui/icons-material/Close";
import { recalculateEquipmentSpecs } from "../helpers/calculations";
import {
    Box,
    Button,
    Checkbox,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    FormControl,
    FormControlLabel,
    FormGroup,
    FormLabel,
    IconButton,
    MenuItem,
    Switch,
    TextField,
    Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type EvalSetting from "@/api/types/evalSetting";
import equipmentService from "@/api/services/equipment";
import type { EquipmentCategory, EquipmentField } from "@/api/types/equipment";
import TitleText from "@/components/TitleText";
import IplvNplvDataField from "./IplvNplvDataField";
import {
    getInitialSpecs,
    isDesignApproachTemp,
    // isFieldReadonly,
    isRequiredFieldEmpty,
    normalizeFieldValue,
} from "./FieldException";
import { convertUnitValue, getTargetUnit } from "./UnitTransfer";
import toasterWording from "@/settings/toasterWording";
import { showToast } from "@/components/ToasterCustom";
import { validateEquipmentField } from "../helpers/validations";
import { formatOneDecimal, formatThreeDecimals, getEquipmentDecimalPlaces, normalizeEquipmentDecimalInput } from "../helpers/formatDecimal";

interface EquipmentAddDialogProps {
    exceptionFields?: Record<string, unknown>;
    open: boolean;
    category?: EquipmentCategory;
    units?: EvalSetting;
    onClose: () => void;
    onSuccess?: () => void | Promise<void>;
}

interface SelectOption {
    label?: string;
    value?: unknown;
}

const getOptionValue = (option: unknown) => {
    if (typeof option === "object" && option !== null && "value" in option) {
        return (option as SelectOption).value;
    }
    return option;
};

const getOptionLabel = (option: unknown) => {
    if (typeof option === "object" && option !== null) {
        const selectOption = option as SelectOption;
        return String(selectOption.label ?? selectOption.value ?? "");
    }
    return String(option);
};

const EquipmentAddDialog = ({
    open,
    category,
    units,
    onClose,
    onSuccess,
    exceptionFields,
}: EquipmentAddDialogProps) => {

    // console.log("Open:", open);
    // console.log("Category:", category);
    // console.log("Exception Fields:", exceptionFields);
    // console.log("Units:", units);


    const { t } = useTranslation();
    const [equipmentName, setEquipmentName] = useState("");
    const [remarks, setRemarks] = useState("");
    const [specs, setSpecs] = useState<Record<string, unknown>>({});
    const [submitting, setSubmitting] = useState(false);
    // const [errorMessage, setErrorMessage] = useState("");

    const isReadOnly = (field: EquipmentField) =>
        submitting || (field.key !== "chw_flow_lpm" && field.readonly) || isDesignApproachTemp(field);

    useEffect(() => {
        if (open) {
            setEquipmentName("");
            setRemarks("");

            const initialSpecs = recalculateEquipmentSpecs({
                ...getInitialSpecs(category, null, exceptionFields),
                iplv_nplv_mode: [],
            }, category?.equipment_type);

            setSpecs(initialSpecs);
            // setErrorMessage("");
        }
    }, [open, category, exceptionFields]);

    const handleClose = () => {
        if (!submitting) onClose();
    };

    const handleSpecChange = (key: string, value: unknown) => {
        setSpecs((previous) => recalculateEquipmentSpecs(
            { ...previous, [key]: value },
            category?.equipment_type,
            key,
        ));
    };

    const handleSubmit = async () => {
        const hasMissingRequiredField = category?.fields.some((field) =>
            isRequiredFieldEmpty(field, specs[field.key], specs.iplv_nplv_mode),
        );
        if (
            !open ||
            !category ||
            !equipmentName.trim() ||
            hasMissingRequiredField ||
            submitting
        ) return;

        try {
            setSubmitting(true);
            // setErrorMessage("");
            await equipmentService.create({
                equipment_type: category.equipment_type,
                equipment_name: equipmentName.trim(),
                remarks: remarks.trim(),
                specs: category.fields.reduce<Record<string, unknown>>((values, field) => {
                    const normalizedValue = normalizeFieldValue(field, specs[field.key], specs.iplv_nplv_mode);

                    const fieldUnits = getFieldUnits(field);
                    const selectedUnit = String(
                        specs[`${field.key}_unit`] ?? fieldUnits?.[0] ?? "",
                    );
                    values[field.key] = convertUnitValue({
                        originalUnit: selectedUnit,
                        unitCategory: field.unit,
                        value: typeof normalizedValue === "number" ? normalizedValue : null,
                    }) ?? normalizedValue;
                    return values;
                }, {}),
            });
            await onSuccess?.();
            showToast(t(toasterWording.success.equipment_create), "success");
            onClose();
            // console.log(`Category: ${JSON.stringify(category)} Equipment Name: ${equipmentName} Remarks: ${remarks} Specs: ${JSON.stringify(specs)}`);
        } catch (error: any) {

            showToast(t(toasterWording.error.equipment_create), "error");
        } finally {
            setSubmitting(false);
        }
    };

    const getFieldUnits = (field: EquipmentField) => {
        if (!units?.available_units || !field.unit) return null;

        const unitKey = Object.keys(units.available_units).find(key => key === field.unit || key === `${field.unit}s`);
        // console.log("unitKey", unitKey);
        return units.available_units[
            unitKey as keyof EvalSetting["available_units"]
        ] ?? null;
    };

    // Render fileds
    const renderField = (field: EquipmentField) => {
        const fieldUnits = getFieldUnits(field);
        const fieldType = field.field_type.toLowerCase();
        const isNumericField = ["number", "integer", "float"].includes(fieldType);
        const formatNumericValue = getEquipmentDecimalPlaces(field.key) === 3 ? formatThreeDecimals : formatOneDecimal;
        const label = t(`equipment-list.fields${category?.equipment_type}.${field.key}`);
        const unitSpecKey = `${field.key}_unit`;
        const selectedUnit = String(specs[unitSpecKey] ?? fieldUnits?.[0] ?? "");
        const targetUnit = getTargetUnit(field.unit);
        const numericValue = Number(specs[field.key]);
        const convertedValue = convertUnitValue({
            originalUnit: selectedUnit,
            unitCategory: field.unit,
            value: Number.isFinite(numericValue) ? numericValue : null,
        });
        const fieldValidation = validateEquipmentField(field.key, specs[field.key]);



        if (field.key === "iplv_nplv_mode" && field.options?.length) {
            const modeValue = specs[field.key];
            const selectedModes: string[] = Array.isArray(modeValue)
                ? modeValue.map(String)
                : modeValue
                    ? [String(modeValue)]
                    : [];

            return (
                <FormControl key={field.key} component="fieldset" disabled={isReadOnly(field)}>
                    <FormLabel component="legend">{label}</FormLabel>
                    <FormGroup row>
                        {field.options.map((option) => {
                            const value = String(getOptionValue(option));
                            return (
                                <FormControlLabel
                                    key={value}
                                    label={getOptionLabel(option)}
                                    control={
                                        <Checkbox
                                            checked={selectedModes.includes(value)}
                                            onChange={(event) => {
                                                const nextModes = event.target.checked
                                                    ? [...selectedModes, value]
                                                    : selectedModes.filter((mode) => mode !== value);
                                                handleSpecChange(field.key, nextModes);
                                            }}
                                        />
                                    }
                                />
                            );
                        })}
                    </FormGroup>
                </FormControl>
            );
        }


        if (fieldType === "boolean" || fieldType === "bool") {
            return (
                <FormControlLabel
                    key={field.key}
                    control={
                        <Switch
                            // key={field.key}
                            checked={Boolean(specs[field.key])}
                            onChange={(event) => handleSpecChange(field.key, event.target.checked)}
                            disabled={isReadOnly(field)}
                        />
                    }
                    label={label}
                />
            );
        }

        if (field.options?.length) {
            if (field.key.toLowerCase() === "compressor_type") {
                return (
                    <TextField
                        key={field.key}
                        autoComplete="off"
                        select
                        fullWidth
                        required
                        label={t(`equipment-list.fields1.${field.key}`)}
                        value={specs[field.key] ?? ""}
                        onChange={(event) => handleSpecChange(field.key, event.target.value)}
                        disabled={isReadOnly(field)}
                    >
                        {field.options.map((option) => {
                            const value = getOptionValue(option);
                            return (
                                <MenuItem key={String(value)} value={`${String(value)}`}>
                                    {t(`equipment-list.fields1.compressor_type_options.${String(value)}`)}
                                </MenuItem>
                            );
                        })}
                    </TextField>
                );
            } else {
                <TextField
                    key={field.key}
                    autoComplete="off"
                    select
                    fullWidth
                    required
                    label={label}
                    value={specs[field.key] ?? ""}
                    onChange={(event) => handleSpecChange(field.key, event.target.value)}
                    disabled={isReadOnly(field)}
                >
                    {field.options.map((option) => {
                        const value = getOptionValue(option);
                        return (
                            <MenuItem key={String(value)} value={String(value)}>
                                {getOptionLabel(option)}
                            </MenuItem>
                        );
                    })}
                </TextField>
            }
        }

        if (field.key === "iplv_nplv_data") {
            return (
                <IplvNplvDataField
                    key={field.key}
                    value={specs[field.key]}
                    mode={specs.iplv_nplv_mode}
                    disabled={isReadOnly(field)}
                    onChange={(value) => handleSpecChange(field.key, value)}
                />
            );
        }


        // if (field.field_type.toLowerCase() === "chw_flow_lpm") {
        //     return console.log("rated_power_kw", specs["rated_power_kw"]);
        // }
        // if (field.field_type.toLowerCase() === "cw_flow_lpm") {

        // }

        return (
            <Box
                key={field.key}
                sx={{
                    display: "grid",
                    gap: 2,
                    gridTemplateColumns: "3fr 1fr 1fr",
                }}>
                <TextField
                    key={field.key}
                    autoComplete="off"
                    fullWidth
                    required
                    label={`${label}`}
                    type="text"
                    value={isNumericField && isReadOnly(field) ? formatNumericValue(specs[field.key]) : specs[field.key] ?? ""}
                    onChange={(event) => {
                        const value = isNumericField
                            ? normalizeEquipmentDecimalInput(event.target.value, field.key)
                            : event.target.value;
                        if (value === null) return;
                        handleSpecChange(field.key, value);
                    }}
                    disabled={isReadOnly(field)}
                    helperText={fieldValidation ? (<>{t(fieldValidation.messageKey)}</>) : undefined}
                    slotProps={{
                        htmlInput: { inputMode: isNumericField ? "decimal" : "text" },
                        formHelperText: {
                            error: Boolean(fieldValidation),
                        },
                    }}
                    sx={{
                        gridColumn: fieldUnits ? "span 1" : "1 / -1",
                    }}
                />
                {
                    fieldUnits &&
                    <TextField
                        key={`${field.key}-extra`}
                        autoComplete="off"
                        fullWidth
                        required
                        select
                        label={t("equipment-list.unit")}
                        value={selectedUnit}
                        onChange={(event) => handleSpecChange(unitSpecKey, event.target.value)}
                        disabled={isReadOnly(field)}
                    >
                        {fieldUnits.map((option) => (
                            <MenuItem key={String(option)} value={String(option)}>
                                {String(option)}
                            </MenuItem>
                        ))}
                    </TextField>
                }

                {/* 計算轉換後顯示 */}
                {
                    fieldUnits && (
                        <Box>
                            <Typography variant="body2" color="textSecondary">
                                {t("equipment-list.saved-value")}
                            </Typography>
                            <Typography variant="body2" color="textSecondary">
                                {targetUnit && Number.isFinite(numericValue)
                                    ? `${Number(convertedValue ?? numericValue).toFixed(1)} ${targetUnit}`
                                    : ""}
                            </Typography>
                            {/* <TextField
                                key={`${field.key}-converted`}
                                fullWidth
                                required
                                label={`${label}`}
                                type="number"
                                value={convertedValue ?? specs[field.key] ?? ""}
                                disabled={true}
                            /> */}
                        </Box>)
                }
            </Box>
        );
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <TitleText title={t("equipment-list.add-dialog.title")} />
                <IconButton onClick={handleClose} disabled={submitting} size="small">
                    <CloseIcon fontSize="small" />
                </IconButton>
            </DialogTitle>

            <DialogContent sx={{ pt: 2 }}>
                <Box sx={{ display: "grid", gap: 2, mt: 1 }}>
                    <TextField
                        autoComplete="off"
                        fullWidth
                        required
                        label={t("equipment-list.add-dialog.name")}
                        value={equipmentName}
                        onChange={(event) => setEquipmentName(event.target.value)}
                        disabled={submitting}
                        slotProps={{ htmlInput: { maxLength: 100 } }}
                    />
                    {category?.fields.map(renderField)}
                    <TextField
                        autoComplete="off"
                        fullWidth
                        multiline
                        minRows={3}
                        label={t("equipment-list.add-dialog.remarks")}
                        value={remarks}
                        onChange={(event) => setRemarks(event.target.value)}
                        disabled={submitting}
                        slotProps={{ htmlInput: { maxLength: 500 } }}
                    />
                    {/* 111{errorMessage && <Typography color="error">{errorMessage}</Typography>} */}
                </Box>
            </DialogContent>

            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={handleClose} disabled={submitting}>
                    {t("equipment-list.add-dialog.cancel")}
                </Button>
                <Button
                    variant="contained"
                    onClick={handleSubmit}
                    disabled={
                        !open ||
                        submitting ||
                        !category ||
                        !equipmentName.trim() ||
                        category.fields.some((field) => field.key !== "iplv_nplv_mode" &&
                            isRequiredFieldEmpty(field, specs[field.key], specs.iplv_nplv_mode),
                        )
                    }
                    startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : undefined}
                >
                    {t("equipment-list.add-dialog.submit")}
                </Button>
            </DialogActions>
        </Dialog>
    );
};

export default EquipmentAddDialog;