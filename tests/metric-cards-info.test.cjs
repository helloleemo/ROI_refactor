const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
const i18next = require("i18next");
const typescript = require("typescript");

const root = path.resolve(__dirname, "..");

function loadSource(parts, mocks = {}, fallback = require) {
    const filename = path.join(root, ...parts);
    const source = fs.readFileSync(filename, "utf8");
    const { outputText } = typescript.transpileModule(source, {
        compilerOptions: {
            module: typescript.ModuleKind.CommonJS,
            target: typescript.ScriptTarget.ES2020,
            jsx: typescript.JsxEmit.ReactJSX,
            esModuleInterop: true,
        },
        fileName: filename,
    });
    const mod = { exports: {} };
    const localRequire = (name) =>
        Object.hasOwn(mocks, name) ? mocks[name] : fallback(name);
    new Function("require", "module", "exports", outputText)(
        localRequire,
        mod,
        mod.exports,
    );
    return mod.exports;
}

const i18n = i18next.createInstance();
i18n.init({
    resources: {
        "zh-TW": { translation: require("../public/locales/zh-TW.json") },
        "en-US": { translation: require("../public/locales/en-US.json") },
    },
    fallbackLng: "en-US",
    initAsync: false,
    interpolation: { escapeValue: false },
});

let language = "zh-TW";
let titles = [];
const useTranslation = () => ({
    t: i18n.getFixedT(language),
    i18n: { resolvedLanguage: language },
});
const passthrough = ({ children }) => React.createElement(React.Fragment, null, children);
const infoRecorder = ({ title }) => {
    titles.push(title);
    return React.createElement("span", { "data-tooltip": title });
};
const cardInfo = loadSource([
    "src", "pages", "EnergySavingSimulation", "MAndVBaseLine", "helpers", "cardInfo.ts",
]);
const MetricCards = loadSource(["src", "components", "MetricCards.tsx"], {
    "@mui/material": {
        Box: passthrough,
        Card: passthrough,
        CardContent: passthrough,
        Chip: passthrough,
        Skeleton: () => React.createElement("span", { "data-skeleton": true }),
        Typography: passthrough,
    },
    "./InstructionInfo": { __esModule: true, default: infoRecorder },
    "@/pages/EnergySavingSimulation/MAndVBaseLine/helpers/cardInfo": cardInfo,
    "react-i18next": { useTranslation },
}).default;

const items = [
    { key: "avg_plr", label: "PLR", value: 20 },
    { key: "avg_chw_dt", label: "CHW", value: 5 },
    { key: "avg_cw_dt", label: "CW", value: 6 },
];

function renderTitles(element, locale) {
    language = locale;
    titles = [];
    renderToStaticMarkup(element);
    return titles;
}

function renderInfo(infoValues, locale = "zh-TW") {
    return renderTitles(React.createElement(MetricCards, { items, locale, infoValues }), locale);
}

const infoValues = {
    avg_load_rt: 728.7,
    sys_design_rt: 3800,
    sys_design_chw_dt: 7,
    sys_design_cw_dt: 5.5,
};

test("tooltip values are interpolated in Chinese and English", () => {
    assert.deepEqual(renderInfo(infoValues), [
        "運轉期間之平均系統負載 (728.7 RT) 除以 系統總設計冷量 (3,800 RT)",
        "額定溫差 7 °C。冰機運轉時，冰水回水與出水的平均溫差。",
        "額定溫差 5.5 °C。冰機運轉時，冷卻水回水與出水的平均溫差。",
    ]);

    assert.deepEqual(renderInfo(infoValues, "en-US"), [
        "The average system load during operation (728.7 RT) divided by the total system design cooling capacity (3,800 RT).",
        "Rated temperature difference: 7 °C. The average temperature difference between chilled-water return and supply while the chiller is operating.",
        "Rated temperature difference: 5.5 °C. The average temperature difference between cooling-water return and supply while the chiller is operating.",
    ]);
});

test("missing and non-finite values display a dash while zero remains valid", () => {
    const result = renderInfo({
        avg_load_rt: 0,
        sys_design_rt: null,
        sys_design_chw_dt: NaN,
        sys_design_cw_dt: Infinity,
    });
    assert.match(result[0], /\(0 RT\).*\(- RT\)/);
    assert.match(result[1], /額定溫差 - °C/);
    assert.match(result[2], /額定溫差 - °C/);
    assert.ok(result.every((title) => !title.includes("{{")));

    const absent = renderInfo(undefined, "en-US");
    assert.match(absent[0], /\(- RT\).*\(- RT\)/);
    assert.match(absent[1], /difference: - °C/);
    assert.match(absent[2], /difference: - °C/);
    assert.ok(absent.every((title) => !title.includes("{{")));
});

test("tooltip values update on a new render without changing other explanations", () => {
    const updated = { ...infoValues, avg_load_rt: 123.4, sys_design_chw_dt: 8.2 };
    assert.notDeepEqual(renderInfo(infoValues), renderInfo(updated));
    const result = renderTitles(React.createElement(MetricCards, {
        items: [{ key: "total_kwh", label: "Energy", value: 10 }],
        locale: "zh-TW",
        infoValues: updated,
    }), "zh-TW");
    assert.deepEqual(result, ["所有設備之耗電量加總，乘上資料取樣時間間隔。"]);
});

