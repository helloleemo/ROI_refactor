import { Alert, Box, Button, CircularProgress, Typography } from "@mui/material";
import OneSectionStyled from "@/components/gridLayout/SectionLayout";
import ReportSection from "@/components/ReportSection";
import TitleText from "@/components/TitleText";
import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import type { ExportDiagnosticsResponse, SimulationModuleBResponse, SimulationModuleCResponse, SimulationModuleResponse } from "@/api/types/simulationDiagnostics";
import { simulationDiagnosticsService } from "@/api/services/sumulationDiagnostics";
import { DiagnosticCard } from "./components/DiagnosticCard";
import useLoading from "@/hooks/useLoading";
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded';
import useOpenDialog from "@/hooks/useOpenDialog";
import { ModuleASettingDialog } from "./components/ModuleASettingDialog";
import { ModuleAResultDialog } from "./components/ModuleAResultDialog";
import { ModuleBSettingDialog } from "./components/ModuleBSettingDialog";
import { ModuleBResultDialog } from "./components/ModuleBResultDialog";
import { ModuleCSettingDialog } from "./components/ModuleCSettingDialog";
import { ModuleCResultDialog } from "./components/ModuleCResultDialog";
import { ModuleDSettingDialog } from "./components/ModuleDSettingDialog";
import FullPlantReport from "./components/FullPlantReport";


type ReportState =
    | { status: "loading" }
    | { status: "success"; report: ExportDiagnosticsResponse }
    | { status: "error"; message: string };
type ReportResult = { requestKey: string; state: ReportState };



