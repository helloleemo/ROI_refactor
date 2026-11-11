import {
    Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, MenuItem, Slider, Switch, TextField, Typography,
} from "@mui/material";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { SimulationModuleBRequest } from "@/api/types/simulationDiagnostics";
import InstructionInfo from "@/components/InstructionInfo";

const ASYM_METHODS = ["temperature", "flow"] as const;

const DEFAULT_PARAMS: SimulationModuleBRequest = {
    optimal_staging: true,
    asymmetric_dispatch: false,
    asym_method: "temperature",
    chwst_reset: true,
    sweet_spot_band: [70, 95],
    chwst_reset_deg: 1,
};

const I18N_PREFIX = "simulationResultReport.moduleDialogs";

type BooleanKey = "optimal_staging" | "asymmetric_dispatch" | "chwst_reset";

interface ModuleBSettingDialogProps {
    open: boolean;
    isSubmitting?: boolean;
    error?: boolean;
    onClose: () => void;
    onSubmit: (params: SimulationModuleBRequest) => void;
}

export const ModuleBSettingDialog = ({ open, isSubmitting = false, error = false, onClose, onSubmit }: ModuleBSettingDialogProps) => {
    const { t } = useTranslation();
    const [params, setParams] = useState<SimulationModuleBRequest>(DEFAULT_PARAMS);

    const handleSwitchChange = (key: BooleanKey, checked: boolean) => {
        setParams((prev) => {
            if (key === "asymmetric_dispatch" && checked) {
                return { ...prev, asymmetric_dispatch: true, chwst_reset: false };
            }
            if (key === "chwst_reset" && prev.asymmetric_dispatch) {
                return prev;
            }
            return { ...prev, [key]: checked };
        });
    };

    const renderSwitch = (key: BooleanKey) => (
        <FormControlLabel
            control={
                <Switch
                    checked={params[key]}
                    onChange={(e) => handleSwitchChange(key, e.target.checked)}
                    disabled={isSubmitting || (key === "chwst_reset" && params.asymmetric_dispatch)}
                />
            }
            label={t(`${I18N_PREFIX}.B.${key}`)}
        />
    );

    return (
        <Dialog open={open} onClose={() => !isSubmitting && onClose()} maxWidth="sm" fullWidth>
            <DialogTitle>{t("simulationResultReport.modules.MODULE_B")}</DialogTitle>
            <DialogContent>
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
                    <Box sx={{ display: "flex", gap: 0, alignItems: "center" }}>

                        {renderSwitch("optimal_staging")}
                        <InstructionInfo title="基底發展：最佳化加減機時機，並預設各機平均分攤負載。" />

                    </Box>
                    <Box sx={{ display: "flex", gap: 0, alignItems: "center" }}>

                        {renderSwitch("asymmetric_dispatch")}
                        <InstructionInfo title="進階外掛：必須先啟用「台數切換最佳化」。在多台運轉下，強迫其中一台往甜蜜點集中。" />

                    </Box>
                    <TextField
                        select
                        fullWidth
                        label={t(`${I18N_PREFIX}.B.asym_method`)}
                        value={params.asym_method}
                        onChange={(e) => setParams((prev) => ({ ...prev, asym_method: e.target.value }))}
                        disabled={isSubmitting || !params.asymmetric_dispatch}
                    >
                        {ASYM_METHODS.map((method) => (
                            <MenuItem key={method} value={method}>{t(`${I18N_PREFIX}.B.asym_methods.${method}`)}</MenuItem>
                        ))}
                    </TextField>
                    <Box sx={{ px: 1 }}>
                        <Box sx={{ display: "flex", gap: 0, alignItems: "center" }}>
                            <Typography id="module-b-sweet-spot-label" gutterBottom>
                                {t(`${I18N_PREFIX}.B.sweet_spot_band`)} ({params.sweet_spot_band[0]}% - {params.sweet_spot_band[1]}%)
                            </Typography>
                            <InstructionInfo title="依照冰機 NPLV 特性設定高效率區間，避免頻繁起停。" />
                        </Box>
                        <Slider
                            aria-labelledby="module-b-sweet-spot-label"
                            value={params.sweet_spot_band}
                            onChange={(_, value) => Array.isArray(value) && value.length === 2 && setParams((prev) => ({
                                ...prev,
                                sweet_spot_band: [value[0], value[1]],
                            }))}
                            min={0}
                            max={100}
                            step={1}
                            valueLabelDisplay="auto"
                            disableSwap
                            disabled={isSubmitting}
                            sx={{ height: 3 }}

                        />
                    </Box>
                    <Box>
                        <Box>
                            {renderSwitch("chwst_reset")}
                            <InstructionInfo title="獨立模組：提高出水溫設定，減輕壓縮機揚程作功。" />

                        </Box>
                        {params.asymmetric_dispatch && (
                            <>
                                <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
                                    {t(`${I18N_PREFIX}.B.chwst_reset_unavailable`)}
                                </Typography>
                            </>

                        )}
                    </Box>
                    <Box sx={{ px: 1 }}>
                        <Typography id="module-b-chwst-reset-label" gutterBottom>
                            {t(`${I18N_PREFIX}.B.chwst_reset_deg`)} ({params.chwst_reset_deg.toFixed(1)})
                        </Typography>

                        <Slider
                            aria-labelledby="module-b-chwst-reset-label"
                            value={params.chwst_reset_deg}
                            onChange={(_, value) => {
                                if (typeof value === "number") {
                                    setParams((prev) => ({ ...prev, chwst_reset_deg: value }));
                                }
                            }}
                            min={0.5}
                            max={5}
                            step={0.1}
                            valueLabelDisplay="auto"
                            valueLabelFormat={(value) => value.toFixed(1)}
                            disabled={isSubmitting || params.asymmetric_dispatch || !params.chwst_reset}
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


