import AcUnitRoundedIcon from "@mui/icons-material/AcUnitRounded";
import { useTranslation } from "react-i18next";
import type { SimulationModuleBResponse } from "@/api/types/simulationDiagnostics";
import { ModuleResultDialog, ModuleResultStatusNotice } from "./ModuleResultDialogShared";

const I18N_PREFIX = "simulationResultReport.moduleBResult";

interface ModuleBResultDialogProps {
    open: boolean;
    result: SimulationModuleBResponse;
    onClose: () => void;
}

export const ModuleBResultDialog = ({ open, result, onClose }: ModuleBResultDialogProps) => {
    const { t } = useTranslation();
    const isNormal = result.status === "normal";
    return (
        <ModuleResultDialog
            open={open}
            onClose={onClose}
            title={t(`${I18N_PREFIX}.title`)}
            moduleName={t("simulationResultReport.modules.MODULE_B")}
            i18nPrefix={I18N_PREFIX}
            notice={<ModuleResultStatusNotice status={result.status} message={result.msg} i18nPrefix={I18N_PREFIX} />}
            result={isNormal ? {
                kind: "detailed",
                savedEnergy: result.chiller_saved_kwh,
                savingsRate: result.savings_pct,
                assessments: [
                    { key: "chiller", title: t(`${I18N_PREFIX}.chiller`), icon: <AcUnitRoundedIcon />, items: result.chiller_assessment, hideEmptyDescription: true },
                ],
                controlLogic: result.control_logic,
            } : undefined}
        />
    );
};
