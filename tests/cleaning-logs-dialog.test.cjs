const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const i18next = require("i18next");
const typescript = require("typescript");

const root = path.resolve(__dirname, "..");

function loadSource(parts, mocks) {
    const filename = path.join(root, ...parts);
    const { outputText } = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
        compilerOptions: {
            module: typescript.ModuleKind.CommonJS,
            target: typescript.ScriptTarget.ES2020,
            jsx: typescript.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
        fileName: filename,
    });
    const mod = { exports: {} };
    new Function("require", "module", "exports", outputText)(
        (name) => Object.hasOwn(mocks, name) ? mocks[name] : require(name),
        mod,
        mod.exports,
    );
    return mod.exports;
}

function findElements(node, type) {
    if (Array.isArray(node)) return node.flatMap((child) => findElements(child, type));
    if (!React.isValidElement(node)) return [];
    return [
        ...(node.type === type ? [node] : []),
        ...findElements(node.props.children, type),
    ];
}

const i18n = i18next.createInstance();
i18n.init({
    resources: {
        "zh-TW": { translation: require("../public/locales/zh-TW.json") },
        "en-US": { translation: require("../public/locales/en-US.json") },
    },
    fallbackLng: "en-US",
    initAsync: false,
});

function createDialog() {
    let locale = "zh-TW";
    let projectId = 42;
    let pagination = { page: 0, pageSize: 25 };
    let queryOptions;
    let retries = 0;
    let closed = false;
    const calls = [];
    let result = {
        data: {
            total: 26,
            page: 1,
            page_size: 25,
            data: [{ time: "2026-01-01", reason: 1, code: "RT_NON_POSITIVE", label: "負載異常", rt: 0, system_kw: 10, kw_rt: 0 }],
        },
        isFetching: false,
        isError: false,
        isPlaceholderData: false,
        refetch: () => { retries += 1; },
    };
    const mui = Object.fromEntries(
        ["Alert", "Box", "Button", "Dialog", "DialogActions", "DialogContent", "DialogTitle"]
            .map((name) => [name, name]),
    );
    const Dialog = loadSource([
        "src", "pages", "EnergySavingSimulation", "DataQualityAndSteadyStateReport",
        "components", "CleaningLogsDialog.tsx",
    ], {
        "@mui/material": mui,
        "@mui/x-data-grid": { DataGrid: "DataGrid" },
        "@tanstack/react-query": {
            keepPreviousData: (data) => data,
            useQuery: (options) => { queryOptions = options; return result; },
        },
        react: {
            useId: () => "title-id",
            useState: () => [pagination, (value) => { pagination = value; }],
        },
        "react-i18next": {
            useTranslation: () => ({ t: i18n.getFixedT(locale), i18n: { resolvedLanguage: locale } }),
        },
        "@/api/services/tagMapping": {
            tagMappingService: { cleaningLogs: (...args) => { calls.push(args); } },
        },
        "@/contexts/LanguageContext": { useLanguage: () => ({ locale }) },
        "@/contexts/ProjectContext": { useProject: () => ({ currentProject: { id: projectId } }) },
    }).default;
    return {
        render: () => Dialog({ onClose: () => { closed = true; } }),
        options: () => queryOptions,
        setLocale: (value) => { locale = value; },
        setProjectId: (value) => { projectId = value; },
        setResult: (value) => { result = { ...result, ...value }; },
        calls,
        retries: () => retries,
        closed: () => closed,
    };
}

test("cleaning log service sends pagination, reason, signal and project to the API", async () => {
    let request;
    const service = loadSource(["src", "api", "services", "tagMapping.ts"], {
        "@/api/base/apiEndpoint": { API_ENDPOINTS: { TAG_MAPPING: { CLEANING_LOGS: "tag-mapping/cleaning-logs" } } },
        "../base": { GET: async (params) => { request = params; return { total: 0, page: 2, page_size: 25, data: [] }; } },
    }).tagMappingService;
    const signal = new AbortController().signal;
    const response = await service.cleaningLogs(2, 2, 25, signal, "42");
    assert.deepEqual(request.query, { reason: 2, page: 2, page_size: 25 });
    assert.equal(request.endpoint, "tag-mapping/cleaning-logs");
    assert.equal(request.signal, signal);
    assert.equal(request.projectId, "42");
    assert.equal(response.page, 2);
});

test("dialog shows translated logs and requests the selected server page", () => {
    const dialog = createDialog();
    const tree = dialog.render();
    const grid = findElements(tree, "DataGrid")[0];
    assert.equal(findElements(tree, "DialogTitle")[0].props.children, "檢視剔除值");
    assert.equal(grid.props.rows[0].label, "負載異常");
    assert.equal(grid.props.rowCount, 26);
    assert.equal(grid.props.paginationMode, "server");
    assert.equal(grid.props.columns.find((column) => column.field === "rt").valueFormatter(0), "0");
    assert.equal(grid.props.columns.find((column) => column.field === "rt").valueFormatter(null), "-");
    assert.equal(grid.props.localeText.paginationDisplayedRows({ from: 1, to: 25, count: 26, estimated: undefined }), "第 1–25 筆，共 26 筆");
    grid.props.onPaginationModelChange({ page: 1, pageSize: 25 });
    dialog.render();
    const signal = new AbortController().signal;
    dialog.options().queryFn({ signal });
    assert.deepEqual(dialog.calls[0], [undefined, 2, 25, signal, "42"]);
    assert.deepEqual(dialog.options().queryKey, ["cleaning-logs", "42", "zh-TW", 1, 25]);
    findElements(tree, "Dialog")[0].props.onClose();
    assert.equal(dialog.closed(), true);
});

test("language and project changes use separate query keys without showing previous rows", () => {
    const dialog = createDialog();
    dialog.setLocale("en-US");
    dialog.setProjectId(7);
    dialog.setResult({ isFetching: true, isPlaceholderData: true });
    const tree = dialog.render();
    const grid = findElements(tree, "DataGrid")[0];
    assert.equal(findElements(tree, "DialogTitle")[0].props.children, "View Excluded Values");
    assert.deepEqual(grid.props.rows, []);
    assert.equal(grid.props.loading, true);
    assert.deepEqual(dialog.options().queryKey, ["cleaning-logs", "7", "en-US", 0, 25]);
});

test("errors are visible and retryable instead of being presented as empty results", () => {
    const dialog = createDialog();
    dialog.setResult({ data: undefined, isError: true, error: new Error("Network error") });
    const tree = dialog.render();
    const alert = findElements(tree, "Alert")[0];
    assert.match(alert.props.children.join(""), /無法載入剔除值。.*Network error/);
    assert.equal(findElements(tree, "DataGrid").length, 0);
    alert.props.action.props.onClick();
    assert.equal(dialog.retries(), 1);
});
