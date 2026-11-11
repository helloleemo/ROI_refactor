
import { Box, Button, Chip, Divider, Paper, Typography } from "@mui/material";
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded';
import ExpandLessRoundedIcon from "@mui/icons-material/ExpandLessRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ExportDiagnosticsResponse } from "@/api/types/simulationDiagnostics";

const COLLAPSED_SYMPTOMS_HEIGHT = 120;

interface DiagnosticCardProps {
    diagnostic: ExportDiagnosticsResponse["diagnostics"][number];
    openDialog: (dialog: string) => void;
    onViewResult?: () => void;
}

export const DiagnosticCard = ({ diagnostic, openDialog, onViewResult }: DiagnosticCardProps) => {
    const { t } = useTranslation();
    const symptomsRef = useRef<HTMLUListElement>(null);
    const [symptomsExpanded, setSymptomsExpanded] = useState(false);
    const [symptomsHeight, setSymptomsHeight] = useState(0);
    const symptomsOverflow = symptomsHeight > COLLAPSED_SYMPTOMS_HEIGHT;
    const color = diagnostic.theme_color === "green" ? "success"
        : diagnostic.theme_color === "red" ? "error"
            : ["yellow", "orange"].includes(diagnostic.theme_color) ? "warning"
                : "info";
    const StatusIcon = diagnostic.status_code === "EXECUTABLE" ? TaskAltRoundedIcon
        : diagnostic.status_code === "LOCKED" ? LockOutlinedIcon
            : diagnostic.status_code === "ABNORMAL" ? WarningAmberOutlinedIcon
                : InfoOutlinedIcon;
    const headingId = `diagnostic-${diagnostic.module_code}`;
    const symptomsHeadingId = `${headingId}-symptoms`;
    const symptomsContentId = `${symptomsHeadingId}-content`;
    const moduleName = t(`simulationResultReport.modules.${diagnostic.module_code}`, { defaultValue: diagnostic.module_name });
    const statusLabel = t(`simulationResultReport.statuses.${diagnostic.status_code}`, { defaultValue: diagnostic.status_label });

    useEffect(() => {
        const symptoms = symptomsRef.current;
        if (!symptoms) return;

        const updateHeight = () => setSymptomsHeight(symptoms.getBoundingClientRect().height);
        if (typeof ResizeObserver === "undefined") {
            const frame = window.requestAnimationFrame(updateHeight);
            window.addEventListener("resize", updateHeight);
            return () => {
                window.cancelAnimationFrame(frame);
                window.removeEventListener("resize", updateHeight);
            };
        }

        const observer = new ResizeObserver(updateHeight);
        observer.observe(symptoms);
        return () => observer.disconnect();
    }, [diagnostic.symptoms]);

    return (
        <>
            <Paper
                component="article"
                aria-labelledby={headingId}
                variant="outlined"
                sx={{
                    minWidth: 0,
                    borderRadius: 2,
                    borderTop: 4,
                    borderTopColor: `${color}.main`,
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <Box sx={{ p: { xs: 2, lg: 2.5 }, flex: 1 }}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, flexWrap: "wrap", mb: 1.5 }}>
                        <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1, color: "text.secondary" }}>
                            {diagnostic.module_code.replaceAll("_", " ")}
                        </Typography>
                        <Chip icon={<StatusIcon />} label={statusLabel} color={color} size="small" variant="outlined" sx={{ fontWeight: 600 }} />
                    </Box>
                    <Typography id={headingId} component="h2" sx={{ fontSize: 18, fontWeight: 700, lineHeight: 1.5, overflowWrap: "anywhere" }}>
                        {moduleName}
                    </Typography>
                    {/^\d+(\.\d+)?%$/.test(diagnostic.confidence.trim()) && (
                        <Typography sx={{ mt: 0.75, fontSize: 13, color: `${color}.main`, fontWeight: 600 }}>
                            {t("simulationResultReport.confidence")} {diagnostic.confidence}
                        </Typography>
                    )}
                    <Divider sx={{ my: 2 }} />
                    <Typography id={symptomsHeadingId} component="h3" sx={{ fontSize: 13, fontWeight: 700, color: "text.secondary", mb: 1.25 }}>
                        {t("simulationResultReport.symptoms")}
                    </Typography>
                    <Box
                        id={symptomsContentId}
                        sx={{
                            maxHeight: symptomsExpanded ? symptomsHeight : COLLAPSED_SYMPTOMS_HEIGHT,
                            overflow: "hidden",
                            transition: (theme) => theme.transitions.create("max-height", { duration: theme.transitions.duration.shorter }),
                            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
                        }}
                    >
                        <Box
                            component="ul"
                            ref={symptomsRef}
                            aria-labelledby={symptomsHeadingId}
                            sx={{ m: 0, pl: 2.25, display: "grid", gap: 1, "& li::marker": { color: "text.secondary" } }}
                        >
                            {diagnostic.symptoms.map((symptom, index) => (
                                <Typography component="li" key={`${index}-${symptom}`} sx={{ fontSize: 14, lineHeight: 1.7, overflowWrap: "anywhere" }}>
                                    {symptom}
                                </Typography>
                            ))}
                        </Box>
                    </Box>
                    {symptomsOverflow && (
                        <Button
                            size="small"
                            onClick={() => setSymptomsExpanded((previous) => !previous)}
                            aria-expanded={symptomsExpanded}
                            aria-controls={symptomsContentId}
                            aria-label={t(
                                symptomsExpanded ? "simulationResultReport.collapseSymptomsLabel" : "simulationResultReport.expandSymptomsLabel",
                                { module: moduleName },
                            )}
                            endIcon={symptomsExpanded ? <ExpandLessRoundedIcon sx={{ cursor: "pointer" }} /> : <ExpandMoreRoundedIcon sx={{ cursor: "pointer" }} />}
                            sx={{
                                display: "flex",
                                width: "fit-content",
                                ml: "auto",
                                mt: 0.5,
                                px: 0.5,
                                minWidth: 0,
                                fontSize: 12,
                                textTransform: "none",
                                cursor: "pointer",
                            }}
                        >
                            {/* {t(symptomsExpanded ? "simulationResultReport.collapseSymptoms" : "simulationResultReport.expandSymptoms")} */}
                        </Button>
                    )}
                </Box>

                <Button
                    variant="text"
                    onClick={() => openDialog(diagnostic.module_code)}
                >{t("simulationResultReport.instruction_info")}</Button>
                {onViewResult && (
                    <Button onClick={onViewResult}>{t("simulationResultReport.viewResult")}</Button>
                )}
            </Paper>
        </>
    );
};