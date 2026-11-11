import ChecklistOutlinedIcon from "@mui/icons-material/ChecklistOutlined";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import ViewColumnOutlinedIcon from "@mui/icons-material/ViewColumnOutlined";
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

interface TemplateDialogProps {
    open: boolean;
    onClose: () => void;
}

const REQUIREMENT_GROUPS = [
    { key: "format", Icon: DescriptionOutlinedIcon, points: ["file_type", "unique_name"] },
    { key: "structure", Icon: ViewColumnOutlinedIcon, points: ["time_column", "tag_column", "minimum_rows"] },
    { key: "quality", Icon: FactCheckOutlinedIcon, points: ["time_format", "time_missing", "data_missing", "numeric_type"] },
] as const;

const REQUIREMENTS_PREFIX = "projectCsv.template_requirements";

const getAccentColor = (theme: Theme) =>
    theme.palette.mode === "dark" ? theme.palette.primary.light : theme.palette.primary.dark;

const TemplateDialog = ({ open, onClose }: TemplateDialogProps) => {
    const { t } = useTranslation();
    const titleId = useId();
    const requirementsId = useId();
    const exampleId = useId();

    const inlineComponents = {
        b: <Box component="strong" sx={{ color: "text.primary", fontWeight: 700 }} />,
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
    };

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
                    <TableChartOutlinedIcon />
                </Box>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography
                        component="span"
                        aria-hidden="true"
                        sx={{ display: "block", color: getAccentColor, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", lineHeight: 1.3 }}
                    >
                        CSV
                    </Typography>
                    <Typography id={titleId} component="h2" sx={{ mt: 0.25, fontSize: { xs: 17, sm: 19 }, fontWeight: 700, lineHeight: 1.35 }}>
                        {t("projectCsv.template_title")}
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
                <Box component="section" aria-labelledby={requirementsId}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                        <ChecklistOutlinedIcon aria-hidden="true" sx={{ color: getAccentColor, fontSize: 20 }} />
                        <Typography id={requirementsId} component="h3" sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4 }}>
                            {t("projectCsv.template_requirements_title")}
                        </Typography>
                    </Box>
                    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
                        {REQUIREMENT_GROUPS.map(({ key, Icon, points }) => (
                            <Box
                                key={key}
                                sx={{
                                    gridColumn: { xs: "auto", sm: key === "quality" ? "1 / -1" : "auto" },
                                    minWidth: 0,
                                    p: { xs: 1.5, sm: 2 },
                                    border: "1px solid",
                                    borderColor: "divider",
                                    borderRadius: 2,
                                    bgcolor: "background.paper",
                                }}
                            >
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.25 }}>
                                    <Box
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
                                        }}
                                    >
                                        <Icon sx={{ fontSize: 19 }} />
                                    </Box>
                                    <Typography component="h4" sx={{ color: "text.primary", fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}>
                                        {t(`${REQUIREMENTS_PREFIX}.${key}.title`)}
                                    </Typography>
                                </Box>
                                <Box
                                    component="ul"
                                    sx={{
                                        display: "grid",
                                        gridTemplateColumns: key === "quality"
                                            ? { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }
                                            : "minmax(0, 1fr)",
                                        columnGap: 3,
                                        rowGap: 1,
                                        m: 0,
                                        pl: 2.25,
                                        "& li::marker": { color: getAccentColor },
                                    }}
                                >
                                    {points.map((point) => (
                                        <Typography
                                            component="li"
                                            variant="body2"
                                            key={point}
                                            sx={{ minWidth: 0, color: "grey.600", lineHeight: 1.65, overflowWrap: "anywhere" }}
                                        >
                                            <Trans i18nKey={`${REQUIREMENTS_PREFIX}.${key}.${point}`} components={inlineComponents} />
                                        </Typography>
                                    ))}
                                </Box>
                            </Box>
                        ))}
                    </Box>
                </Box>

                <Box component="section" aria-labelledby={exampleId} sx={{ mt: 3 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                        <TableChartOutlinedIcon aria-hidden="true" sx={{ color: getAccentColor, fontSize: 20 }} />
                        <Typography id={exampleId} component="h3" sx={{ fontSize: 15, fontWeight: 700, lineHeight: 1.4 }}>
                            {t("projectCsv.template_example_title")}
                        </Typography>
                    </Box>
                    <Box sx={{ p: { xs: 1.5, sm: 2 }, border: "1px solid", borderColor: "divider", borderRadius: 2, bgcolor: "background.paper" }}>
                        <Box
                            component="img"
                            src="/template.png"
                            alt={t("projectCsv.template_image_alt")}
                            sx={{
                                display: "block",
                                width: "100%",
                                maxHeight: { xs: 180, sm: 260 },
                                objectFit: "contain",
                                bgcolor: "#fff",
                                borderRadius: 1,
                            }}
                        />
                        <Box
                            component="ol"
                            role="list"
                            sx={{
                                display: "grid",
                                gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "repeat(3, minmax(0, 1fr))" },
                                gap: 1.5,
                                m: 0,
                                mt: 2,
                                p: 0,
                                listStyle: "none",
                            }}
                        >
                            {[1, 2, 3].map((point) => (
                                <Box component="li" key={point} sx={{ display: "flex", alignItems: "flex-start", gap: 1, minWidth: 0 }}>
                                    <Box
                                        component="span"
                                        aria-hidden="true"
                                        sx={{
                                            display: "grid",
                                            placeItems: "center",
                                            width: 24,
                                            height: 24,
                                            flexShrink: 0,
                                            borderRadius: 1,
                                            color: getAccentColor,
                                            bgcolor: (theme) => alpha(theme.palette.primary.main, theme.palette.mode === "dark" ? 0.16 : 0.08),
                                            fontSize: 12,
                                            fontWeight: 700,
                                        }}
                                    >
                                        {point}
                                    </Box>
                                    <Typography variant="body2" sx={{ color: "grey.600", lineHeight: 1.6 }}>
                                        {t(`projectCsv.template_point_${point}`)}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>
                    </Box>
                </Box>
            </DialogContent>
        </Dialog>
    );
};

export default TemplateDialog;