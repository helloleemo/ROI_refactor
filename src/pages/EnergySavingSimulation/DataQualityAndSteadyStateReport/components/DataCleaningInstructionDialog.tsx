import AutoStoriesRoundedIcon from "@mui/icons-material/AutoStoriesRounded";
import CloseIcon from "@mui/icons-material/Close";
import {
    Box,
    Dialog,
    DialogContent,
    DialogTitle,
    IconButton,
    Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useId } from "react";
import { Trans, useTranslation } from "react-i18next";

interface DataCleaningInstructionDialogProps {
    open: boolean;
    onClose: () => void;
}

const RULE_KEYS = [
    "negative_delta_t",
    "standby_cooling",
    "abnormal_data",
    "extreme_values",
    "standby_energy",
    "heat_balance",
] as const;

const I18N_PREFIX = "data_quality_and_steady_state_report.instruction";

const getAccentColor = (theme: Theme) =>
    theme.palette.mode === "dark" ? theme.palette.primary.light : theme.palette.primary.dark;

const DataCleaningInstructionDialog = ({ open, onClose }: DataCleaningInstructionDialogProps) => {
    const { t } = useTranslation();
    const titleId = useId();

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            fullWidth
            aria-labelledby={titleId}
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
            <DialogTitle
                id={`${titleId}-container`}
                component="div"
                sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1.5,
                    px: { xs: 2, sm: 3 },
                    py: { xs: 2, sm: 2.5 },
                    flexShrink: 0,
                }}
            >
                <Box
                    aria-hidden="true"
                    sx={{
                        display: "grid",
                        placeItems: "center",
                        width: 44,
                        height: 44,
                        flexShrink: 0,
                        borderRadius: 2,
                        color: getAccentColor,
                        bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.18 : 0.09),
                    }}
                >
                    <AutoStoriesRoundedIcon />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                        component="span"
                        aria-hidden="true"
                        sx={{ display: "block", color: getAccentColor, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", lineHeight: 1.3 }}
                    >
                        IPMVP
                    </Typography>
                    <Typography id={titleId} component="h2" sx={{ mt: 0.25, fontSize: { xs: 17, sm: 19 }, fontWeight: 700, lineHeight: 1.35 }}>
                        {t(`${I18N_PREFIX}.title`)}
                    </Typography>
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
                    <CloseIcon fontSize="small" />
                </IconButton>
            </DialogTitle>
            <DialogContent
                dividers
                sx={{
                    p: { xs: 2, sm: 3 },
                    borderBottom: 0,
                    bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.05 : 0.025),
                }}
            >
                {/* <Box
                    sx={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 1.25,
                        p: { xs: 1.5, sm: 2 },
                        mb: 2,
                        border: "1px solid",
                        borderColor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.3 : 0.15),
                        borderRadius: 2,
                        bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.13 : 0.06),
                    }}
                >
                    <InfoOutlinedIcon aria-hidden="true" sx={{ color: getAccentColor, fontSize: 20, mt: 0.1, flexShrink: 0 }} />
                    <Typography id={introId} variant="body2" sx={{ color: "text.primary", fontWeight: 500, lineHeight: 1.65 }}>
                        {t(`${I18N_PREFIX}.intro`)}
                    </Typography>
                </Box> */}
                <Box
                    component="ol"
                    role="list"
                    sx={{
                        display: "grid",
                        gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" },
                        gap: { xs: 1.25, sm: 1.5 },
                        m: 0,
                        p: 0,
                        listStyle: "none",
                    }}
                >
                    {RULE_KEYS.map((key, index) => (
                        <Box
                            component="li"
                            key={key}
                            sx={{
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 1.5,
                                minWidth: 0,
                                p: { xs: 1.5, sm: 2 },
                                border: "1px solid",
                                borderColor: "divider",
                                borderRadius: 2,
                                bgcolor: "background.paper",
                            }}
                        >
                            <Box
                                component="span"
                                aria-hidden="true"
                                sx={{
                                    display: "grid",
                                    placeItems: "center",
                                    width: 32,
                                    height: 32,
                                    flexShrink: 0,
                                    borderRadius: 1.25,
                                    color: getAccentColor,
                                    bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.16 : 0.08),
                                    fontSize: 12,
                                    fontWeight: 700,
                                }}
                            >
                                {String(index + 1).padStart(2, "0")}
                            </Box>
                            <Box sx={{ minWidth: 0, pt: 0.5 }}>
                                <Typography component="h3" sx={{ mb: 0.75, color: "text.primary", fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}>
                                    {t(`${I18N_PREFIX}.rules.${key}.title`)}
                                </Typography>
                                <Typography component="p" variant="body2" sx={{ color: "grey.600", lineHeight: 1.65, overflowWrap: "anywhere" }}>
                                    <Trans
                                        i18nKey={`${I18N_PREFIX}.rules.${key}.description`}
                                        shouldUnescape
                                        components={{
                                            b: <Box component="strong" sx={{ color: "text.primary" }} />,
                                            code: (
                                                <Box
                                                    component="code"
                                                    sx={{
                                                        px: 0.5,
                                                        py: 0.15,
                                                        borderRadius: 0.5,
                                                        color: getAccentColor,
                                                        bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.16 : 0.07),
                                                        fontFamily: "ui-monospace, SFMono-Regular, Consolas, monospace",
                                                        fontSize: "0.9em",
                                                        boxDecorationBreak: "clone",
                                                    }}
                                                />
                                            ),
                                        }}
                                    />
                                </Typography>
                            </Box>
                        </Box>
                    ))}
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default DataCleaningInstructionDialog;
