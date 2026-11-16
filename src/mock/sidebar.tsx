import { type ReactNode } from "react";
import { SidebarStepIcon } from "@/components/layout/SidebarStepIcon";
import {
    N36x36WidgetsCustomLine as CustomLine,
    N36x36FirstMeunOverview as Overview,
} from "../components/icons";

import PATHS from "@/routes/paths";
import type { MAndVBaseline } from "@/api/types/mAndVBaseline";
import type { ProjectReadinessResponse } from "@/api/types/project";
import type { TagMapping } from "@/api/types/tagMapping";
import { hasModelResults, hasUploadedCsv, isDataCleaningCompleted, isDataQualityReportCompleted } from "@/utils/readiness";

export type MenuCompletion =
    | {
        source: "tagMapping";
        check: (tagMapping: TagMapping) => boolean;
    }
    | {
        source: "baseline";
        check: (baseline: MAndVBaseline) => boolean;
    }
    | {
        source: "readiness";
        check: (readiness: ProjectReadinessResponse) => boolean;
    };

export type MenuItemProps = {
    key: string;
    label: string;
    icon: ReactNode;
    route?: string;
    children?: MenuItemProps[];
    disabled?: boolean;
    step?: number;
    completion?: MenuCompletion;
};

export const MenuItem: MenuItemProps[] = [
    {
        key: "sidebarMenu.overview.label",
        label: "總攬",
        icon: <Overview width={30} height={30} />,
        children: [
            // {
            //     key: "sidebarMenu.overview.overview-kpi",
            //     label: "KPI總覽",
            //     icon: <CustomLine width={20} height={20} />,
            //     route: `${PATHS.overview}/${PATHS.kpiOverview}`,
            //     disabled: true,

            // },
            {
                key: "sidebarMenu.overview.project-settings",
                label: "專案設定",
                icon: <CustomLine width={20} height={20} />,
                route: `${PATHS.overview}/${PATHS.projectSettings}`,
            }
        ],
    },
    {
        key: "sidebarMenu.equipment-management.label",
        label: "設備管理",
        icon: <CustomLine width={30} height={30} />,
        children: [
            {
                key: "sidebarMenu.equipment-management.equipment-list",
                label: "設備列表",
                icon: <CustomLine width={20} height={20} />,
                route: `${PATHS.equipmentManagement}/${PATHS.equipmentList}`,
            },
            {
                key: "sidebarMenu.equipment-management.water-system-diagram",
                label: "水路系統圖",
                icon: <CustomLine width={20} height={20} />,
                route: `${PATHS.equipmentManagement}/${PATHS.mapping}`,
                // disabled: true,

            }
        ],
    },
    {
        key: "sidebarMenu.energy-simulation.label",
        label: "節能模擬",
        icon: <CustomLine width={30} height={30} />,
        // disabled: true,
        children: [
            // {
            //     key: "sidebarMenu.energy-simulation.overview-data-cleaning",
            //     label: "總攬",
            //     icon: <CustomLine width={20} height={20} />,
            //     route: PATHS.energySavingOverview,
            //     disabled: true,

            // },
            {
                key: "sidebarMenu.energy-simulation.csv-project",
                label: "專案CSV",
                icon: <SidebarStepIcon step={1} />,
                step: 1,
                completion: { source: "tagMapping", check: hasUploadedCsv },
                route: `${PATHS.energySavingOverview}/${PATHS.projectCsv}`,
            },
            {
                key: "sidebarMenu.energy-simulation.energy-simulation-settings",
                label: "數據清洗",
                completion: { source: "tagMapping", check: isDataCleaningCompleted },
                icon: <SidebarStepIcon step={2} />,
                step: 2,

                route: `${PATHS.energySavingOverview}/${PATHS.dataCleaning}`,
            },
            {
                key: "sidebarMenu.energy-simulation.data-quality-and-steady-state-report",
                label: "資料品質與穩態篩選報告",
                completion: { source: "tagMapping", check: isDataQualityReportCompleted },
                icon: <SidebarStepIcon step={3} />,
                step: 3,
                route: `${PATHS.energySavingOverview}/${PATHS.dataQualityAndSteadyStateReport}`,
            },
            {
                key: "sidebarMenu.energy-simulation.energy-simulation-results",
                label: "M&V基準線",
                completion: { source: "baseline", check: hasModelResults },
                icon: <SidebarStepIcon step={4} />,
                step: 4,
                route: `${PATHS.energySavingOverview}/${PATHS.mAndVBaseline}`,
                // disabled: true,
            },
            {
                key: "sidebarMenu.energy-simulation.energy-simulation-report",
                label: "模擬報告",
                completion: {
                    source: "readiness",
                    check: (readiness) => Boolean(readiness.tabs.tab5?.is_completed),
                },
                icon: <SidebarStepIcon step={5} />,
                step: 5,
                route: `${PATHS.energySavingOverview}/${PATHS.simulationResultReport}`,
                // disabled: true,

            }
        ],
    },
    // {
    //     key: "sidebarMenu.modelManagement.label",
    //     label: "模型管理",
    //     icon: <SiteManagement width={30} height={30} />,
    //     disabled: true,

    //     children: [
    //         {
    //             key: "sidebarMenu.modelManagement.csv-list",
    //             label: "CSV列表",
    //             route: `${PATHS.model}/${PATHS.csvList}`,
    //             icon: <CustomLine width={20} height={20} />,
    //         },
    //         {
    //             key: "sidebarMenu.modelManagement.model-list",
    //             label: "模型列表",
    //             route: `${PATHS.model}/${PATHS.modelList}`,
    //             icon: <CustomLine width={20} height={20} />,
    //         }
    //     ],
    // },
    // {
    //     key: "sidebarMenu.optimization.label",
    //     label: "最佳化策略",
    //     icon: <DocManagement width={26} height={26} />,
    //     disabled: true,

    //     children: [
    //         {
    //             key: "sidebarMenu.optimization.optimization-strategies-list",
    //             label: "最佳化策略列表",
    //             route: `${PATHS.optimization}/${PATHS.optimizationStrategiesList}`,
    //             icon: <CustomLine width={20} height={20} />,
    //         },
    //         {
    //             key: "sidebarMenu.optimization.add-optimization-strategies",
    //             label: "新增最佳化策略",
    //             route: `${PATHS.optimization}/${PATHS.addOptimizationStrategies}`,
    //             icon: <CustomLine width={20} height={20} />,
    //         },
    //     ],
    // },
];