function pageReact(initialData, status = "ready") {
    let stateIndex = 0;
    return {
        ...React,
        useState(initialValue) {
            const index = stateIndex++;
            const value = index === 0 ? initialData : index === 1 ? status : initialValue;
            return [value, () => {}];
        },
        useEffect() {},
    };
}

const noop = () => {};
const inertComponent = () => null;
const inertModule = new Proxy({ __esModule: true, default: inertComponent }, {
    get(target, property) {
        return property in target ? target[property] : inertComponent;
    },
});
const dialog = () => ({
    open: { instruction: false, setting: false, params: false },
    openDialog: noop,
    closeDialog: noop,
});
const loading = () => ({
    isLoading: () => false,
    startLoading: noop,
    stopLoading: noop,
    error: false,
    setError: noop,
    isSaving: false,
    setIsSaving: noop,
});
const reportMetrics = loadSource([
    "src", "pages", "EnergySavingSimulation", "MAndVBaseLine", "helpers", "reportMetrics.ts",
]);

function renderPage(parts, data, status = "ready") {
    const page = loadSource(parts, {
        react: pageReact(data, status),
        "react-i18next": { useTranslation },
        "@/components/MetricCards": { __esModule: true, default: MetricCards },
        "@/hooks/useOpenDialog": { __esModule: true, default: dialog },
        "@/hooks/index": { useOpenDialog: dialog },
        "@/hooks/useLoading": { __esModule: true, default: loading },
        "./helpers/reportMetrics": reportMetrics,
        "./helpers/chartOptions": {
            getChartOptions: () => ({
                chartChillerOptions: [],
                chartPumpOptions: [],
                chartTowerOptions: [],
            }),
        },
    }, (name) => {
        if (name.startsWith(".") || name.startsWith("@/") || name.startsWith("@mui/")) {
            return inertModule;
        }
        return require(name);
    }).default;
    return page();
}

function findSystemCards(node) {
    if (Array.isArray(node)) {
        return node.flatMap(findSystemCards);
    }
    if (!React.isValidElement(node)) {
        return [];
    }
    const matches = node.type === MetricCards && node.props.items.some((item) => item.key === "avg_plr")
        ? [node]
        : [];
    return matches.concat(findSystemCards(node.props.children));
}

const quality = {
    total_raw_rows: 10,
    running_rows: 8,
    final_valid_len: 7,
    yield_rate: 87.5,
    nan_dropped: 0,
    outlier_dropped: 1,
};
const kpis = {
    total_kwh: 100,
    total_rth: 200,
    avg_kw_rt: 0.7,
    avg_plr: 19.2,
    avg_chw_dt: 5,
    avg_cw_dt: 6,
    sys_is_enabled: true,
    ...infoValues,
};

test("data-quality report passes its KPI values and preserves disabled temperatures", () => {
    const systemKpis = { ...kpis, sys_is_enabled: false };
    const report = {
        data_quality: quality,
        system_kpis: systemKpis,
        energy_breakdown: [],
        pie_chart: { labels: [], values: [] },
    };
    language = "zh-TW";
    const tree = renderPage([
        "src", "pages", "EnergySavingSimulation", "DataQualityAndSteadyStateReport",
        "DataQualityAndSteadyStateReportPage.tsx",
    ], report);
    const cards = findSystemCards(tree);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].props.infoValues, systemKpis);
    for (const key of ["avg_chw_dt", "avg_cw_dt"]) {
        const metric = cards[0].props.items.find((item) => item.key === key);
        assert.equal(metric.value, null);
        assert.equal(metric.unit, undefined);
    }
    const result = renderTitles(cards[0], "zh-TW");
    assert.ok(result.includes("額定溫差 7 °C。冰機運轉時，冰水回水與出水的平均溫差。"));
    assert.ok(result.includes("額定溫差 5.5 °C。冰機運轉時，冷卻水回水與出水的平均溫差。"));
    assert.ok(result.some((title) => title.includes("(728.7 RT)") && title.includes("(3,800 RT)")));
});

test("baseline report uses its own KPI values and handles absent optional fields", () => {
    const { avg_load_rt, sys_design_rt, ...baselineKpis } = kpis;
    assert.equal(avg_load_rt, 728.7);
    assert.equal(sys_design_rt, 3800);
    const baseline = {
        data_quality: quality,
        system_kpis: baselineKpis,
        deep_dive_options: {},
        model_results: null,
    };
    language = "en-US";
    const tree = renderPage([
        "src", "pages", "EnergySavingSimulation", "MAndVBaseLine", "MAndVBaseLinePage.tsx",
    ], baseline);
    const cards = findSystemCards(tree);
    assert.equal(cards.length, 1);
    assert.equal(cards[0].props.infoValues, baselineKpis);
    const result = renderTitles(cards[0], "en-US");
    assert.ok(result.some((title) => title.includes("(- RT)") && title.includes("design cooling capacity")));
    assert.ok(result.some((title) => title.startsWith("Rated temperature difference: 7 °C.")));
    assert.ok(result.some((title) => title.startsWith("Rated temperature difference: 5.5 °C.")));
    assert.ok(result.every((title) => !title.includes("{{")));
});
