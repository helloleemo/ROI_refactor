import { alpha, Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, List, ListItem, ListItemText, Paper, Typography } from "@mui/material";
import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import importFileService from "@/api/services/importFile";
import type { CommonIdType } from "@/api/types/shared";
import type { CsvDataset } from "@/api/types/tagMapping";
import { useLanguage } from "@/contexts/LanguageContext";
import InstructionInfo from "@/components/InstructionInfo";

type SummaryItemsProps = {
    file: CsvDataset | null;
    tags: string[];
};

const SummaryItems = ({ file, tags }: SummaryItemsProps) => {
    const { t } = useTranslation();
    const { locale } = useLanguage();
    const titleId = useId();
    const [openFileId, setOpenFileId] = useState<CommonIdType | null>(null);
    const { data, isSuccess, isError, error, refetch } = useQuery({
        queryKey: ["import-file", file?.id, "rejected-tags", locale],
        queryFn: () => {
            if (!file) {
                throw new Error("An uploaded CSV is required.");
            }
            return importFileService.getRejectedTags(file.id);
        },
        enabled: file !== null,
    });
    const rejectedTags = data?.rejected ?? [];
    const canViewRejectedTags = file !== null && isSuccess && rejectedTags.length > 0;
    // const statusLabel = file?.status === 1
    //     ? t("projectCsv.status_uploading")
    //     : file?.status === 2
    //         ? t("projectCsv.status_success")
    //         : file?.status === 3
    //             ? t("projectCsv.status_failed")
    //             : t("projectCsv.status_unknown");
    // const statusColor: ChipProps["color"] = file?.status === 1
    //     ? "warning"
    //     : file?.status === 2
    //         ? "success"
    //         : file?.status === 3
    //             ? "error"
    //             : "default";
    // const uploadType = file?.upload_type == null ? "-" : DatasetTypeText[file.upload_type];
    const summaryItems = [
        { label: t("projectCsv.file_name"), value: file?.file_name ?? "-" },
        { label: t("projectCsv.field_count"), value: t("projectCsv.field_count_value", { count: tags.length }), isFieldCount: true },
        { label: t("projectCsv.row_count"), value: t("projectCsv.row_count_value", { count: file?.row_count ?? "-" }) },
        // { label: t("projectCsv.status"), value: statusLabel, isStatus: true },
        // { label: t("projectCsv.file_type"), value: uploadType },
    ];

    return (
        <>
            <Grid container spacing={1.5}>
                {isError && (
                    <Grid size={12}>
                        <Alert
                            severity="error"
                            action={<Button color="inherit" onClick={() => void refetch()}>{t("projectCsv.retry")}</Button>}
                        >
                            {t("projectCsv.rejected_tags_load_error")}: {error.message}
                        </Alert>
                    </Grid>
                )}
                {summaryItems.map((item) => (
                    <Grid size={{ xs: 12, sm: 4, md: 4 }} key={item.label}>
                        <Paper
                            key={item.label}
                            variant="outlined"
                            sx={(theme) => ({
                                px: 1,
                                py: 1,
                                borderRadius: 1.2,
                                borderColor: theme.palette.divider,
                                backgroundColor: theme.palette.mode === "dark"
                                    ? alpha(theme.palette.common.white, 0.04)
                                    : theme.palette.semantic.surfaceSubtle,
                                height: "100%",
                                minHeight: 58,
                                display: "flex",
                                flexDirection: "column",
                                justifyContent: "center",
                                gap: 1,
                            })}
                        >
                            <Typography sx={{ fontSize: 12, color: "text.secondary", lineHeight: 1.1 }}>
                                {item.label}
                            </Typography>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>

                                <Typography sx={{ fontSize: 13, color: "text.primary", fontWeight: 600, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {item.value}
                                </Typography>


                                {item.isFieldCount && (
                                    <>
                                        <InstructionInfo title={t("projectCsv.rejected_tags_hint")} size={16} padding={0} />
                                        <Button
                                            variant="outlined"
                                            size="small"
                                            disabled={!canViewRejectedTags}
                                            onClick={() => setOpenFileId(file?.id ?? null)}
                                            sx={{
                                                whiteSpace: "nowrap",
                                                "&:disabled": {
                                                    borderColor: "grey.200"
                                                }

                                            }}
                                        >
                                            {t("projectCsv.rejected_tags")}
                                        </Button>
                                    </>
                                )}

                            </Box>
                            {/* {item.isStatus ? (
                            <Box sx={{ display: "flex", alignItems: "center" }}>
                                <Chip size="small" label={statusLabel} color={statusColor} variant="outlined" />
                            </Box>
                        ) : (
                            <Typography sx={{ fontSize: 13, color: "text.primary", fontWeight: 600, lineHeight: 1.2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {item.value}
                            </Typography>
                        )} */}
                        </Paper>
                    </Grid>
                ))}
            </Grid>
            <Dialog
                open={canViewRejectedTags && openFileId === file?.id}
                onClose={() => setOpenFileId(null)}
                aria-labelledby={titleId}
                maxWidth="sm"
                fullWidth
            >
                <DialogTitle id={titleId}>{t("projectCsv.rejected_tags")}</DialogTitle>
                <DialogContent dividers>
                    <List disablePadding>
                        {rejectedTags.map(({ tag, reason }, index) => (
                            <ListItem key={`${tag}-${index}`} divider={index < rejectedTags.length - 1}>
                                <ListItemText
                                    primary={tag}
                                    secondary={reason}
                                    sx={{ overflowWrap: "anywhere" }}
                                />
                            </ListItem>
                        ))}
                    </List>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setOpenFileId(null)}>{t("common.close")}</Button>
                </DialogActions>
            </Dialog>
        </>
    );
};

export default SummaryItems;