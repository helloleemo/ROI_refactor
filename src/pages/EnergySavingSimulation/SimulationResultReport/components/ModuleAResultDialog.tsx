import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import SwapHorizRoundedIcon from "@mui/icons-material/SwapHorizRounded";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import { useTranslation } from "react-i18next";
import type { SimulationModuleResponse } from "@/api/types/simulationDiagnostics";
import { ModuleResultDialog } from "./ModuleResultDialogShared";

const I18N_PREFIX = "simulationResultReport.moduleAResult";

interface ModuleAResultDialogProps {
    open: boolean;
    result: SimulationModuleResponse;
    onClose: () => void;
}

export const ModuleAResultDialog = ({ open, result, onClose }: ModuleAResultDialogProps) => {
    const { t } = useTranslation();

    return (
        <ModuleResultDialog
            open={open}
            onClose={onClose}
            title={t(`${I18N_PREFIX}.title`)}
            moduleName={t("simulationResultReport.modules.MODULE_A")}
            i18nPrefix={I18N_PREFIX}
            headerLabel={`${t("simulationResultReport.moduleDialogs.A.vpf_mode")}: ${t(`simulationResultReport.moduleDialogs.A.vpf_modes.${result.vpf_mode}`, { defaultValue: result.vpf_mode })}`}
            result={{
                kind: "detailed",
                savedEnergy: result.total_saved_kwh,
                savingsRate: result.savings_pct,
                assessments: [
                    { key: "zp", title: t(`${I18N_PREFIX}.zp`), icon: <WaterDropOutlinedIcon />, items: result.zp_assessment },
                    { key: "chp", title: t(`${I18N_PREFIX}.chp`), icon: <SwapHorizRoundedIcon />, items: result.chp_assessment },
                    { key: "overall", title: t(`${I18N_PREFIX}.overall`), icon: <AssessmentOutlinedIcon />, items: result.overall_summary },
                ],
                controlLogic: result.control_logic,
            }}
        />
    );
};
