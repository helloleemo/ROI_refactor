import SectionLayout from "@/components/gridLayout/SectionLayout";
import { Box, Button, Chip, CircularProgress, Collapse, Divider, Paper, Typography } from "@mui/material";
import MetricCards, { type MetricItem } from "@/components/MetricCards";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import TitleText from "@/components/TitleText";
import { useTranslation } from "react-i18next";
import { useState, useEffect, type ReactNode } from "react";
import { PieChart } from "./components/PieChart";
import { tagMappingService } from "@/api/services/tagMapping";
import type { CalculateLoad } from "@/api/types/tagMapping";
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded';
import useOpenDialog from "@/hooks/useOpenDialog";
import DataCleaningInstructionDialog from "./components/DataCleaningInstructionDialog";
import CleaningLogsDialog from "./components/CleaningLogsDialog";


interface ReportSectionProps {
    title: string;
    children: ReactNode;
    action?: ReactNode;
}


const ReportSection = ({ title, children, action }: ReportSectionProps) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <Paper
            variant="outlined"
            sx={{
                borderRadius: 1.5,
                borderColor: "divider",
                backgroundColor: "background.paper",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                minHeight: 0,
                minWidth: 0,
                flex: isOpen ? "1 1 0%" : "0 0 auto",
                transition: "flex 225ms cubic-bezier(0.4, 0, 0.2, 1)",
            }}
        >
            <Button
                fullWidth
                onClick={() => setIsOpen((previous) => !previous)}
                color="inherit"
                aria-expanded={isOpen}
                sx={{ px: 1, py: 1, minHeight: 40, justifyContent: "space-between", textTransform: "none", borderRadius: 0 }}
            >
                <Typography sx={{ fontSize: 14, fontWeight: 700, color: "text.primary", lineHeight: 1.4, textAlign: "left", cursor: "pointer" }}>
                    {title}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
                    {action}
                    {isOpen ? <ExpandLessIcon sx={{ fontSize: 20, cursor: "pointer" }} /> : <ExpandMoreIcon sx={{ fontSize: 20, cursor: "pointer" }} />}
                </Box>
            </Button>
            <Collapse
                in={isOpen}
                timeout="auto"
                unmountOnExit
                sx={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                    "& .MuiCollapse-wrapper": { minHeight: 0 },
                    "& .MuiCollapse-wrapperInner": { minHeight: 0, display: "flex", flexDirection: "column" },
                }}
            >
                <Divider />
                <Box sx={{ p: 1.5, flex: 1, minHeight: 0, minWidth: 0, overflow: "auto", overscrollBehavior: "contain" }}>
                    {children}
                </Box>
            </Collapse>
        </Paper>
    );
};


