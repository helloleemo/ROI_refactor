import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import PercentRoundedIcon from "@mui/icons-material/PercentRounded";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import {
    Alert,
    Box,
    Button,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Paper,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useId, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AssessmentItem, ControlLogicItems } from "@/api/types/simulationDiagnostics";
import InstructionInfo from "@/components/InstructionInfo";

type ResultI18nPrefix = "simulationResultReport.moduleAResult" | "simulationResultReport.moduleBResult" | "simulationResultReport.moduleCResult";
type StatusI18nPrefix = Exclude<ResultI18nPrefix, "simulationResultReport.moduleAResult">;
const getAccentColor = (theme: Theme) =>
    theme.palette.mode === "dark" ? theme.palette.primary.light : theme.palette.primary.dark;
const getAccentTint = (theme: Theme) =>
    alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.16 : 0.08);

interface ResultDialogProps {
    open: boolean;
    onClose: () => void;
    title: string;
    moduleName: string;
    i18nPrefix: ResultI18nPrefix;
    headerLabel?: string;
    notice?: ReactNode;
    result?: {
        savedEnergy: number;
        savingsRate: number;
    } & (
        | { kind: "summary" }
        | {
            kind: "detailed";
            assessments: { key: string; title: string; icon: ReactNode; items: AssessmentItem[]; hideEmptyDescription?: boolean }[];
            controlLogic: ControlLogicItems;
        }
    );
}

export const ModuleResultStatusNotice = ({ status, message, i18nPrefix }: {
    status: string;
    message: string | null;
    i18nPrefix: StatusI18nPrefix;
}) => {
    const { t } = useTranslation();

    if (status === "normal") {
        return message ? <Alert severity="info">{message}</Alert> : null;
    }

    return (
        <Alert severity="warning">
            {t(`${i18nPrefix}.statusNotice`, { status })}
            {message && <Typography variant="body2" sx={{ mt: 0.5 }}>{message}</Typography>}
        </Alert>
    );
};

const SectionHeading = ({ title, icon, subtitle }: { title: string; icon: ReactNode; subtitle?: string }) => (
    <Box
        sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.5,
            px: { xs: 2, sm: 2.5 },
            py: 1.75,
            borderBottom: "1px solid",
            borderColor: "divider",
        }}
    >
        <Box
            aria-hidden="true"
            sx={{
                display: "grid",
                placeItems: "center",
                width: 40,
                height: 40,
                flexShrink: 0,
                borderRadius: 1.5,
                color: getAccentColor,
                bgcolor: getAccentTint,
            }}
        >
            {icon}
        </Box>
        <Box sx={{ minWidth: 0 }}>
            <Typography component="h3" sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.45, overflowWrap: "anywhere" }}>
                {title}
            </Typography>
            {subtitle && (
                <Typography variant="body2" sx={{ mt: 0.4, color: "grey.600", lineHeight: 1.5, overflowWrap: "anywhere" }}>
                    {subtitle}
                </Typography>
            )}
        </Box>
    </Box>
);

