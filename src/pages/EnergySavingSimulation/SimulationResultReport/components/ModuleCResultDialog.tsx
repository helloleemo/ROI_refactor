import { useTranslation } from "react-i18next";
import type { SimulationModuleCResponse } from "@/api/types/simulationDiagnostics";
import { ModuleResultDialog, ModuleResultStatusNotice } from "./ModuleResultDialogShared";

const I18N_PREFIX = "simulationResultReport.moduleCResult";

interface ModuleCResultDialogProps {
    open: boolean;
    result: SimulationModuleCResponse;
    onClose: () => void;
}

export const ModuleCResultDialog = ({ open, result, onClose }: ModuleCResultDialogProps) => {
    const { t } = useTranslation();

    return (
        <ModuleResultDialog
            open={open}
            onClose={onClose}
            title={t(`${I18N_PREFIX}.title`)}
            moduleName={t("simulationResultReport.modules.MODULE_C")}
            i18nPrefix={I18N_PREFIX}
            notice={<ModuleResultStatusNotice status={result.status} message={result.msg} i18nPrefix={I18N_PREFIX} />}
            result={result.status === "normal" ? {
                kind: "summary",
                savedEnergy: result.ct_net_saved_kwh,
                savingsRate: result.savings_pct,
            } : undefined}
        />
    );
};