const DataQualityAndSteadyStateReportPage = () => {
    const { t, i18n } = useTranslation();
    // const reportData = mockData.data;
    const [reportData, setReportData] = useState<CalculateLoad>();
    const [reportStatus, setReportStatus] = useState<"loading" | "ready" | "error">("loading");
    const { open, closeDialog, openDialog } = useOpenDialog({
        instruction: false,
        cleaningLogs: false,
    })

    const loadReport = async () => {
        try {
            const data = await tagMappingService.calculate();
            setReportData(data);
            setReportStatus("ready");
        } catch (error) {
            console.error("Failed to load data quality report", error);
            setReportStatus("error");
        }
    }

    const handleRefresh = () => {
        setReportStatus("loading");
        void loadReport();
    }

    useEffect(() => {
        void loadReport();
    }, []);

    const text = (key: string) =>
        t(`data_quality_and_steady_state_report.${key}`);

    const formatNumber = (value: number | null | undefined, maximumFractionDigits = 2) => {
        if (value == null || !Number.isFinite(value)) {
            return "-";
        }

        return new Intl.NumberFormat(i18n.resolvedLanguage, {
            maximumFractionDigits,
        }).format(value);
    };

    const systemKpis = reportData?.system_kpis;
    const isSystemDisabled = systemKpis?.sys_is_enabled === false;

    const getTemperatureValue = (value: number | null | undefined): number | null => {
        if (isSystemDisabled || value == null) {
            return null;
        }

        return Number(value.toFixed(1));
    };

    const qualityMetrics: MetricItem[] = [
        { key: "total_raw_rows", label: t("data_quality_and_steady_state_report.total_raw_rows"), value: reportData?.data_quality.total_raw_rows, unit: "" },
        { key: "running_rows", label: t("data_quality_and_steady_state_report.running_rows"), value: reportData?.data_quality.running_rows, unit: "" },
        { key: "final_valid_len", label: t("data_quality_and_steady_state_report.final_valid_len"), value: reportData?.data_quality.final_valid_len, unit: "" },
        { key: "yield_rate", label: t("data_quality_and_steady_state_report.yield_rate"), value: Number((reportData?.data_quality.yield_rate)?.toFixed(1)), unit: "%" },
        { key: "nan_dropped", label: t("data_quality_and_steady_state_report.nan_dropped"), value: reportData?.data_quality.nan_dropped, unit: "" },
        { key: "outlier_dropped", label: t("data_quality_and_steady_state_report.outlier_dropped"), value: reportData?.data_quality.outlier_dropped, unit: "" },
    ];

    const systemMetrics: MetricItem[] = [
        { key: "total_kwh", label: t("data_quality_and_steady_state_report.total_kwh"), value: Number((reportData?.system_kpis.total_kwh)?.toFixed(1)), unit: "kWh" },
        { key: "total_rth", label: t("data_quality_and_steady_state_report.total_rth"), value: reportData?.system_kpis.total_rth, unit: "RTh" },
        { key: "avg_kw_rt", label: t("data_quality_and_steady_state_report.avg_kw_rt"), value: reportData?.system_kpis.avg_kw_rt, unit: "kW/RT" },
        { key: "avg_plr", label: t("data_quality_and_steady_state_report.avg_plr"), value: Number((reportData?.system_kpis.avg_plr)?.toFixed(1)), unit: "" },
        {
            key: "avg_chw_dt",
            label: t("data_quality_and_steady_state_report.avg_chw_dt"),
            value: getTemperatureValue(systemKpis?.avg_chw_dt),
            unit: isSystemDisabled ? undefined : "°C",
        },
        { key: "sys_design_chw_dt", label: t("data_quality_and_steady_state_report.sys_design_chw_dt"), value: Number((reportData?.system_kpis.sys_design_chw_dt)?.toFixed(1)), unit: "°C" },
        {
            key: "avg_cw_dt",
            label: t("data_quality_and_steady_state_report.avg_cw_dt"),
            value: getTemperatureValue(systemKpis?.avg_cw_dt),
            unit: isSystemDisabled ? undefined : "°C",
        },
        { key: "sys_design_cw_dt", label: t("data_quality_and_steady_state_report.sys_design_cw_dt"), value: Number((reportData?.system_kpis.sys_design_cw_dt)?.toFixed(1)), unit: "°C" },
    ];

    const pieData: Array<[string, number]> = reportData
        ? reportData.pie_chart.labels.map((label, index) => [
            label,
            reportData.pie_chart.values[index] ?? 0,
        ])
        : [];


    const energyBreakdownRows = reportData
        ? reportData.energy_breakdown.map((item, index) => ({
            id: index,
            category: item.category,
            total_kwh: `${formatNumber(item.total_kwh)} kWh`,
            avg_kw_rt: `${formatNumber(item.avg_kw_rt, 3)} kW/RT`,
            percentage: `${formatNumber(item.percentage)}%`,
        }))
        : [];

    const energyBreakdownColumns: GridColDef[] = [
        { field: "category", headerName: t("data_quality_and_steady_state_report.equipment"), flex: 1.5, minWidth: 160 },
        { field: "total_kwh", headerName: t("data_quality_and_steady_state_report.total_kwh"), flex: 1, minWidth: 130 },
        { field: "avg_kw_rt", headerName: t("data_quality_and_steady_state_report.avg_kw_rt"), flex: 1, minWidth: 130 },
        { field: "percentage", headerName: t("data_quality_and_steady_state_report.percentage"), flex: 0.8, minWidth: 110 },
    ];


    return (
        <SectionLayout sx={{ height: "100%", display: "flex", flexDirection: "column", minHeight: 0 }}>
            <Box sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1,
                mb: 2
            }}>
                <Box sx={{ minWidth: 0 }}>
                    <TitleText title={t("data_quality_and_steady_state_report.title")} />
                    <Typography sx={{ fontSize: 12, color: "text.secondary" }} noWrap>
                        {text("calculated_at")}: {reportData?.calculated_at}

                    </Typography>
                </Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexShrink: 0 }}>
                    {
                        reportStatus === "error" && (
                            <Typography
                                sx={{
                                    color: "error.main",
                                    fontSize: 14
                                }}
                            >{text("load_failed")}</Typography>
                        )
                    }

                    <Button
                        onClick={handleRefresh}
                        variant="outlined"
                        size="small"
                        disabled={reportStatus === "loading"}
                        startIcon={reportStatus === "loading" ? <CircularProgress size={16} color="inherit" /> : undefined}
                    >

                        {text("refresh")}
                    </Button>
                </Box>


            </Box>
            {/* {reportStatus === "error" && (
                <Alert
                    severity="error"
                    sx={{ mb: 2 }}
                    action={<Button color="inherit" size="small" onClick={handleRefresh}>{text("retry")}</Button>}
                >
                    {text("load_failed")}
                </Alert>
            )} */}

            <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden", pr: 1, display: "flex", flexDirection: "column", gap: 0.75 }}>
                <ReportSection
                    title={text("title")}
                    action={
                        reportData?.data_quality.final_valid_len === 0 && (
                            <Chip size="small" color="warning" label={text("no_valid_data")} />
                        )
                    }
                >
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <Box>
                            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                                    {text("data_quality")}
                                </Typography>
                                <Box sx={{ display: "flex", gap: 2 }}>
                                    <Button
                                        onClick={() => openDialog("cleaningLogs")}
                                        variant="outlined"
                                        size="small"
                                    >
                                        {text("cleaning_logs.title")}
                                    </Button>
                                    <Button
                                        onClick={() => openDialog("instruction")}
                                        variant="outlined"
                                        size="small"
                                        startIcon={<AutoStoriesRoundedIcon />}
                                    >

                                        {t("simulationResultReport.instructions")}
                                    </Button>
                                </Box>
                            </Box>
                            {(reportStatus !== "error" || reportData) && (
                                <>
                                    <MetricCards items={qualityMetrics} locale={i18n.resolvedLanguage} loading={reportStatus === "loading"} />
                                </>
                            )}
                        </Box>
                        <Box>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1.5 }}>
                                {text("system_kpis")}
                            </Typography>
                            {(reportStatus !== "error" || reportData) && (
                                <MetricCards items={systemMetrics} locale={i18n.resolvedLanguage} loading={reportStatus === "loading"} startIndex={qualityMetrics.length} infoValues={systemKpis} />
                            )}
                        </Box>
                    </Box>
                </ReportSection>
                <ReportSection title={text("energy_breakdown")}>
                    <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2, minHeight: 380 }}>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                            <PieChart title={text("pie_chart")} data={pieData} />
                        </Box>
                        <DataGrid
                            rows={energyBreakdownRows}
                            columns={energyBreakdownColumns}
                            hideFooter
                            disableRowSelectionOnClick
                            columnHeaderHeight={48}
                            rowHeight={52}
                            getRowClassName={(params) => params.isLastVisible ? "last-row" : ""}
                            sx={{
                                height: 360,
                                width: "100%",
                                minWidth: 0,
                                flex: 2,
                                "& .last-row .MuiDataGrid-cell": {
                                    fontWeight: 700,
                                },
                            }}
                        />
                    </Box>
                </ReportSection>
            </Box>
            <DataCleaningInstructionDialog
                open={open.instruction}
                onClose={() => closeDialog("instruction")}
            />
            {open.cleaningLogs && (
                <CleaningLogsDialog
                    onClose={() => closeDialog("cleaningLogs")}
                    filterBounds={reportData?.data_quality.filter_bounds}
                />
            )}
        </SectionLayout>
    );
}

export default DataQualityAndSteadyStateReportPage;