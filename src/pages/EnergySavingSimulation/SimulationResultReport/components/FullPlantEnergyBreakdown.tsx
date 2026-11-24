import { Chart, Tooltip } from "@highcharts/react";
import { Accessibility } from "@highcharts/react/modules/Accessibility";
import { PieSeries } from "@highcharts/react/series/Pie";
import { Alert, Box, Paper, Typography, useMediaQuery, useTheme } from "@mui/material";
import { DataGrid, type GridColDef } from "@mui/x-data-grid";
import { useTranslation } from "react-i18next";
import type { FullPlantResponse } from "@/api/types/simulationDiagnostics";

type EnergyItem = FullPlantResponse["breakdown_baseline"][number];
type DeviceRow = FullPlantResponse["device_metrics_table"][number] & { id: number };

const EnergyDonut = ({ title, items, categories }: { title: string; items: EnergyItem[]; categories: string[] }) => {
    const theme = useTheme();
    const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
    const { t } = useTranslation();

    if (items.length === 0 || items.every((item) => item.kwh === 0)) {
        return <Alert severity="info">{t("simulationResultReport.fullPlant.emptyChart")}</Alert>;
    }

    return (
        <Chart options={{
            chart: { height: 360, backgroundColor: theme.palette.background.paper, style: { fontFamily: theme.typography.fontFamily }, animation: !reducedMotion },
            title: { text: "" },
            accessibility: { description: title },
            legend: { align: "right", verticalAlign: "middle", layout: "vertical", itemStyle: { color: theme.palette.text.primary } },
            tooltip: { backgroundColor: theme.palette.background.paper, style: { color: theme.palette.text.primary } },
            credits: { enabled: false },
            exporting: { enabled: false },
            responsive: { rules: [{ condition: { maxWidth: 480 }, chartOptions: { legend: { align: "center", verticalAlign: "bottom", layout: "horizontal" } } }] },
        }}>
            <Tooltip pointFormat="<b>{point.y:,.1f} kWh</b><br/>{point.custom.percentage:.1f}%" />
            <PieSeries
                name={title}
                data={items.map((item) => ({
                    name: item.category,
                    y: item.kwh,
                    color: theme.palette.chart.seriesColors[categories.indexOf(item.category) % theme.palette.chart.seriesColors.length],
                    custom: { percentage: item.percentage },
                }))}
                options={{
                    innerSize: "50%",
                    showInLegend: true,
                    animation: !reducedMotion,
                    dataLabels: {
                        format: "{point.custom.percentage:.1f}%",
                        distance: -25,
                        style: { fontSize: "12px", textOutline: "none" },
                    },
                }}
            />
            <Accessibility />
        </Chart>
    );
};

export const FullPlantEnergyBreakdown = ({ data }: { data: FullPlantResponse }) => {
    const { t, i18n } = useTranslation();
    const text = (key: string) => t(`simulationResultReport.fullPlant.${key}`);
    const energyFormat = new Intl.NumberFormat(i18n.resolvedLanguage, { maximumFractionDigits: 0 });
    const efficiencyFormat = new Intl.NumberFormat(i18n.resolvedLanguage, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    const percentFormat = new Intl.NumberFormat(i18n.resolvedLanguage, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const categories = [...new Set([...data.breakdown_baseline, ...data.breakdown_optimized].map((item) => item.category))];
    const rows: DeviceRow[] = data.device_metrics_table.map((item, index) => ({ ...item, id: index }));
    const columns: GridColDef<DeviceRow>[] = [
        { field: "device_category", headerName: text("deviceCategory"), flex: 1.5, minWidth: 180 },
        { field: "baseline_kwh", headerName: text("baselineKwh"), type: "number", flex: 1, minWidth: 145, valueFormatter: (value: number) => energyFormat.format(value) },
        { field: "simulated_kwh", headerName: text("optimizedKwh"), type: "number", flex: 1, minWidth: 145, valueFormatter: (value: number) => energyFormat.format(value) },
        { field: "saved_kwh", headerName: text("savedKwh"), type: "number", flex: 1, minWidth: 145, valueFormatter: (value: number) => energyFormat.format(value) },
        { field: "baseline_kw_per_rt", headerName: text("baselineEfficiencyColumn"), type: "number", flex: 1, minWidth: 140, valueFormatter: (value: number) => efficiencyFormat.format(value) },
        { field: "simulated_kw_per_rt", headerName: text("optimizedEfficiencyColumn"), type: "number", flex: 1, minWidth: 140, valueFormatter: (value: number) => efficiencyFormat.format(value) },
        { field: "savings_pct", headerName: text("savingsRate"), type: "number", flex: 1, minWidth: 120, valueFormatter: (value: number) => `${percentFormat.format(value)}%` },
    ];

    return (
        <Box sx={{ display: "grid", gap: 2.5, minWidth: 0 }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
                {[
                    { key: "baseline", title: text("baselineChart"), items: data.breakdown_baseline },
                    { key: "optimized", title: text("optimizedChart"), items: data.breakdown_optimized },
                ].map((chart) => (
                    <Paper key={chart.key} variant="outlined" sx={{ p: 1.5, minWidth: 0, borderRadius: 2, boxShadow: "none" }}>
                        <Typography component="h3" variant="subtitle2" sx={{ mb: 1 }}>{chart.title}</Typography>
                        <EnergyDonut title={chart.title} items={chart.items} categories={categories} />
                    </Paper>
                ))}
            </Box>
            <Box sx={{ minWidth: 0 }}>
                <Typography component="h3" variant="subtitle1" sx={{ mb: 1.5, fontWeight: 700 }}>{text("deviceMetrics")}</Typography>
                <DataGrid
                    aria-label={text("deviceMetrics")}
                    rows={rows}
                    columns={columns}
                    hideFooter
                    disableRowSelectionOnClick
                    columnHeaderHeight={48}
                    rowHeight={48}
                    getRowClassName={(params) => params.isLastVisible ? "last-row" : ""}
                    localeText={{ noRowsLabel: t("common.no_data") }}
                    sx={{
                        height: Math.max(200, Math.min(560, (rows.length + 1) * 48 + 2)),
                        width: "100%", minWidth: 0,
                        flex: 2,
                        "& .last-row .MuiDataGrid-cell": {
                            fontWeight: 800,
                        },
                    }}
                />
            </Box>
        </Box>
    );
};
