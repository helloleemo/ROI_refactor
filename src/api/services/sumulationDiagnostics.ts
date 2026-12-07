import { API_ENDPOINTS, GET, POST } from "../base"
import type {
    ExportDiagnosticsResponse, FullPlantResponse, SimulationModuleARequest,
    SimulationModuleBRequest, SimulationModuleBResponse, SimulationModuleCRequest, SimulationModuleCResponse, SimulationModuleDResponse, SimulationModuleResponse
} from "../types/simulationDiagnostics"


export const simulationDiagnosticsService = {
    exportDiagnostics: async () => {
        return GET<ExportDiagnosticsResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.EXPORT_DIAGNOSTICS
        })
    },
    moduleA: async (body: SimulationModuleARequest) => {
        return POST<SimulationModuleResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.MODULE_A,
            body: body
        })
    },
    getModuleA: async () => {
        return GET<SimulationModuleResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.GET_MODULE_A
        })
    },
    moduleB: async (body: SimulationModuleBRequest) => {
        return POST<SimulationModuleBResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.MODULE_B,
            body: body
        })
    },
    getModuleB: async () => {
        return GET<SimulationModuleBResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.GET_MODULE_B
        })
    },
    moduleC: async (body: SimulationModuleCRequest) => {
        return POST<SimulationModuleCResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.MODULE_C,
            body: body
        })
    },
    getModuleC: async () => {
        return GET<SimulationModuleCResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.GET_MODULE_C
        })
    },
    moduleD: async () => {
        return GET<SimulationModuleDResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.MODULE_D
        })
    },
    // getModuleD: async () => {
    //     return GET<SimulationModuleDResponse>({
    //         endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.GET_MODULE_D
    //     })
    // },
    fullPlant: async () => {
        return POST<FullPlantResponse>({
            endpoint: API_ENDPOINTS.SIMULATION_AND_DIAGNOSTICS.FULL_PLANT
        })
    }

}