export const SimulationResultReportPage = () => {
    const { t, i18n } = useTranslation();
    const { open, openDialog, closeDialog } = useOpenDialog({
        instruction: false,
        MODULE_A: false,
        MODULE_A_RESULT: false,
        MODULE_B: false,
        MODULE_B_RESULT: false,
        MODULE_C: false,
        MODULE_C_RESULT: false,
        MODULE_D: false,
    });
    const [moduleError, setModuleError] = useState<string | null>(null);
    const [moduleAResult, setModuleAResult] = useState<SimulationModuleResponse | null>(null);
    const [moduleBResult, setModuleBResult] = useState<SimulationModuleBResponse | null>(null);
    const [moduleCResult, setModuleCResult] = useState<SimulationModuleCResponse | null>(null);
    const language = i18n.resolvedLanguage;
    const [result, setResult] = useState<ReportResult>();
    const [attempt, setAttempt] = useState(0);
    const requestKey = `${language}-${attempt}`;
    const state: ReportState = result?.requestKey === requestKey ? result.state : { status: "loading" };

    const {
        startLoading,
        stopLoading,
        isLoading,
    } = useLoading();
    const moduleResultDialogKeys = new Map<string, string | undefined>([
        ["MODULE_A", moduleAResult ? "MODULE_A_RESULT" : undefined],
        ["MODULE_B", moduleBResult ? "MODULE_B_RESULT" : undefined],
        ["MODULE_C", moduleCResult ? "MODULE_C_RESULT" : undefined],
    ]);

    useEffect(() => {
        let active = true;
        const getReport = async () => {
            try {
                startLoading("loadReport");
                const report = await simulationDiagnosticsService.exportDiagnostics();
                // await simulationDiagnosticsService.moduleA();

                if (active) setResult({ requestKey, state: { status: "success", report } });
            } catch (error) {
                console.error("Failed to load simulation diagnostics", error);
                if (active) setResult({ requestKey, state: { status: "error", message: error instanceof Error ? error.message : "" } });
            } finally {
                stopLoading("loadReport");
            }
        };
        void getReport();
        return () => { active = false; };
    }, [requestKey]);

    const runModule = async <T,>(moduleCode: string, request: () => Promise<T>, onSuccess?: (response: T) => void) => {
        setModuleError(null);
        startLoading(moduleCode);
        try {
            const response = await request();
            closeDialog(moduleCode);
            onSuccess?.(response);
        } catch (error) {
            console.error(`Failed to run ${moduleCode}`, error);
            setModuleError(moduleCode);
        } finally {
            stopLoading(moduleCode);
        }
    };

    const closeModuleDialog = (moduleCode: string) => {
        setModuleError(null);
        closeDialog(moduleCode);
    };

    return (
        <OneSectionStyled sx={{ height: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", minHeight: 0, overflow: "hidden" }}>
            <Box sx={{ mb: 3, flexShrink: 0, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <Box>
                    <TitleText title={t("simulationResultReport.title")} />
                    <Typography sx={{ mt: 1, fontSize: 13, color: "text.secondary", lineHeight: 1.7 }}>
                        {t("simulationResultReport.subtitle")}
                    </Typography>
                </Box>

                <Button
                    onClick={() => openDialog("instruction")}
                    variant="outlined"
                    size="small"
                    // disabled={isLoading("loadReport")}
                    startIcon={<AutoStoriesRoundedIcon />}
                >

                    {t("simulationResultReport.instructions")}
                </Button>
            </Box>
            <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden", pr: 1, display: "flex", flexDirection: "column", gap: 0.75 }}>
                {/* 專家系統診斷與解決方案節能模擬 */}
                <ReportSection title={t("simulationResultReport.sections.diagnostics")} defaultOpen>
                    <Box aria-busy={state.status === "loading"}>
                        {state.status === "loading" && (
                            <Box role="status" sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, minHeight: 200 }}>
                                <CircularProgress size={24} aria-label={t("simulationResultReport.loading")} />
                                <Typography color="text.secondary">{t("simulationResultReport.loading")}</Typography>
                            </Box>
                        )}
                        {state.status === "error" && (
                            <Alert
                                severity="error"
                                action={
                                    <Button color="inherit" size="small" onClick={() => setAttempt((previous) => previous + 1)}>
                                        {t("simulationResultReport.retry")}
                                    </Button>
                                }
                            >
                                {t("simulationResultReport.loadError")}
                                {state.message && <Typography sx={{ fontSize: 13, mt: 0.5 }}>{state.message}</Typography>}
                            </Alert>
                        )}
                        {state.status === "success" && (
                            state.report.diagnostics.length === 0
                                ? <Alert severity="info">{t("simulationResultReport.empty")}</Alert>
                                : (
                                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(4, minmax(0, 1fr))" }, gap: 2.5, pb: 1 }}>
                                        {state.report.diagnostics.map((diagnostic) => {
                                            const resultDialogKey = moduleResultDialogKeys.get(diagnostic.module_code);
                                            return (
                                                <DiagnosticCard key={diagnostic.module_code}
                                                    diagnostic={diagnostic}
                                                    openDialog={openDialog}
                                                    onViewResult={resultDialogKey && !isLoading(diagnostic.module_code)
                                                        ? () => openDialog(resultDialogKey)
                                                        : undefined}
                                                />
                                            );
                                        })}
                                    </Box>
                                )
                        )}
                    </Box>
                </ReportSection>
                <FullPlantReport />

                {/* 全系統聯動模擬總結 */}

            </Box>

            <ModuleASettingDialog
                open={open.MODULE_A}
                isSubmitting={isLoading("MODULE_A")}
                error={moduleError === "MODULE_A"}
                onClose={() => closeModuleDialog("MODULE_A")}
                onSubmit={(params) => runModule("MODULE_A", () => simulationDiagnosticsService.moduleA(params), (response) => {
                    setModuleAResult(response);
                    openDialog("MODULE_A_RESULT");
                })}
            />
            {moduleAResult && (
                <ModuleAResultDialog
                    open={open.MODULE_A_RESULT}
                    result={moduleAResult}
                    onClose={() => closeDialog("MODULE_A_RESULT")}
                />
            )}
            <ModuleBSettingDialog
                open={open.MODULE_B}
                isSubmitting={isLoading("MODULE_B")}
                error={moduleError === "MODULE_B"}
                onClose={() => closeModuleDialog("MODULE_B")}
                onSubmit={(params) => runModule("MODULE_B", () => simulationDiagnosticsService.moduleB(params), (response) => {
                    setModuleBResult(response);
                    openDialog("MODULE_B_RESULT");
                })}
            />
            {moduleBResult && (
                <ModuleBResultDialog
                    open={open.MODULE_B_RESULT}
                    result={moduleBResult}
                    onClose={() => closeDialog("MODULE_B_RESULT")}
                />
            )}
            <ModuleCSettingDialog
                open={open.MODULE_C}
                isSubmitting={isLoading("MODULE_C")}
                error={moduleError === "MODULE_C"}
                onClose={() => closeModuleDialog("MODULE_C")}
                onSubmit={(params) => runModule("MODULE_C", () => simulationDiagnosticsService.moduleC(params), (response) => {
                    setModuleCResult(response);
                    openDialog("MODULE_C_RESULT");
                })}
            />
            {moduleCResult && (
                <ModuleCResultDialog
                    open={open.MODULE_C_RESULT}
                    result={moduleCResult}
                    onClose={() => closeDialog("MODULE_C_RESULT")}
                />
            )}
            <ModuleDSettingDialog
                open={open.MODULE_D}
                onClose={() => closeDialog("MODULE_D")}
            />
        </OneSectionStyled>
    );
};