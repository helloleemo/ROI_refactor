import { createBrowserRouter, Navigate } from "react-router-dom";
import { Box, Typography } from "@mui/material";
// import { ProjectCsvPage } from "../pages/EnergySavingSimulation/ProjectCsv/ProjectCsvPage";
import PATHS from "./paths"
import Index from "../pages/Index"
// import ModelManagement from "@/pages/Models/ModelManagement"
// import CsvList from "@/pages/Models/CsvList"
// import OptimizationListPage from "@/pages/Optimization/OptmizationStrategiesList/OptimizationListPage";
// import LanguageSettings from "@/pages/LanguageSettings/LanguageSettings";
import NoSidebarLayout from "@/components/layout/NoSidebarLayout";
// import MAndVBaseLinePage from "../pages/EnergySavingSimulation/MAndVBaseLine/MAndVBaseLinePage";

// 設備管理
// import EquipmentListPage from "@/pages/EquipmentManagement/EquipmentList/EquipmentListPage";
// import MappingDiagramPage from "@/pages/EquipmentManagement/MappingDiagram/MappingDiagramPage";
// import ProjectSettingsPage from "@/pages/overview/ProjectSettings/ProjectSettingsPage";
// import { DataCleaningPage } from "@/pages/EnergySavingSimulation/DataCleaning/DataCleaningPage";
// import DataQualityAndSteadyStateReportPage from "@/pages/EnergySavingSimulation/DataQualityAndSteadyStateReport/DataQualityAndSteadyStateReportPage";
// import { SimulationResultReportPage } from "@/pages/EnergySavingSimulation/SimulationResultReport/SimulationResultReportPage";

const PlaceholderPage = ({ title }: { title: string }) => (
  <Box sx={{ p: 3 }}>
    <Typography variant="h6">{title}</Typography>
  </Box>
);

export const router = createBrowserRouter([
  {
    path: "/:projectId?",
    element: <Index />,
    children: [
      {
        index: true,
        element: <Navigate to={`${PATHS.overview}/${PATHS.projectSettings}`} replace />
      },

      // overview
      // {
      //   path: `${PATHS.overview}/${PATHS.kpiOverview}`,
      //   element: <KpiOverview />
      // },
      {
        path: `${PATHS.overview}/${PATHS.projectSettings}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/overview/ProjectSettings/ProjectSettingsPage");
          return { Component };
        },
      },

      // 設備管理
      {
        path: `${PATHS.equipmentManagement}/${PATHS.equipmentList}`,
        lazy: async () => {
          const { default: Component } = await import(
            "@/pages/EquipmentManagement/EquipmentList/EquipmentListPage"
          );

          return { Component };
        },
      },
      {
        path: `${PATHS.equipmentManagement}/${PATHS.mapping}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/EquipmentManagement/MappingDiagram/MappingDiagramPage");
          return { Component };
        },
      },

      // 節能模擬
      {
        path: PATHS.energySavingOverview,
        element: <PlaceholderPage title="Energy Saving Overview" />
      },
      {
        path: `${PATHS.energySavingOverview}/${PATHS.projectCsv}`,
        lazy: async () => {
          const { ProjectCsvPage } = await import("../pages/EnergySavingSimulation/ProjectCsv/ProjectCsvPage");
          return { Component: ProjectCsvPage };
        },
      },
      {
        path: `${PATHS.energySavingOverview}/${PATHS.dataCleaning}`,
        lazy: async () => {
          const { DataCleaningPage } = await import("@/pages/EnergySavingSimulation/DataCleaning/DataCleaningPage");
          return { Component: DataCleaningPage };
        },
      },
      {
        path: `${PATHS.energySavingOverview}/${PATHS.dataQualityAndSteadyStateReport}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/EnergySavingSimulation/DataQualityAndSteadyStateReport/DataQualityAndSteadyStateReportPage");
          return { Component };
        },
      },
      {
        path: `${PATHS.energySavingOverview}/${PATHS.mAndVBaseline}`,
        lazy: async () => {
          const { default: Component } = await import("../pages/EnergySavingSimulation/MAndVBaseLine/MAndVBaseLinePage");
          return { Component };
        },
      },
      {
        path: `${PATHS.energySavingOverview}/${PATHS.simulationResultReport}`,
        lazy: async () => {
          const { SimulationResultReportPage } = await import("@/pages/EnergySavingSimulation/SimulationResultReport/SimulationResultReportPage");
          return { Component: SimulationResultReportPage };
        },
      },

      // 模型管理
      {
        path: `${PATHS.model}/${PATHS.modelList}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/Models/ModelManagement");
          return { Component };
        },
      },
      {
        path: `${PATHS.model}/${PATHS.csvList}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/Models/CsvList");
          return { Component };
        },
      },
      {
        path: PATHS.overview,
        element: <PlaceholderPage title="Overview" />
      },

      // 最佳化策略
      {
        path: `${PATHS.optimization}/${PATHS.optimizationStrategiesList}`,
        lazy: async () => {
          const { default: Component } = await import("@/pages/Optimization/OptmizationStrategiesList/OptimizationListPage");
          return { Component };
        },
      },
      {
        path: `${PATHS.optimization}/${PATHS.addOptimizationStrategies}`,
        element: <PlaceholderPage title="Add Optimization Strategy" />
      },
    ]
  },
  {
    path: `${PATHS.languageSettings}`,
    element: <NoSidebarLayout />,
    children: [
      {
        index: true,
        lazy: async () => {
          const { default: Component } = await import("@/pages/LanguageSettings/LanguageSettings");
          return { Component };
        },
      }
    ]
  }
])

export default router