const ResultAssessmentTable = ({ title, icon, items, i18nPrefix, hideEmptyDescription = false }: {
    title: string;
    icon: ReactNode;
    items: AssessmentItem[];
    i18nPrefix: ResultI18nPrefix;
    hideEmptyDescription?: boolean;
}) => {
    const { t } = useTranslation();
    const hasDescription = !hideEmptyDescription || items.some((item) => Boolean(item.description?.trim()));

    return (
        <Paper component="section" variant="outlined" sx={{ minWidth: 0, borderRadius: 2.5, overflow: "hidden", boxShadow: "none" }}>
            <SectionHeading title={title} icon={icon} />
            {items.length === 0 ? (
                <Box sx={{ p: 2 }}><Alert severity="info">{t("common.no_data")}</Alert></Box>
            ) : (
                <>
                    <TableContainer
                        role="region"
                        aria-label={title}
                        tabIndex={0}
                        sx={{
                            display: { xs: "none", md: "block" },
                            "&:focus-visible": { outline: "2px solid", outlineColor: getAccentColor, outlineOffset: -2 },
                        }}
                    >
                        <Table
                            size="small"
                            sx={{
                                minWidth: hasDescription ? 720 : 560,
                                "& .MuiTableCell-root": { px: 2.5, py: 1.5, borderColor: "divider", fontSize: 13 },
                                "& .MuiTableCell-head": {
                                    color: "grey.600",
                                    fontWeight: 700,
                                    bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.06 : 0.035),
                                },
                                "& .MuiTableRow-root:last-child .MuiTableCell-body": { borderBottom: 0 },
                            }}
                        >
                            <caption style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{title}</caption>
                            <TableHead>
                                <TableRow>
                                    <TableCell scope="col" sx={{ width: hasDescription ? "24%" : "40%" }}>{t(`${i18nPrefix}.metric`)}</TableCell>
                                    <TableCell scope="col" sx={{ width: hasDescription ? "18%" : "30%" }}>{t(`${i18nPrefix}.baseline`)}</TableCell>
                                    <TableCell scope="col" sx={{ width: hasDescription ? "18%" : "30%" }}>{t(`${i18nPrefix}.optimized`)}</TableCell>
                                    {hasDescription && <TableCell scope="col" sx={{ width: "40%" }}>{t(`${i18nPrefix}.description`)}</TableCell>}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {items.map((item) => (
                                    <TableRow key={item.metric_key} hover>
                                        <TableCell component="th" scope="row" sx={{ fontWeight: 600, overflowWrap: "anywhere" }}>
                                            {item.metric_name}
                                        </TableCell>
                                        <TableCell sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{item.baseline_display}</TableCell>
                                        <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: getAccentColor }}>
                                            {item.optimized_display}
                                        </TableCell>
                                        {hasDescription && <TableCell sx={{ color: "grey.600", lineHeight: 1.65, overflowWrap: "anywhere" }}>{item.description}</TableCell>}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <Box
                        component="ul"
                        sx={{ display: { xs: "grid", md: "none" }, gap: 1.25, listStyle: "none", m: 0, p: 1.5 }}
                    >
                        {items.map((item) => (
                            <Box component="li" key={item.metric_key} sx={{ minWidth: 0, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 1.5 }}>
                                <Typography sx={{ fontSize: 14, fontWeight: 700, overflowWrap: "anywhere" }}>{item.metric_name}</Typography>
                                <Box
                                    component="dl"
                                    sx={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 1.5, m: 0, mt: 1.5 }}
                                >
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography component="dt" sx={{ color: "grey.600", fontSize: 12, mb: 0.5 }}>{t(`${i18nPrefix}.baseline`)}</Typography>
                                        <Typography component="dd" sx={{ m: 0, fontSize: 13, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
                                            {item.baseline_display}
                                        </Typography>
                                    </Box>
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography component="dt" sx={{ color: "grey.600", fontSize: 12, mb: 0.5 }}>{t(`${i18nPrefix}.optimized`)}</Typography>
                                        <Typography component="dd" sx={{ m: 0, fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: getAccentColor, overflowWrap: "anywhere" }}>
                                            {item.optimized_display}
                                        </Typography>
                                    </Box>
                                </Box>
                                {(!hideEmptyDescription || item.description?.trim()) && (
                                    <Typography variant="body2" sx={{ mt: 1.25, color: "grey.600", lineHeight: 1.6, overflowWrap: "anywhere" }}>
                                        {item.description}
                                    </Typography>
                                )}
                            </Box>
                        ))}
                    </Box>
                </>
            )}
        </Paper>
    );
};

const ControlLogicEntry = ({ item, depth = 0 }: {
    item: ControlLogicItems["items"][number];
    depth?: number;
}) => (
    <Box
        component="li"
        sx={depth === 0 ? {
            minWidth: 0,
            p: { xs: 1.5, sm: 2 },
            border: "1px solid",
            borderColor: "divider",
            borderRadius: 2,
            bgcolor: "background.paper",
        } : { minWidth: 0 }}
    >
        <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1.5 }}>
            {depth === 0 && (
                <Box
                    component="span"
                    sx={{
                        display: "grid",
                        placeItems: "center",
                        width: 32,
                        height: 32,
                        flexShrink: 0,
                        borderRadius: 1.25,
                        color: getAccentColor,
                        bgcolor: getAccentTint,
                        fontSize: 13,
                        fontWeight: 700,
                    }}
                >
                    {item.index != null ? item.index : <TuneRoundedIcon aria-hidden="true" sx={{ fontSize: 18 }} />}
                </Box>
            )}
            <Box sx={{ minWidth: 0, flex: 1 }}>
                <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1, minHeight: 32 }}>
                    <Typography sx={{ fontSize: 14, fontWeight: 700, lineHeight: 1.5, overflowWrap: "anywhere" }}>
                        {depth > 0 && item.index != null ? `${item.index}. ` : ""}{item.name}
                    </Typography>
                    <Chip label={item.status} size="small" variant="outlined" sx={{ height: 23, fontSize: 11, fontWeight: 600 }} />
                </Box>
                {item.details && item.details.length > 0 && (
                    <Box component="ul" sx={{ m: 0, mt: 0.75, pl: 2.25, color: "grey.600", "& li::marker": { color: getAccentColor } }}>
                        {item.details.map((detail, index) => (
                            <Typography component="li" variant="body2" key={index} sx={{ mb: 0.5, lineHeight: 1.75, overflowWrap: "anywhere" }}>
                                {detail}
                            </Typography>
                        ))}
                    </Box>
                )}
                {item.sub_items && item.sub_items.length > 0 && (
                    <Box
                        component="ul"
                        sx={{ display: "grid", gap: 1.25, listStyle: "none", m: 0, mt: 1, pl: 1.75, borderLeft: "2px solid", borderColor: getAccentTint }}
                    >
                        {item.sub_items.map((subItem, index) => <ControlLogicEntry key={index} item={subItem} depth={depth + 1} />)}
                    </Box>
                )}
            </Box>
        </Box>
    </Box>
);

