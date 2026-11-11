import {
    Alert, Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Typography,
} from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { SimulationModuleDResponse } from "@/api/types/simulationDiagnostics";
import { simulationDiagnosticsService } from "@/api/services/sumulationDiagnostics";

const I18N_PREFIX = "simulationResultReport.moduleDialogs";

type DResult =
    | { language: string | undefined; status: "success"; data: SimulationModuleDResponse }
    | { language: string | undefined; status: "error" };

interface ModuleDSettingDialogProps {
    open: boolean;
    onClose: () => void;
}

export const ModuleDSettingDialog = ({ open, onClose }: ModuleDSettingDialogProps) => {
    const { t, i18n } = useTranslation();
    const language = i18n.resolvedLanguage;
    const [result, setResult] = useState<DResult>();
    const state = result && result.language === language ? result : { status: "loading" as const };

    useEffect(() => {
        if (!open) return;
        let active = true;
        simulationDiagnosticsService.moduleD()
            .then((data) => { if (active) setResult({ language, status: "success", data }); })
            .catch((error) => {
                console.error("Failed to load module D", error);
                if (active) setResult({ language, status: "error" });
            });
        return () => { active = false; };
    }, [open, language]);

    const handleClose = () => {
        setResult(undefined);
        onClose();
    };

    return (
        <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
            <DialogTitle>{t("simulationResultReport.modules.MODULE_D")}</DialogTitle>
            <DialogContent>
                {state.status === "loading" && (
                    <Box role="status" sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, py: 4 }}>
                        <CircularProgress size={24} aria-hidden="true" />
                        <Typography color="text.secondary">{t(`${I18N_PREFIX}.D.loading`)}</Typography>
                    </Box>
                )}
                {state.status === "error" && <Alert severity="error">{t(`${I18N_PREFIX}.D.loadFailed`)}</Alert>}
                {state.status === "success" && (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, pt: 1 }}>
                        {state.data.notice && <Alert severity="info">{state.data.notice}</Alert>}
                        {state.data.guardrails.length === 0
                            ? <Typography color="text.secondary">{t("common.no_data")}</Typography>
                            : state.data.guardrails.map((guardrail) => (
                                <Paper key={guardrail.key} variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 1, mb: 0.75 }}>
                                        <Typography sx={{ fontWeight: 700 }}>{guardrail.name}</Typography>
                                        <Chip
                                            size="small"
                                            variant="outlined"
                                            color={guardrail.enabled ? "success" : "default"}
                                            label={guardrail.status}
                                        />
                                    </Box>
                                    <Typography sx={{ fontSize: 14, color: "text.secondary", lineHeight: 1.7 }}>
                                        {guardrail.description}
                                    </Typography>
                                </Paper>
                            ))}
                    </Box>
                )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={handleClose}>{t("common.close")}</Button>
            </DialogActions>
        </Dialog>
    );
};
