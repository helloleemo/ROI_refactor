import type { CommonIdType } from "../types/shared";


export interface ProjectCreateRequest {
    name: string;
    description: string;
}

export interface ProjectListItem {
    id: CommonIdType;
    name: string;
    description: string;
    status: number;
    created_at: string;
    updated_at: string;
}

export interface ProjectInfo {
    id: CommonIdType;
    name: string;
    description: string;
    status: number;
    created_at: string;
    updated_at: string;
}

export interface ProjectUpdateRequest {
    name: string;
    description: string;
    status: number;
}

export interface ProjectDuplicateRequest {
    project_id: CommonIdType;
    name: string;
    description: string;
}

export interface ProjectReadinessResponse {

    project_id: CommonIdType,
    all_completed: boolean,
    tabs: Record<string, tabTypes>
}

type tabTypes = {
    tab_id: CommonIdType,
    key: string,
    name: string,
    is_completed: boolean,
    summary: string,
    details: Record<string, any>
}