export const ModuleResultDialog = ({ open, onClose, title, moduleName, i18nPrefix, headerLabel, notice, result }: ResultDialogProps) => {
    const { t, i18n } = useTranslation();
    const titleId = useId();
    const formatter = new Intl.NumberFormat(i18n.resolvedLanguage, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const metrics = result ? [
        { key: "savedEnergy", value: result.savedEnergy, unit: "kWh", icon: <BoltRoundedIcon /> },
        { key: "savingsRate", value: result.savingsRate, unit: "%", icon: <PercentRoundedIcon /> },
    ] : [];

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="lg"
            fullWidth
            scroll="paper"
            aria-labelledby={`${titleId} ${titleId}-type`}
            slotProps={{
                paper: {
                    sx: {
                        borderRadius: { xs: 2, sm: 3 },
                        m: { xs: 2, sm: 4 },
                        width: { xs: "calc(100% - 32px)", sm: "calc(100% - 64px)" },
                        maxHeight: { xs: "calc(100% - 32px)", sm: "calc(100% - 64px)" },
                        overflow: "hidden",
                    },
                },
            }}
        >
            <DialogTitle component="div" sx={{ display: "flex", alignItems: "flex-start", gap: 1.5, px: { xs: 2, sm: 3 }, py: 2.5, flexShrink: 0 }}>
                <Box
                    aria-hidden="true"
                    sx={{ display: "grid", placeItems: "center", width: 46, height: 46, flexShrink: 0, borderRadius: 2, color: getAccentColor, bgcolor: getAccentTint }}
                >
                    <AssessmentOutlinedIcon />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography id={`${titleId}-type`} sx={{ color: getAccentColor, fontSize: 12, fontWeight: 700, letterSpacing: "0.05em" }}>
                        {title}
                    </Typography>
                    <Typography id={titleId} component="h2" sx={{ mt: 0.25, fontSize: { xs: 17, sm: 20 }, fontWeight: 700, lineHeight: 1.4, overflowWrap: "anywhere" }}>
                        {moduleName}
                    </Typography>
                    {headerLabel && (
                        <Chip
                            icon={<TuneRoundedIcon />}
                            label={headerLabel}
                            size="small"
                            sx={{
                                mt: 1,
                                maxWidth: "100%",
                                height: "auto",
                                minHeight: 26,
                                bgcolor: getAccentTint,
                                color: getAccentColor,
                                "& .MuiChip-icon": { color: "inherit", fontSize: 16 },
                                "& .MuiChip-label": { display: "block", whiteSpace: "normal", py: 0.5, overflowWrap: "anywhere" },
                            }}
                        />
                    )}
                </Box>
                <IconButton
                    onClick={onClose}
                    aria-label={t("common.close")}
                    size="small"
                    sx={{
                        width: 40,
                        height: 40,
                        flexShrink: 0,
                        color: "grey.600",
                        "&.Mui-focusVisible": { outline: "2px solid", outlineColor: getAccentColor, outlineOffset: 2 },
                    }}
                >
                    <CloseRoundedIcon fontSize="small" />
                </IconButton>
            </DialogTitle>
            <DialogContent
                dividers
                sx={{
                    px: { xs: 2, sm: 3 },
                    py: { xs: 2, sm: 3 },
                    bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.04 : 0.025),
                }}
            >
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                    {notice}
                    {result && (
                        <>
                            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 2 }}>
                                {metrics.map((metric) => (
                                    <Paper
                                        key={metric.key}
                                        variant="outlined"
                                        sx={(theme) => ({
                                            minWidth: 0,
                                            p: 2,
                                            borderRadius: 2.5,
                                            boxShadow: "none",
                                            background: `linear-gradient(135deg, ${alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.15 : 0.07)}, ${theme.palette.background.paper} 75%)`,
                                        })}
                                    >
                                        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
                                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                                <Typography variant="body2" sx={{ color: "grey.600", fontWeight: 600, overflowWrap: "anywhere" }}>
                                                    {t(`${i18nPrefix}.${metric.key}`)}
                                                </Typography>
                                                <InstructionInfo title={t("simulationResultReport.moduleAResult.savingsScopeInfo")} size={16} padding={0.5} />
                                            </Box>
                                            <Box
                                                aria-hidden="true"
                                                sx={{ display: "grid", placeItems: "center", width: 36, height: 36, flexShrink: 0, borderRadius: 1.5, color: getAccentColor, bgcolor: getAccentTint }}
                                            >
                                                {metric.icon}
                                            </Box>
                                        </Box>
                                        <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 0.75, mt: 1 }}>
                                            <Typography sx={{ fontSize: { xs: 26, sm: 30 }, fontWeight: 700, lineHeight: 1.2, fontVariantNumeric: "tabular-nums", overflowWrap: "anywhere" }}>
                                                {formatter.format(metric.value)}
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: "grey.600", fontWeight: 600 }}>{metric.unit}</Typography>
                                        </Box>
                                    </Paper>
                                ))}
                            </Box>
                            {result.kind === "detailed" && (
                                <>
                                    {result.assessments.map((assessment) => (
                                        <ResultAssessmentTable
                                            key={assessment.key}
                                            title={assessment.title}
                                            icon={assessment.icon}
                                            items={assessment.items}
                                            i18nPrefix={i18nPrefix}
                                            hideEmptyDescription={assessment.hideEmptyDescription}
                                        />
                                    ))}
                                    <Paper component="section" variant="outlined" sx={{ minWidth: 0, borderRadius: 2.5, overflow: "hidden", boxShadow: "none" }}>
                                        <SectionHeading title={t(`${i18nPrefix}.controlLogic`)} subtitle={result.controlLogic.title} icon={<AccountTreeOutlinedIcon />} />
                                        <Box sx={{ p: { xs: 1.5, sm: 2 } }}>
                                            {result.controlLogic.items.length === 0 ? <Alert severity="info">{t("common.no_data")}</Alert> : (
                                                <Box component="ul" sx={{ display: "grid", gap: 1.25, m: 0, p: 0, listStyle: "none" }}>
                                                    {result.controlLogic.items.map((item, index) => <ControlLogicEntry key={index} item={item} />)}
                                                </Box>
                                            )}
                                            {result.controlLogic.notes.length > 0 && (
                                                <Box
                                                    sx={{
                                                        display: "flex",
                                                        alignItems: "flex-start",
                                                        gap: 1.25,
                                                        p: 1.75,
                                                        mt: 2,
                                                        borderRadius: 1.5,
                                                        bgcolor: getAccentTint,
                                                    }}
                                                >
                                                    <InfoOutlinedIcon aria-hidden="true" sx={{ color: getAccentColor, fontSize: 20, mt: 0.2, flexShrink: 0 }} />
                                                    <Box sx={{ minWidth: 0 }}>
                                                        <Typography variant="subtitle2" sx={{ mb: 0.5, fontWeight: 700 }}>{t(`${i18nPrefix}.notes`)}</Typography>
                                                        {result.controlLogic.notes.map((note, index) => (
                                                            <Typography key={index} variant="body2" sx={{ color: "grey.600", lineHeight: 1.75, overflowWrap: "anywhere" }}>
                                                                {note}
                                                            </Typography>
                                                        ))}
                                                    </Box>
                                                </Box>
                                            )}
                                        </Box>
                                    </Paper>
                                </>
                            )}
                        </>
                    )}
                </Box>
            </DialogContent>
            <DialogActions sx={{ px: { xs: 2, sm: 3 }, py: 2 }}>
                <Button variant="contained" onClick={onClose}>{t("common.close")}</Button>
            </DialogActions>
        </Dialog>
    );
};
