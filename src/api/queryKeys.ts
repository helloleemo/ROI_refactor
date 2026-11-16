export const projectReadinessKeys = {
    byId: (projectId: string) => {
        return ["project", projectId, "readiness"] as const;
    }
}

export const tagMappingKeys = {
    byProjectId: (projectId: string) => ["project", projectId, "tag-mapping"] as const,
}

export const mAndVBaselineKeys = {
    byProjectId: (projectId: string) => ["project", projectId, "m-and-v-baseline"] as const,
}

export const uiTextsKeys = {
    nested: (locale: string, category?: string) =>
        [locale, category] as const,
}

export const equipmentDataKeys = {
    unit: (unit_category: string) =>
        ["unit", unit_category] as const,
}

export const projectKeys = {
    byId: (projectId: string) => {
        return ["project", projectId] as const;
    }
}