export const firstLevelItems = MenuItem.map((item) => ({
    key: item.key,
    label: item.label,
    icon: item.icon,
}));

export const secondLevelMenuMap: Record<string, MenuItemProps[]> = {
    overview: MenuItem.filter((item) => item.key === "sidebarMenu.overview.label"),
    modelManagement: MenuItem.filter((item) => item.key === "sidebarMenu.modelManagement.label"),
    optimization: MenuItem.filter((item) => item.key === "sidebarMenu.optimization.label"),
};

// export const secondLevelMenuMap: Record<string, SecondLevelMenuItem[]> = {
//     overview: [
//         {
//             key: "overview-kpi",
//             label: "KPI總覽",
//             icon: <CustomLine width={20} height={20} />,
//         },
//         {
//             key: "overview-reporting",
//             label: "報表中心",
//             icon: <CustomLine width={20} height={20} />,
//             children: [
//                 { key: "overview-daily", label: "每日日報" },
//                 { key: "overview-monthly", label: "每月彙整" },
//             ],
//         },
//     ],
//     modelManagement: [
//         {
//             key: "model-management-list",
//             label: "模型管理",
//             icon: <CustomLine width={20} height={20} />,
//             children: [
//                 { key: "model-list", label: "模型列表", route: `${PATHS.model}/${PATHS.modelList}` },
//                 { key: "csv-list", label: "CSV列表", route: `${PATHS.model}/${PATHS.csvList}` },
//                 // { key: "model-log", label: "模型紀錄" },
//             ],
//         },
//         // {
//         //     key: "training-tasks",
//         //     label: "訓練任務",
//         //     icon: <CustomLine width={20} height={20} />,
//         // },
//     ],
//     optimization: [
//         {
//             key: "optimization-strategies",
//             label: "策略清單",
//             icon: <CustomLine width={20} height={20} />,
//             children: [
//                 { key: "strategy-macc", label: "MACC策略" },
//                 { key: "strategy-mv", label: "M&V分析" },
//             ],
//         },
//         {
//             key: "optimization-simulator",
//             label: "模擬器",
//             icon: <CustomLine width={20} height={20} />,
//         },
//     ],
// };
