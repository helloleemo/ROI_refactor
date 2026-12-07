import OneSectionStyled from "@/components/gridLayout/SectionLayout";
import ChillerMappingSection from "./components/ChillerMappingSection";
import { Box, Button, CircularProgress, Collapse, Divider, Paper, Typography } from "@mui/material";
import { useEffect, useRef, useState } from "react";
import TitleText from "@/components/TitleText";
import { useTranslation } from "react-i18next";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import { tagMappingService } from "@/api/services/tagMapping";
import type { TagMapping } from "@/api/types/tagMapping";
import GlobalMappingSection from "./components/GlobalMappingSection";
import { showToast } from "@/components/ToasterCustom";
import EquipmentPowerParametersSection from "./components/EquipmentPowerParametersSection";
import LoadMappingSection from "./components/LoadMappingSection";
import useOpenDialog from "@/hooks/useOpenDialog";
import PhysicalUnitAndSystemBoundarySettingDialog from "./components/PhysicalUnitAndSystemBoundarySettingDialog";
import { buildCleaningRequest, getPumpMappings } from "./draft";
import type { CleaningSection, PercentageDrafts } from "./draft";

export const DataCleaningPage = () => {
    const { t } = useTranslation();
    const { open, openDialog, closeDialog } = useOpenDialog({ physicalUnitAndBoundary: false });
    const [isSectionOpen, setIsSectionOpen] = useState<Record<string, boolean>>({
        environmentAndLoadParameters: false,
        chillerSensorMappingAndBoundaryConditions: false,
        equipmentPowerParameters: false,
        loadSideSensorMapping: false,

    });
    const [tagMappingData, setTagMappingData] = useState<TagMapping | null>(null);
    const [changedSections, setChangedSections] = useState<Set<CleaningSection>>(() => new Set());
    const [percentageDrafts, setPercentageDrafts] = useState<PercentageDrafts>({});
    const [isSaving, setIsSaving] = useState(false);
    const savingRef = useRef(false);

    const handleSectionToggle = (section: string) => {
        setIsSectionOpen((previous) => ({
            ...previous, [section]: !previous[section]
        }));
    };

    const markChanged = (section: CleaningSection) => {
        setChangedSections((previous) => new Set(previous).add(section));
    };

    const handleEnvironmentAndLoadParametersMappingChange = (key: keyof TagMapping["global_mapping"], tag: string) => {
        setTagMappingData((previous) => {
            if (!previous) return previous;
            return {
                ...previous,
                global_mapping: {
                    ...previous.global_mapping,
                    [key]: tag,
                }
            };
        });
        markChanged("global");
    }

    const handleSave = async () => {
        if (!tagMappingData || savingRef.current || changedSections.size === 0) return;

        try {
            const request = buildCleaningRequest(tagMappingData, changedSections, percentageDrafts);
            savingRef.current = true;
            setIsSaving(true);
            const savedData = await tagMappingService.update(request);
            if (request.ct_mappings && !request.ct_mappings.every((mapping, index) => {
                const saved = savedData.ct_mappings?.[index];
                const expectedTags = mapping.power_tags ?? [];
                return saved?.equipment_name === mapping.equipment_name &&
                    (saved.power_tags ?? []).length === expectedTags.length &&
                    expectedTags.every((tag, tagIndex) => (tag ?? "") === (saved.power_tags?.[tagIndex] ?? ""));
            })) throw new Error(t("dataCleaning.error"));
            setTagMappingData(savedData);
            setPercentageDrafts({});
            setChangedSections(new Set());
            showToast(t("dataCleaning.saved"), "success");
        } catch (error) {
            const message = error instanceof Error && error.message === "invalid-percentage"
                ? t("MappingDiagram.invalid-number")
                : error instanceof Error ? error.message : t("dataCleaning.error");
            showToast(message, "error");
        } finally {
            savingRef.current = false;
            setIsSaving(false);
        }
    };

    const handleApplyDataSettings = async (dataSettings: TagMapping["data_settings"]) => {
        if (!tagMappingData || savingRef.current) return false;

        try {
            savingRef.current = true;
            setIsSaving(true);
            const savedData = await tagMappingService.update({
                upload_id: tagMappingData.upload_id,
                data_settings: dataSettings,
            });
            // Only merge data_settings so unsaved edits in other sections are kept.
            setTagMappingData((previous) => previous
                ? { ...previous, data_settings: savedData.data_settings ?? dataSettings }
                : previous);
            setChangedSections((previous) => {
                const next = new Set(previous);
                next.delete("settings");
                return next;
            });
            showToast(t("dataCleaning.saved"), "success");
            return true;
        } catch (error) {
            showToast(error instanceof Error ? error.message : t("dataCleaning.error"), "error");
            return false;
        } finally {
            savingRef.current = false;
            setIsSaving(false);
        }
    };

    const getData = async () => {
        try {
            const data = await tagMappingService.get();
            setTagMappingData(data);
        }
        catch (error) {
            console.error(error);
            showToast(error instanceof Error ? error.message : t("dataCleaning.error"), "error");
        }
    }



    useEffect(() => {
        getData();
    }, []);

    return (
        <OneSectionStyled sx={{ height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
            <Box sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                mb: 2,
                flexShrink: 0,
            }}>
                <Box sx={{ minWidth: 0 }}>
                    <TitleText title={t("dataCleaning.title")} />
                    <Typography sx={{ fontSize: 12, color: "text.secondary" }} noWrap>
                        {/* {file?.file_name ?? t("projectCsv.description")}1111 */}
                        {t("dataCleaning.file_change_notice")}
                    </Typography>
                    {/* {changedSections.size > 0 && (
                        <Typography sx={{ fontSize: 12, color: "error.main" }}>
                            {t("dataCleaning.remember_to_save")}
                        </Typography>
                    )} */}
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexShrink: 0 }}>
                    <Button
                        size="small"
                        variant="outlined"
                        startIcon={isSaving ? <CircularProgress size={16} color="inherit" sx={{ cursor: "pointer" }} /> : <SaveOutlinedIcon sx={{ cursor: "pointer" }} />}
                        onClick={(event) => {
                            event.stopPropagation();
                            void handleSave();
                        }}
                        disabled={!tagMappingData || isSaving || changedSections.size === 0}
                        sx={{ whiteSpace: "nowrap", }}
                    >
                        {t("common.save")}
                    </Button>
                    <Button
                        sx={{
                            whiteSpace: "nowrap"
                        }}
                        variant="outlined"
                        onClick={() => openDialog("physicalUnitAndBoundary")}
                        disabled={!tagMappingData || isSaving}
                    >
                        + {t("dataCleaning.physical_unit_and_system_boundary")}
                    </Button>
                </Box>
            </Box>

            <PhysicalUnitAndSystemBoundarySettingDialog
                open={open.physicalUnitAndBoundary}
                onClose={() => closeDialog("physicalUnitAndBoundary")}
                dataSettings={tagMappingData?.data_settings}
                onApply={handleApplyDataSettings}
            />


            {/* 1 - 環境與負載參數對應 */}
            <Paper
                variant="outlined"
                sx={(theme) => ({
                    borderRadius: 1.5,
                    borderColor: theme.palette.divider,
                    backgroundColor: theme.palette.background.paper,
                    flex: isSectionOpen.environmentAndLoadParameters ? "1 1 0%" : "0 0 auto",
                    transition: "flex 225ms cubic-bezier(0.4, 0, 0.2, 1)",
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    width: "100%",
                    minWidth: 0,
                    overflow: "hidden",
                })}
            >
                <Box sx={{ display: "flex", alignItems: "center", minHeight: 48 }}>

                    <Box
                        // fullWidth
                        onClick={() => handleSectionToggle("environmentAndLoadParameters")}
                        color="inherit"
                        sx={{
                            px: 1,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            width: "100%",
                            cursor: "pointer",
                            py: 1, minHeight: 40, textTransform: "none", borderRadius: 0,
                            "&:hover": {
                                backgroundColor: "grey.50",
                                transition: "background-color 0.18s",
                            },
                        }}
                    >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                            <Typography sx={{
                                fontSize: 14,
                                fontWeight: 700,
                                color: "text.primary",
                                lineHeight: 1,
                                cursor: "pointer",
                            }}>
                                {t("dataCleaning.environment_and_load_parameters.title")}
                            </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                            <Typography sx={{ fontSize: 14, color: "error.main", lineHeight: 1, cursor: "pointer" }}>
                                {changedSections.has("global") && t("dataCleaning.remember_to_save")}
                            </Typography>
                            <Box sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 2,
                                zIndex: 1,
                            }}>

                                {isSectionOpen.environmentAndLoadParameters ? (
                                    <ExpandLessIcon sx={{ fontSize: 20, cursor: "pointer" }} />
                                ) : <ExpandMoreIcon sx={{ fontSize: 20, cursor: "pointer" }} />}
                            </Box>
                        </Box>

                    </Box>

                </Box>
                <Collapse
                    in={isSectionOpen.environmentAndLoadParameters}
                    timeout="auto"
                    unmountOnExit
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        "& .MuiCollapse-wrapper": { minHeight: 0 },
                        "& .MuiCollapse-wrapperInner": { minHeight: 0, display: "flex", flexDirection: "column" },
                    }}
                >
                    <Divider />
                    <Box sx={{ p: 1.5, flex: 1, minHeight: 0, width: "100%", minWidth: 0, overflow: "auto", overscrollBehavior: "contain" }}>
                        <GlobalMappingSection
                            globalMapping={tagMappingData?.global_mapping}
                            tags={tagMappingData?.available_tags}
                            onMappingChange={handleEnvironmentAndLoadParametersMappingChange}
                            disabled={isSaving}
                        />
                    </Box>
                </Collapse>
            </Paper>


            {/* 2 - 冰機 Sensor Mapping 與邊界條件 */}
            <Paper
                variant="outlined"
                sx={(theme) => ({
                    mt: 0.75,
                    borderRadius: 1.5,
                    borderColor: theme.palette.divider,
                    backgroundColor: theme.palette.background.paper,
                    flex: isSectionOpen.chillerSensorMappingAndBoundaryConditions ? "1 1 0%" : "0 0 auto",
                    transition: "flex 225ms cubic-bezier(0.4, 0, 0.2, 1)",
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    minWidth: 0,
                    overflow: "hidden",
                })}
            >
                <Button
                    fullWidth
                    onClick={() => { handleSectionToggle("chillerSensorMappingAndBoundaryConditions") }}
                    color="inherit"
                    sx={{ px: 1, py: 1, minHeight: 40, justifyContent: "space-between", textTransform: "none", borderRadius: 0 }}
                >

                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 700, color: "text.primary", lineHeight: 1, cursor: "pointer" }}>
                            {t("dataCleaning.chiller_sensor_mapping_and_boundary_conditions.title")}
                        </Typography>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Typography sx={{ fontSize: 14, color: "error.main", lineHeight: 1 }}>
                            {changedSections.has("chiller") && t("dataCleaning.remember_to_save")}
                        </Typography>
                        {isSectionOpen.chillerSensorMappingAndBoundaryConditions ? <ExpandLessIcon sx={{ fontSize: 20, cursor: "pointer" }} /> : <ExpandMoreIcon sx={{ fontSize: 20, cursor: "pointer" }} />}
                    </Box>
                </Button>
                <Collapse
                    in={isSectionOpen.chillerSensorMappingAndBoundaryConditions}
                    timeout="auto"
                    unmountOnExit
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        "& .MuiCollapse-wrapper": { minHeight: 0 },
                        "& .MuiCollapse-wrapperInner": { minHeight: 0, display: "flex", flexDirection: "column" },
                    }}
                >
                    <Divider />
                    <Box sx={{ p: 1.5, flex: 1, minHeight: 0, width: "100%", minWidth: 0, overflow: "auto", overscrollBehavior: "contain" }}>
                        <ChillerMappingSection
                            chillerMappings={tagMappingData?.chiller_mappings ?? []}
                            tags={tagMappingData?.available_tags ?? []}
                            onMappingChange={(equipmentName, changes) => {
                                setTagMappingData((previous) => previous
                                    ? {
                                        ...previous,
                                        chiller_mappings: previous.chiller_mappings.map((mapping) =>
                                            mapping.equipment_name === equipmentName ? { ...mapping, ...changes } : mapping),
                                    }
                                    : previous);
                                markChanged("chiller");
                            }}
                            percentageDrafts={percentageDrafts}
                            onPercentageChange={(equipmentName, field, value) => {
                                setPercentageDrafts((previous) => ({
                                    ...previous,
                                    [equipmentName]: { ...previous[equipmentName], [field]: value },
                                }));
                                markChanged("chiller");
                            }}
                            disabled={isSaving}
                        />
                    </Box>
                </Collapse>
            </Paper>


            {/* 3 -設備耗電參數 (kW)*/}
            <Paper
                variant="outlined"
                sx={(theme) => ({
                    mt: 0.75,
                    borderRadius: 1.5,
                    borderColor: theme.palette.divider,
                    backgroundColor: theme.palette.background.paper,
                    flex: isSectionOpen.equipmentPowerParameters ? "1 1 0%" : "0 0 auto",
                    transition: "flex 225ms cubic-bezier(0.4, 0, 0.2, 1)",
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    minWidth: 0,
                    overflow: "hidden",
                })}
            >
                <Button
                    fullWidth
                    onClick={() => { handleSectionToggle("equipmentPowerParameters") }}
                    color="inherit"
                    sx={{ px: 1, py: 1, minHeight: 40, justifyContent: "space-between", textTransform: "none", borderRadius: 0 }}
                >


                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 700, color: "text.primary", lineHeight: 1, cursor: "pointer" }}>
                            {t("dataCleaning.equipment_power_parameters.title")}
                        </Typography>
                    </Box>

                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Typography sx={{ fontSize: 14, color: "error.main", lineHeight: 1 }}>
                            {changedSections.has("power") && t("dataCleaning.remember_to_save")}
                        </Typography>
                        {isSectionOpen.equipmentPowerParameters ? <ExpandLessIcon sx={{ fontSize: 20, cursor: "pointer" }} /> : <ExpandMoreIcon sx={{ fontSize: 20, cursor: "pointer" }} />}
                    </Box>
                </Button>
                <Collapse
                    in={isSectionOpen.equipmentPowerParameters}
                    timeout="auto"
                    unmountOnExit
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        "& .MuiCollapse-wrapper": { minHeight: 0 },
                        "& .MuiCollapse-wrapperInner": { minHeight: 0, display: "flex", flexDirection: "column" },
                    }}
                >
                    <Divider />
                    <Box sx={{ p: 1.5, flex: 1, minHeight: 0, width: "100%", minWidth: 0, overflow: "auto", overscrollBehavior: "contain" }}>
                        <EquipmentPowerParametersSection
                            pumpMappings={tagMappingData ? getPumpMappings(tagMappingData) : undefined}
                            tags={tagMappingData?.available_tags ?? []}
                            onMappingsChange={(pumpMappings, category) => {
                                setTagMappingData((previous) => previous
                                    ? {
                                        ...previous,
                                        [`${category}_mappings`]: pumpMappings[category],
                                        pump_mappings: { ...getPumpMappings(previous), [category]: pumpMappings[category] },
                                    }
                                    : previous);
                                markChanged("power");
                            }}
                            disabled={isSaving}
                        />
                    </Box>
                </Collapse>
            </Paper>

            {/* 4 -負載端 Sensor Mapping*/}
            <Paper
                variant="outlined"
                sx={(theme) => ({
                    mt: 0.75,
                    borderRadius: 1.5,
                    borderColor: theme.palette.divider,
                    backgroundColor: theme.palette.background.paper,
                    flex: isSectionOpen.loadSideSensorMapping ? "1 1 0%" : "0 0 auto",
                    transition: "flex 225ms cubic-bezier(0.4, 0, 0.2, 1)",
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    minWidth: 0,
                    overflow: "hidden",
                })}
            >
                <Button
                    fullWidth
                    onClick={() => { handleSectionToggle("loadSideSensorMapping") }}
                    color="inherit"
                    sx={{ px: 1, py: 1, minHeight: 40, justifyContent: "space-between", textTransform: "none", borderRadius: 0 }}
                >


                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <Typography sx={{ fontSize: 14, fontWeight: 700, color: "text.primary", lineHeight: 1, cursor: "pointer" }}>
                            {t("dataCleaning.load_side_sensor_mapping.title")}
                        </Typography>
                    </Box>



                    <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Typography sx={{ fontSize: 14, color: "error.main", lineHeight: 1 }}>
                            {changedSections.has("load") && t("dataCleaning.remember_to_save")}
                        </Typography>
                        {isSectionOpen.loadSideSensorMapping ? <ExpandLessIcon sx={{ fontSize: 20, cursor: "pointer" }} /> : <ExpandMoreIcon sx={{ fontSize: 20, cursor: "pointer" }} />}
                    </Box>
                </Button>
                <Collapse
                    in={isSectionOpen.loadSideSensorMapping}
                    timeout="auto"
                    unmountOnExit
                    sx={{
                        flex: 1,
                        minHeight: 0,
                        display: "flex",
                        flexDirection: "column",
                        "& .MuiCollapse-wrapper": { minHeight: 0 },
                        "& .MuiCollapse-wrapperInner": { minHeight: 0, display: "flex", flexDirection: "column" },
                    }}
                >
                    <Divider />
                    <Box sx={{ p: 1.5, flex: 1, minHeight: 0, width: "100%", minWidth: 0, overflow: "auto", overscrollBehavior: "contain" }}>
                        <LoadMappingSection
                            loadMappings={tagMappingData?.load_mappings ?? []}
                            tags={tagMappingData?.available_tags ?? []}
                            onMappingChange={(loadName, changes) => {
                                setTagMappingData((previous) => previous
                                    ? {
                                        ...previous,
                                        load_mappings: previous.load_mappings.map((mapping) =>
                                            mapping.load_name === loadName ? { ...mapping, ...changes } : mapping),
                                    }
                                    : previous);
                                markChanged("load");
                            }}
                            disabled={isSaving}
                        />
                    </Box>
                </Collapse>
            </Paper>
        </OneSectionStyled>
    );
};