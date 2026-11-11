import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Slider, Switch, TextField, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SimulationModuleARequest } from "@/api/types/simulationDiagnostics";
import InstructionInfo from "@/components/InstructionInfo";

const VPF_MODES = ["SECONDARY_VPF", "PRIMARY_SECONDARY_VPF"] as const;

const DEFAULT_PARAMS: SimulationModuleARequest = {
    vpf_mode: "SECONDARY_VPF",
    pump_affinity_exponent: 2,
    min_frequency_hz: 30,
    target_delta_t: 5,
    soo_a9: false,
};

const I18N_PREFIX = "simulationResultReport.moduleDialogs";

interface ModuleASettingDialogProps {
    open: boolean;
    isSubmitting?: boolean;
    error?: boolean;
    onClose: () => void;
    onSubmit: (params: SimulationModuleARequest) => void;
}

export const ModuleASettingDialog = ({ open, isSubmitting = false, error = false, onClose, onSubmit }: ModuleASettingDialogProps) => {
    const { t } = useTranslation();
    const [params, setParams] = useState<SimulationModuleARequest>(DEFAULT_PARAMS);

    const setNumber = (key: "pump_affinity_exponent" | "min_frequency_hz" | "target_delta_t") =>
        (_: Event, value: number) => setParams((prev) => ({ ...prev, [key]: value }));

    return (
        <Dialog open={open} onClose={() => !isSubmitting && onClose()} maxWidth="sm" fullWidth>
            <DialogTitle>{t("simulationResultReport.modules.MODULE_A")}</DialogTitle>
            <DialogContent>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                    <Box>
                        {/* 兩個卡片 */}
                    </Box>
                    <TextField
                        select
                        fullWidth
                        label={t(`${I18N_PREFIX}.A.vpf_mode`)}
                        value={params.vpf_mode}
                        onChange={(e) => setParams((prev) => ({ ...prev, vpf_mode: e.target.value }))}
                        disabled={isSubmitting}
                    >
                        {VPF_MODES.map((mode) => (
                            <MenuItem key={mode} value={mode}>{t(`${I18N_PREFIX}.A.vpf_modes.${mode}`)}</MenuItem>
                        ))}
                    </TextField>
                    <Box sx={{ px: 1 }}>
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Typography id="module-a-pump-affinity-label" gutterBottom>
                                {t(`${I18N_PREFIX}.A.pump_affinity_exponent`)} ({params.pump_affinity_exponent})
                            </Typography>
                            <InstructionInfo title={t(`${I18N_PREFIX}.A.pump_affinity_exponent_info`)} />
                        </Box>
                        <Slider
                            aria-labelledby="module-a-pump-affinity-label"
                            value={params.pump_affinity_exponent}
                            onChange={setNumber("pump_affinity_exponent")}
                            step={0.1}
                            min={2}
                            max={3}
                            valueLabelDisplay="auto"
                            disabled={isSubmitting}
                            sx={{
                                height: 3
                            }}
                        />
                    </Box>
                    <Box sx={{ px: 1 }}>
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Typography id="module-a-min-frequency-label" gutterBottom>
                                {t(`${I18N_PREFIX}.A.min_frequency_hz`)}({params.min_frequency_hz} Hz)
                            </Typography>
                            <InstructionInfo title={t(`${I18N_PREFIX}.A.min_frequency_hz_info`)} />
                        </Box>
                        <Slider
                            aria-labelledby="module-a-min-frequency-label"
                            value={params.min_frequency_hz}
                            onChange={setNumber("min_frequency_hz")}
                            step={1}
                            min={30}
                            max={60}
                            valueLabelDisplay="auto"
                            disabled={isSubmitting}
                            sx={{
                                height: 3
                            }}
                        />
                    </Box>
                    <Box sx={{ px: 1 }}>
                        <Box sx={{ display: "flex", alignItems: "center" }}>
                            <Typography id="module-a-target-delta-t-label" gutterBottom>
                                {t(`${I18N_PREFIX}.A.target_delta_t`)} ({params.target_delta_t}°C)
                            </Typography>
                            <InstructionInfo title={t(`${I18N_PREFIX}.A.target_delta_t_info`)} />
                        </Box>
                        <Slider
                            aria-labelledby="module-a-target-delta-t-label"
                            value={params.target_delta_t}
                            onChange={setNumber("target_delta_t")}
                            step={0.1}
                            min={3}
                            max={10}
                            valueLabelDisplay="auto"
                            disabled={isSubmitting}
                            sx={{
                                height: 3
                            }}
                        />
                    </Box>
                    <FormControlLabel
                        control={
                            <Switch
                                checked={params.soo_a9}
                                onChange={(e) => setParams((prev) => ({ ...prev, soo_a9: e.target.checked }))}
                                disabled={isSubmitting}
                            />
                        }
                        label={t(`${I18N_PREFIX}.A.soo_a9`)}
                    />
                </Box>
                {error && <Alert severity="error" sx={{ mt: 2 }}>{t(`${I18N_PREFIX}.runFailed`)}</Alert>}

            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onClose} disabled={isSubmitting}>{t("common.cancel")}</Button>
                <Button variant="contained" onClick={() => onSubmit(params)} loading={isSubmitting}>
                    {t(`${I18N_PREFIX}.run`)}
                </Button>
            </DialogActions>
        </Dialog>
    );
};
