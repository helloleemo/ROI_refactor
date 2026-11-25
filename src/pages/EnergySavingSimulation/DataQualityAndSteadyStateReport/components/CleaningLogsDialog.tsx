import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { DataGrid, type GridColDef, type GridPaginationModel } from "@mui/x-data-grid";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { tagMappingService } from "@/api/services/tagMapping";
import type { CleaningLogsResponse, DataQuality } from "@/api/types/tagMapping";
import { useLanguage } from "@/contexts/LanguageContext";
import { useProject } from "@/contexts/ProjectContext";

type CleaningLogRow = CleaningLogsResponse["data"][number] & { id: number };

interface CleaningLogsDialogProps {
    onClose: () => void;
    filterBounds?: DataQuality["filter_bounds"];
}

const CleaningLogsDialog = ({ onClose, filterBounds }: CleaningLogsDialogProps) => {
    const { t, i18n } = useTranslation();
    const { locale } = useLanguage();
    const { currentProject } = useProject();
    const titleId = useId();
    const [paginationModel, setPaginationModel] = useState<GridPaginationModel>({ page: 0, pageSize: 25 });
    const projectId = currentProject ? String(currentProject.id) : undefined;
    const { data, isFetching, isError, error, isPlaceholderData, refetch } = useQuery({
        queryKey: ["cleaning-logs", projectId, locale, paginationModel.page, paginationModel.pageSize],
        queryFn: ({ signal }) => tagMappingService.cleaningLogs(
            undefined,
            paginationModel.page + 1,
            paginationModel.pageSize,
            signal,
            projectId,
        ),
        placeholderData: keepPreviousData,
    });
    const text = (key: string) => t(`data_quality_and_steady_state_report.cleaning_logs.${key}`);
    const formatNumber = (value: number | null | undefined) =>
        value == null || !Number.isFinite(value)
            ? "-"
            : new Intl.NumberFormat(i18n.resolvedLanguage, { maximumFractionDigits: 3 }).format(value);
    const columns: GridColDef<CleaningLogRow>[] = [
        { field: "time", headerName: text("time"), minWidth: 170, flex: 1 },
        { field: "label", headerName: text("reason"), minWidth: 180, flex: 1 },
        { field: "code", headerName: text("code"), minWidth: 150, flex: 1 },
        { field: "rt", headerName: text("rt"), minWidth: 120, valueFormatter: formatNumber },
        { field: "system_kw", headerName: text("system_kw"), minWidth: 150, valueFormatter: formatNumber },
        { field: "kw_rt", headerName: text("kw_rt"), minWidth: 150, valueFormatter: formatNumber },
    ];
    const rows = isPlaceholderData ? [] : (data?.data ?? []).map((row, index) => ({
        ...row,
        id: paginationModel.page * paginationModel.pageSize + index,
    }));

    return (
        <Dialog open onClose={onClose} maxWidth="lg" fullWidth aria-labelledby={titleId}>
            <DialogTitle sx={{ display: "flex", alignItems: "baseline", gap: 1.5, flexWrap: "wrap" }}>
                <Box component="span" id={titleId}>{text("title")}</Box>
                {filterBounds && (
                    <Typography component="span" sx={{ fontSize: 12, color: "text.secondary" }}>
                        {t("data_quality_and_steady_state_report.filter_bounds", {
                            rtUpper: formatNumber(filterBounds.rt_upper),
                            kwUpper: formatNumber(filterBounds.kw_upper),
                            iqr: filterBounds.iqr_applied
                                ? `${formatNumber(filterBounds.iqr_lower)} – ${formatNumber(filterBounds.iqr_upper)}`
                                : t("data_quality_and_steady_state_report.iqr_not_applied"),
                        })}
                    </Typography>
                )}
            </DialogTitle>
            <DialogContent dividers>
                {isError && (
                    <Alert
                        severity="error"
                        sx={{ mb: 2 }}
                        action={<Button color="inherit" onClick={() => void refetch()}>{t("data_quality_and_steady_state_report.retry")}</Button>}
                    >
                        {text("load_failed")} {error.message}
                    </Alert>
                )}
                {(!isError || data) && (
                    <Box sx={{ height: 480, width: "100%" }}>
                        <DataGrid
                            rows={rows}
                            columns={columns}
                            loading={isFetching}
                            rowCount={data?.total ?? -1}
                            paginationMode="server"
                            paginationModel={paginationModel}
                            onPaginationModelChange={setPaginationModel}
                            pageSizeOptions={[25, 50, 100]}
                            disableRowSelectionOnClick
                            disableColumnFilter
                            disableColumnSorting
                            localeText={{
                                noRowsLabel: text("empty"),
                                paginationRowsPerPage: text("rows_per_page"),
                                paginationDisplayedRows: ({ from, to, count }) => count === -1
                                    ? t("data_quality_and_steady_state_report.cleaning_logs.displayed_rows_unknown", { from, to })
                                    : t("data_quality_and_steady_state_report.cleaning_logs.displayed_rows", { from, to, count }),
                            }}
                        />
                    </Box>
                )}
            </DialogContent>
            <DialogActions>
                <Button onClick={onClose}>{t("common.close")}</Button>
            </DialogActions>
        </Dialog>
    );
};

export default CleaningLogsDialog;
