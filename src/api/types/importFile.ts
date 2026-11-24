import type { CommonIdType, StatusTypes, DatasetType } from "./shared";

interface ImportFile {
    id: CommonIdType
    project_id: CommonIdType
    name: string
    file_name: string
    tags: string
    file_size: number
    row_count: number
    upload_type: DatasetType,
    status: StatusTypes
    remarks: string
    created_at: string
}

interface RejectedTagResponse {
    upload_id: CommonIdType,
    file_name?: string,
    total_tags?: number,
    accepted_count?: number,
    rejected?: {
        tag: string,
        reason: string
    }[]
}

export type { ImportFile, RejectedTagResponse };
