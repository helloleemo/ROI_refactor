import ArrowDownwardRoundedIcon from "@mui/icons-material/ArrowDownwardRounded";
import ArrowUpwardRoundedIcon from "@mui/icons-material/ArrowUpwardRounded";
import { Alert, Box, Button, Chip, CircularProgress, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { simulationDiagnosticsService } from "@/api/services/sumulationDiagnostics";
import type { FullPlantResponse } from "@/api/types/simulationDiagnostics";
import MetricCards, { type MetricItem } from "@/components/MetricCards";
import ReportSection from "@/components/ReportSection";
import { useProject } from "@/contexts/ProjectContext";
import { FullPlantEnergyBreakdown } from "./FullPlantEnergyBreakdown";

type ReportResult = { requestKey: string } & (
    | { status: "success"; data: FullPlantResponse }
    | { status: "error"; message: string }
);

export const FullPlantSummary = ({ data, loading }: { data?: FullPlantResponse; loading: boolean }) => {
    const { t, i18n } = useTranslation();
    const text = (key: string) => t(`simulationResultReport.fullPlant.${key}`);
    const efficiencyFormat = new Intl.NumberFormat(i18n.resolvedLanguage, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    const deltaChip = (value: number, unit: string, digits: number) => (
        <Chip
            size="small"
            // color={"primary"}
            sx={{ backgroundColor: "grey.100" }}
            icon={value < 0 ? <ArrowDownwardRoundedIcon /> : value > 0 ? <ArrowUpwardRoundedIcon /> : undefined}
            label={`${new Intl.NumberFormat(i18n.resolvedLanguage, {
                minimumFractionDigits: digits,
                maximumFractionDigits: digits,
                signDisplay: "exceptZero",
            }).format(value)} ${unit}`}
        />
    );
    const items: MetricItem[] = [
        { key: "total_base_kwh", label: text("baselineEnergy"), value: data?.total_base_kwh, unit: "kWh", formatOptions: { maximumFractionDigits: 0 } },
        { key: "total_sim_kwh", label: text("optimizedEnergy"), value: data?.total_sim_kwh, unit: "kWh", formatOptions: { maximumFractionDigits: 0 } },
        {
            key: "total_saved_kwh", label: text("savedEnergy"), value: data?.total_saved_kwh, unit: "kWh",
            formatOptions: { maximumFractionDigits: 0 },
            footer: data && deltaChip(-data.sys_savings_pct, "%", 1),
        },
        {
            key: "sim_kw_per_rt", label: text("efficiency"), value: data?.sim_kw_per_rt, unit: "kW/RT",
            formatOptions: { minimumFractionDigits: 3, maximumFractionDigits: 3 },
            footer: data && (
                <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
                    <Typography variant="caption" color="text.secondary">
                        {t("simulationResultReport.fullPlant.baselineEfficiency", { value: efficiencyFormat.format(data.base_kw_per_rt) })}
                    </Typography>
                    {deltaChip(data.diff_kw_per_rt, "kW/RT", 3)}
                </Box>
            ),
        },
    ];

    return <MetricCards items={items} locale={i18n.resolvedLanguage} loading={loading} columns={4} />;
};

const FullPlantReport = () => {
    const { t, i18n } = useTranslation();
    const { currentProject } = useProject();
    const [result, setResult] = useState<ReportResult>();
    const [attempt, setAttempt] = useState(0);
    const requestKey = `${currentProject?.id}-${i18n.resolvedLanguage}-${attempt}`;
    const current = result?.requestKey === requestKey ? result : undefined;
    const loading = !current;

    useEffect(() => {
        let active = true;
        const loadReport = async () => {
            try {
                const data = await simulationDiagnosticsService.fullPlant();
                if (active) setResult({ requestKey, status: "success", data });
            } catch (error) {
                console.error("Failed to load full plant simulation", error);
                if (active) setResult({ requestKey, status: "error", message: error instanceof Error ? error.message : "" });
            }
        };
        void loadReport();
        return () => { active = false; };
    }, [requestKey]);

    const error = current?.status === "error" && (
        <Alert severity="error">
            {t("simulationResultReport.fullPlant.loadError")}
            {current.message && <Typography variant="body2" sx={{ mt: 0.5 }}>{current.message}</Typography>}
        </Alert>
    );

    return (
        <>
            <ReportSection
                title={t("simulationResultReport.sections.summary")}
                defaultOpen
                action={
                    <Button
                        size="small"
                        variant="outlined"
                        disabled={loading}
                        onClick={() => setAttempt((previous) => previous + 1)}
                        startIcon={loading ? <CircularProgress size={16} color="inherit" /> : undefined}
                    >
                        {t(`simulationResultReport.fullPlant.${current?.status === "error" ? "retry" : "rerun"}`)}
                    </Button>
                }
            >
                <Box aria-busy={loading} sx={{ mb: 2 }}>
                    {error || <FullPlantSummary data={current?.status === "success" ? current.data : undefined} loading={loading} />}
                </Box>
                {/* </ReportSection> */}
                {/* <ReportSection title={t("simulationResultReport.sections.energyBreakdown")} defaultOpen> */}
                {loading ? (
                    <Box role="status" sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1.5, minHeight: 200 }}>
                        <CircularProgress size={24} aria-label={t("simulationResultReport.fullPlant.loading")} />
                        <Typography color="text.secondary">{t("simulationResultReport.fullPlant.loading")}</Typography>
                    </Box>
                ) : current?.status === "success" && <FullPlantEnergyBreakdown data={current.data} />}
            </ReportSection>
        </>
    );
};

export default FullPlantReport;
