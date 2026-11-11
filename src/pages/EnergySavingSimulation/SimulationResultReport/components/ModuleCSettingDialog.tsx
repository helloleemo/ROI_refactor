import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Slider, Switch, Typography } from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SimulationModuleCRequest } from "@/api/types/simulationDiagnostics";
import InstructionInfo from "@/components/InstructionInfo";

const DEFAULT_PARAMS: SimulationModuleCRequest = {
    cwst_reset: true,
    ct_fan_vfd: true,
    cwp_vpf: true,
    affinity_exponent: 2,
};

const I18N_PREFIX = "simulationResultReport.moduleDialogs";

type BooleanKey = "cwst_reset" | "ct_fan_vfd" | "cwp_vpf";

interface ModuleCSettingDialogProps {
    open: boolean;
    isSubmitting?: boolean;
    error?: boolean;
    onClose: () => void;
    onSubmit: (params: SimulationModuleCRequest) => void;
}

export const ModuleCSettingDialog = ({ open, isSubmitting = false, error = false, onClose, onSubmit }: ModuleCSettingDialogProps) => {
    const { t } = useTranslation();
    const [params, setParams] = useState<SimulationModuleCRequest>(DEFAULT_PARAMS);

    const renderSwitch = (key: BooleanKey) => (
        <FormControlLabel
            control={
                <Switch
                    checked={params[key]}
                    onChange={(e) => setParams((prev) => ({ ...prev, [key]: e.target.checked }))}
                    disabled={isSubmitting}
                />
            }
            label={t(`${I18N_PREFIX}.C.${key}`)}
        />
    );

    return (
        <Dialog open={open} onClose={() => !isSubmitting && onClose()} maxWidth="sm" fullWidth>
            <DialogTitle>{t("simulationResultReport.modules.MODULE_C")}</DialogTitle>
            <DialogContent>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                    <Box sx={{ display: "flex", gap: 0, alignItems: "center" }}>
                        {renderSwitch("cwst_reset")}
                        {/* <InstructionInfo title="基底發展：最佳化加減機時機，並預設各機平均分攤負載。" /> */}
                    </Box>
                    <Box>{renderSwitch("ct_fan_vfd")}
                        {/* <InstructionInfo title="進階外掛：必須先啟用「台數切換最佳化」。在多台運轉下，強迫其中一台往甜蜜點集中。" /> */}
                    </Box>
                    <Box>{renderSwitch("cwp_vpf")}
                        {/* <InstructionInfo title="獨立模組：提高出水溫設定，減輕壓縮機揚程作功。" /> */}
                    </Box>
                    <Box sx={{ px: 1 }}>
                        <Typography id="module-c-affinity-exponent-label" gutterBottom>
                            {t(`${I18N_PREFIX}.C.affinity_exponent`)} ({params.affinity_exponent.toFixed(1)})
                        </Typography>
                        <Slider
                            aria-labelledby="module-c-affinity-exponent-label"
                            value={params.affinity_exponent}
                            onChange={(_, value) => {
                                if (typeof value === "number") {
                                    setParams((prev) => ({ ...prev, affinity_exponent: value }));
                                }
                            }}
                            min={2}
                            max={3}
                            step={0.1}
                            valueLabelDisplay="auto"
                            valueLabelFormat={(value) => value.toFixed(1)}
                            disabled={isSubmitting}
                            sx={{ height: 3 }}
                        />
                    </Box>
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





