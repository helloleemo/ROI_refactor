import type { ReactNode } from "react";
import { Box, Card, CardContent, Skeleton, Typography } from "@mui/material";
import InstructionInfo from "./InstructionInfo";
import { cardInfo } from "@/pages/EnergySavingSimulation/MAndVBaseLine/helpers/cardInfo";
import { useTranslation } from "react-i18next";

export interface MetricItem {
    key: string;
    label: ReactNode;
    value: number | null | undefined;
    unit?: string;
    formatOptions?: Intl.NumberFormatOptions;
    footer?: ReactNode;
}

interface MetricInfoValues {
    avg_load_rt?: number | null;
    sys_design_rt?: number | null;
    sys_design_chw_dt?: number | null;
    sys_design_cw_dt?: number | null;
}

interface MetricCardsProps {
    items: MetricItem[];
    locale?: string;
    loading?: boolean;
    startIndex?: number;
    columns?: number;
    infoValues?: MetricInfoValues;
}

const MetricCards = ({ items, locale, loading = false, startIndex = 0, columns = 3, infoValues }: MetricCardsProps) => {
    const { t } = useTranslation();
    const formatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    const rthFormatter = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const kwRtFormatter = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
    const formatInfoValue = (value: number | null | undefined) =>
        value == null || !Number.isFinite(value) ? "-" : formatter.format(value);
    const infoParams = {
        avg_load_rt: formatInfoValue(infoValues?.avg_load_rt),
        sys_design_rt: formatInfoValue(infoValues?.sys_design_rt),
        sys_design_chw_dt: formatInfoValue(infoValues?.sys_design_chw_dt),
        sys_design_cw_dt: formatInfoValue(infoValues?.sys_design_cw_dt),
    };
    const mappingInfo = (label: string) => {
        const info = cardInfo[label as keyof typeof cardInfo];
        // console.log(info);
        return info;
    }

    const exception = ["sys_design_chw_dt", "sys_design_cw_dt"]

    const formatMetricValue = (item: MetricItem): string => {
        const { value, key, formatOptions } = item;

        if (value == null || !Number.isFinite(value)) {
            return "-";
        }

        if (formatOptions) {
            return new Intl.NumberFormat(locale, formatOptions).format(value);
        }

        if (key === "total_rth") {
            return rthFormatter.format(value);
        }

        if (key === "avg_kw_rt") {
            return kwRtFormatter.format(value);
        }
        // if (key === "sys_is_enabled") {

        // }

        return formatter.format(value);
    };

    return (
        <Box aria-busy={loading} sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", lg: `repeat(${columns}, minmax(0, 1fr))` }, gap: 2 }}>
            {items.map((item, index) => {
                const info = mappingInfo(item.key);
                // const getSysDesignChwDtValue = () => {
                //     const sys_design_chw_dt_value = items.find((item) => item.key === "sys_design_chw_dt")?.value;
                //     const avg_chw_dt_value = items.find((item) => item.key === "avg_chw_dt")?.value;
                //     const delta = (sys_design_chw_dt_value ?? 0) - (avg_chw_dt_value ?? 0);

                //     // console.log("delta", delta)
                //     return delta.toFixed(1);
                // }
                // const getSysDesignCwDtValue = () => {
                //     const sys_design_cw_dt_value = items.find((item) => item.key === "sys_design_cw_dt")?.value;
                //     const avg_cw_dt_value = items.find((item) => item.key === "avg_cw_dt")?.value;
                //     const delta = (sys_design_cw_dt_value ?? 0) - (avg_cw_dt_value ?? 0);

                //     // console.log("delta", delta)
                //     return delta.toFixed(1);
                // }

                if (!exception.includes(item.key)) {
                    return (
                        <Card
                            key={item.key}
                            variant="outlined"
                            sx={{
                                height: "100%",
                                minWidth: 0,
                                borderRadius: 2,
                                boxShadow: "none",
                                animation: "metricReveal 300ms ease-out both",
                                animationDelay: `${(startIndex + index) * 60}ms`,
                                "@keyframes metricReveal": {
                                    from: { opacity: 0, transform: "translateY(12px)" },
                                    to: { opacity: 1, transform: "translateY(0)" },
                                },
                                "@media (prefers-reduced-motion: reduce)": { animation: "none" },
                            }}
                        >
                            <CardContent sx={{ px: 2, pt: 2, pb: 1 }}>
                                <Box sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 1,
                                }}>
                                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0, overflowWrap: "anywhere" }}>
                                        {item.label}
                                    </Typography>
                                    {info && !exception.includes(item.key) && (
                                        <>
                                            <InstructionInfo title={t(info, infoParams)} size={14} padding={0.5} />
                                        </>
                                    )}


                                </Box>
                                <Box sx={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 1 }}>
                                    <Typography
                                        variant="h5"
                                        sx={{ fontWeight: 600, overflowWrap: "anywhere" }}
                                    >
                                        {loading ? (
                                            <Skeleton
                                                aria-hidden="true"
                                                variant="text"
                                                width={80}
                                                sx={{
                                                    "@media (prefers-reduced-motion: reduce)": {
                                                        animation: "none",
                                                    },
                                                }}
                                            />
                                        ) : (
                                            formatMetricValue(item)
                                        )}
                                    </Typography>
                                    {
                                        item.unit &&
                                        <Typography variant="body2" color="text.secondary">{item.unit}</Typography>
                                    }
                                    {/*
                                    {item.key === "avg_chw_dt" && !loading && (
                                        <Chip
                                            sx={{
                                                height: 24,
                                                backgroundColor: "grey.100"

                                            }}
                                            label={`${getSysDesignChwDtValue()} °C`}
                                        />
                                    )}
                                    {item.key === "avg_cw_dt" && !loading && (
                                        <Chip
                                            sx={{
                                                height: 24,
                                                backgroundColor: "grey.100"

                                            }}
                                            label={`${getSysDesignCwDtValue()} °C`}
                                        />
                                    )}
                                     {
                                        item.key === "sys_savings_pct" && !loading && (
                                            <Chip
                                                sx={{
                                                    height: 24,
                                                }}
                                                label={`${item.value} %`}
                                            />
                                        )
                                    }
                                    {
                                        item.key === "diff_kw_per_rt" && !loading && (
                                            <Chip
                                                sx={{
                                                    height: 24,
                                                }}
                                                label={`${item.value} kW/RT`}
                                            />
                                        )
                                    } */}
                                </Box>
                                {!loading && item.footer != null && <Box sx={{ mt: 1 }}>{item.footer}</Box>}
                            </CardContent>
                        </Card>
                    )
                }
            })}
        </Box>
    );
};

export default MetricCards;