const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const typescript = require("typescript");

const directory = path.resolve(__dirname, "..", "src", "pages", "EnergySavingSimulation", "DataCleaning");

function loadSource(file, mocks = {}, fallback = require) {
    const filename = path.join(directory, file);
    const { outputText } = typescript.transpileModule(fs.readFileSync(filename, "utf8"), {
        fileName: filename,
        compilerOptions: {
            module: typescript.ModuleKind.CommonJS,
            target: typescript.ScriptTarget.ES2020,
            jsx: typescript.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
    });
    const mod = { exports: {} };
    new Function("require", "module", "exports", outputText)(
        (name) => Object.hasOwn(mocks, name) ? mocks[name] : fallback(name), mod, mod.exports,
    );
    return mod.exports;
}

const draft = loadSource("draft.ts");
const initialData = {
    upload_id: 12,
    data_settings: { unit_flow: "LPM", unit_temp: "°C", unit_pressure: "BAR", data_interval: 15, sys_design_rt: 100, sys_design_kw: 80 },
    global_mapping: { col_flow: "old" },
    chiller_mappings: [{ equipment_name: "CH1", kw_tag: "old", min_chw_flow_pct: 20, min_cw_flow_pct: 30 }],
    chp_mappings: [{ equipment_name: "P1", power_tag: "old" }],
    zp_mappings: [],
    cwp_mappings: [],
    ct_mappings: [
        { equipment_name: "CT1", power_tags: Array.from({ length: 10 }, (_, index) => `tag${index}`) },
        { equipment_name: "CT2" },
    ],
    load_mappings: [{ load_name: "L1", flow_tag: "old" }],
    calculation_results: { calculated_at: "unchanged" },
};

function find(element, type) {
    if (!element || typeof element !== "object") return undefined;
    if (element.type === type) return element;
    for (const child of React.Children.toArray(element.props?.children)) {
        const found = find(child, type);
        if (found) return found;
    }
}

function createPage() {
    const values = [];
    let index = 0;
    let mounted = false;
    const writes = [];
    const toasts = [];
    let update = async (request) => ({ ...structuredClone(initialData), ...request });
    const react = {
        ...React,
        useState(initial) {
            const key = index++;
            if (!(key in values)) values[key] = typeof initial === "function" ? initial() : initial;
            return [values[key], (next) => { values[key] = typeof next === "function" ? next(values[key]) : next; }];
        },
        useRef(initial) {
            const key = index++;
            if (!(key in values)) values[key] = { current: initial };
            return values[key];
        },
        useEffect(effect) { if (!mounted) effect(); },
    };
    const ui = new Proxy({}, { get: (_, name) => name });
    const fallback = (name) => ({
        __esModule: true,
        default: name.split("/").at(-1),
    });
    const { DataCleaningPage } = loadSource("DataCleaningPage.tsx", {
        react,
        "@mui/material": ui,
        "react-i18next": { useTranslation: () => ({ t: (key) => key }) },
        "@/hooks/useOpenDialog": { __esModule: true, default: () => ({ open: {}, openDialog() {}, closeDialog() {} }) },
        "@/components/ToasterCustom": { showToast: (...args) => toasts.push(args) },
        "@/api/services/tagMapping": {
            tagMappingService: {
                get: async () => structuredClone(initialData),
                update: async (request) => { writes.push(request); return update(request); },
            },
        },
        "./draft": draft,
        "react/jsx-runtime": require("react/jsx-runtime"),
    }, fallback);
    return {
        writes,
        toasts,
        render() {
            index = 0;
            const tree = DataCleaningPage();
            mounted = true;
            return tree;
        },
        setUpdate(next) { update = next; },
    };
}

test("all edited sections submit once, and successful saving clears the draft", async () => {
    const page = createPage();
    page.render();
    await Promise.resolve();
    let tree = page.render();
    assert.equal(find(tree, "Button").props.disabled, true);
    find(tree, "GlobalMappingSection").props.onMappingChange("col_flow", "new");
    tree = page.render();
    find(tree, "ChillerMappingSection").props.onMappingChange("CH1", { kw_tag: "new" });
    find(tree, "ChillerMappingSection").props.onPercentageChange("CH1", "min_chw_flow_pct", "45.25");
    tree = page.render();
    const power = find(tree, "EquipmentPowerParametersSection");
    const mappings = structuredClone(power.props.pumpMappings);
    mappings.ct[0].power_tags[9] = null;
    power.props.onMappingsChange(mappings, "ct");
    tree = page.render();
    find(tree, "LoadMappingSection").props.onMappingChange("L1", { flow_tag: "new" });
    find(tree, "PhysicalUnitAndSystemBoundarySettingDialog").props.onApply({ ...initialData.data_settings, unit_flow: "GPM" });
    tree = page.render();
    assert.equal(page.writes.length, 0);
    find(tree, "Button").props.onClick({ stopPropagation() {} });
    assert.equal(page.writes.length, 1);
    const request = page.writes[0];
    assert.equal(request.upload_id, 12);
    assert.equal(request.global_mapping.col_flow, "new");
    assert.equal(request.chiller_mappings[0].kw_tag, "new");
    assert.equal(request.chiller_mappings[0].min_chw_flow_pct, 45.25);
    assert.equal(request.ct_mappings[0].power_tags.length, 10);
    assert.equal(request.ct_mappings[0].power_tags[9], null);
    assert.equal(request.load_mappings[0].flow_tag, "new");
    assert.equal(request.data_settings.unit_flow, "GPM");
    assert.ok(!("calculation_results" in request));
    assert.equal(find(page.render(), "GlobalMappingSection").props.disabled, true);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(find(page.render(), "Button").props.disabled, true);
    assert.deepEqual(page.toasts.at(-1), ["dataCleaning.saved", "success"]);
});

test("failed saving retains the latest draft and permits retry", async () => {
    const page = createPage();
    page.render();
    await Promise.resolve();
    find(page.render(), "GlobalMappingSection").props.onMappingChange("col_flow", "retry");
    page.setUpdate(async () => { throw new Error("offline"); });
    find(page.render(), "Button").props.onClick({ stopPropagation() {} });
    await new Promise((resolve) => setImmediate(resolve));
    const tree = page.render();
    assert.equal(find(tree, "Button").props.disabled, false);
    assert.equal(find(tree, "GlobalMappingSection").props.globalMapping.col_flow, "retry");
    assert.deepEqual(page.toasts.at(-1), ["offline", "error"]);
    page.setUpdate(async (request) => ({ ...initialData, ...request }));
    find(tree, "Button").props.onClick({ stopPropagation() {} });
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(page.writes.length, 2);
    assert.equal(page.writes[1].global_mapping.col_flow, "retry");
});

test("invalid percentages prevent submission, and rapid repeated clicks send only once", async () => {
    const page = createPage();
    page.render();
    await Promise.resolve();
    find(page.render(), "ChillerMappingSection").props.onPercentageChange("CH1", "min_chw_flow_pct", "");
    find(page.render(), "Button").props.onClick({ stopPropagation() {} });
    assert.equal(page.writes.length, 0);
    assert.deepEqual(page.toasts.at(-1), ["MappingDiagram.invalid-number", "error"]);
    find(page.render(), "ChillerMappingSection").props.onPercentageChange("CH1", "min_chw_flow_pct", "0");
    let complete;
    page.setUpdate((request) => new Promise((resolve) => { complete = () => resolve({ ...initialData, ...request }); }));
    const button = find(page.render(), "Button");
    button.props.onClick({ stopPropagation() {} });
    button.props.onClick({ stopPropagation() {} });
    assert.equal(page.writes.length, 1);
    assert.equal(page.writes[0].chiller_mappings[0].min_chw_flow_pct, 0);
    complete();
    await new Promise((resolve) => setImmediate(resolve));
});

test("request construction preserves untouched data and rejects non-finite drafts", () => {
    const source = structuredClone(initialData);
    const request = draft.buildCleaningRequest(source, new Set(["global"]), {});
    assert.deepEqual(Object.keys(request).sort(), ["global_mapping", "upload_id"]);
    assert.deepEqual(source, initialData);
    for (const value of ["", " ", "NaN", "Infinity", "not-a-number"]) {
        assert.throws(() => draft.buildCleaningRequest(source, new Set(["chiller"]), {
            CH1: { min_cw_flow_pct: value },
        }), /invalid-percentage/);
    }
});

test("editable child sections do not issue API writes", () => {
    for (const file of ["ChillerMappingSection", "LoadMappingSection", "EquipmentPowerParametersSection", "PhysicalUnitAndSystemBoundarySettingDialog"]) {
        const source = fs.readFileSync(path.join(directory, "components", `${file}.tsx`), "utf8");
        assert.doesNotMatch(source, /tagMappingService/);
    }
});
