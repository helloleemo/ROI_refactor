const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");
const React = require("react");
const i18next = require("i18next");
const { QueryClient, QueryObserver } = require("@tanstack/query-core");
const typescript = require("typescript");

const root = path.resolve(__dirname, "..");

function loadSource(parts, mocks = {}) {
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
        Object.hasOwn(mocks, name) ? mocks[name] : require(name);
    new Function("require", "module", "exports", outputText)(
        localRequire,
        mod,
        mod.exports,
    );
    return mod.exports;
}

async function eventually(predicate, message) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (predicate()) return;
        await delay(10);
    }
    assert.fail(message);
}

function findElements(node, type) {
    if (Array.isArray(node)) return node.flatMap((child) => findElements(child, type));
    if (!React.isValidElement(node)) return [];
    return [
        ...(node.type === type ? [node] : []),
        ...findElements(node.props.children, type),
    ];
}

function createEnvironment(t) {
    let locale = "en-US";
    let openFileId = null;
    let observer;
    let unsubscribe;
    const requests = [];
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const originalFetch = globalThis.fetch;
    const i18n = i18next.createInstance();
    i18n.init({
        resources: {
            "en-US": { translation: require("../public/locales/en-US.json") },
            "zh-TW": { translation: require("../public/locales/zh-TW.json") },
        },
        fallbackLng: "en-US",
        initAsync: false,
        interpolation: { escapeValue: false },
    });

    globalThis.fetch = (url, options) => new Promise((resolve) => {
        requests.push({
            url,
            language: options.headers.get("Accept-Language"),
            resolve: (data) => resolve(new Response(JSON.stringify({
                success: true,
                message: "OK",
                data,
            }), { status: 200, headers: { "Content-Type": "application/json" } })),
        });
    });

    const apiMethods = loadSource(["src", "api", "base", "apiMethods.ts"], {
        "./helpers": {
            getBearerToken: () => "",
            getCurrentProjectId: () => "1",
            getCurrentLanguage: () => locale,
            buildApiUrl: (endpoint) => `http://localhost/api/${endpoint}`,
        },
    });
    const endpoints = loadSource(["src", "api", "base", "apiEndpoint.ts"]);
    const importFileService = loadSource(["src", "api", "services", "importFile.ts"], {
        "@/api/base/apiMethods": apiMethods,
        "@/api/base/apiEndpoint": endpoints,
    });
    const mui = Object.fromEntries([
        "Alert", "Box", "Button", "Dialog", "DialogActions", "DialogContent",
        "DialogTitle", "Grid", "List", "ListItem", "ListItemText", "Paper", "Typography",
    ].map((name) => [name, name]));
    mui.alpha = () => "";

    const SummaryItems = loadSource([
        "src", "pages", "EnergySavingSimulation", "ProjectCsv", "components", "SummaryItems.tsx",
    ], {
        "@mui/material": mui,
        react: {
            useId: () => "dialog-title",
            useState: () => [openFileId, (value) => { openFileId = value; }],
        },
        "@tanstack/react-query": {
            useQuery: (options) => {
                if (!observer) {
                    observer = new QueryObserver(client, options);
                    unsubscribe = observer.subscribe(() => {});
                } else {
                    observer.setOptions(options);
                }
                return observer.getCurrentResult();
            },
        },
        "react-i18next": {
            useTranslation: () => ({
                t: i18n.getFixedT(locale),
                i18n: { language: locale, resolvedLanguage: locale },
            }),
        },
        "@/contexts/LanguageContext": { useLanguage: () => ({ locale }) },
        "@/api/services/importFile": importFileService,
    }).default;

    t.after(() => {
        unsubscribe?.();
        client.clear();
        globalThis.fetch = originalFetch;
    });

    return {
        requests,
        render: (file = { id: 42, file_name: "test.csv", row_count: 10 }) =>
            SummaryItems({ file, tags: [] }),
        setLocale: (value) => { locale = value; },
        result: () => observer.getCurrentResult(),
        button: (tree, label) => findElements(tree, "Button").find((item) => item.props.children === label),
        dialog: (tree) => findElements(tree, "Dialog")[0],
        title: (tree) => findElements(tree, "DialogTitle")[0].props.children,
        reasons: (tree) => findElements(tree, "ListItemText").map((item) => item.props.secondary),
        alerts: (tree) => findElements(tree, "Alert"),
    };
}

function response(rejected) {
    return {
        upload_id: 42,
        file_name: "test.csv",
        total_tags: 1,
        accepted_count: 0,
        rejected,
    };
}

test("switching languages reloads rejected reasons and keeps the dialog in the selected language", async (t) => {
    const env = createEnvironment(t);
    let tree = env.render();
    assert.equal(env.button(tree, "Rejected columns").props.disabled, true);
    await eventually(() => env.requests.length === 1, "initial request did not start");
    assert.equal(env.requests[0].url, "http://localhost/api/data-import/42/rejected-tags");
    assert.equal(env.requests[0].language, "en-US");

    env.requests[0].resolve(response([{ tag: "sensor", reason: "Non-numeric value" }]));
    await eventually(() => env.result().isSuccess, "initial request did not finish");
    tree = env.render();
    assert.equal(env.button(tree, "Rejected columns").props.disabled, false);
    env.button(tree, "Rejected columns").props.onClick();
    tree = env.render();
    assert.equal(env.dialog(tree).props.open, true);
    assert.equal(env.title(tree), "Rejected columns");
    assert.deepEqual(env.reasons(tree), ["Non-numeric value"]);

    env.setLocale("zh-TW");
    tree = env.render();
    assert.equal(env.title(tree), "剔除欄位列表");
    assert.deepEqual(env.reasons(tree), []);
    assert.equal(env.dialog(tree).props.open, false);
    await eventually(() => env.requests.length === 2, "language change did not start a new request");
    assert.equal(env.requests[1].language, "zh-TW");

    env.requests[1].resolve(response([{ tag: "sensor", reason: "非數值資料" }]));
    await eventually(() => env.result().isSuccess, "translated request did not finish");
    tree = env.render();
    assert.equal(env.dialog(tree).props.open, true);
    assert.equal(env.button(tree, "剔除欄位列表").props.disabled, false);
    assert.deepEqual(env.reasons(tree), ["非數值資料"]);

    env.setLocale("en-US");
    tree = env.render();
    assert.equal(env.title(tree), "Rejected columns");
    assert.deepEqual(env.reasons(tree), ["Non-numeric value"]);
});

test("a late response from the previous language cannot replace the selected language", async (t) => {
    const env = createEnvironment(t);
    env.render();
    await eventually(() => env.requests.length === 1, "initial request did not start");

    env.setLocale("zh-TW");
    env.render();
    await eventually(() => env.requests.length === 2, "language change did not start a new request");
    env.requests[1].resolve(response([{ tag: "sensor", reason: "非數值資料" }]));
    await eventually(() => env.result().isSuccess, "translated request did not finish");
    env.requests[0].resolve(response([{ tag: "sensor", reason: "Non-numeric value" }]));
    await delay(20);
    assert.deepEqual(env.reasons(env.render()), ["非數值資料"]);
});

test("no file, an empty list, and an invalid response keep the button disabled", async (t) => {
    const env = createEnvironment(t);
    let tree = env.render(null);
    assert.equal(env.requests.length, 0);
    assert.equal(env.button(tree, "Rejected columns").props.disabled, true);

    env.render();
    await eventually(() => env.requests.length === 1, "request did not start");
    env.requests[0].resolve(response([]));
    await eventually(() => env.result().isSuccess, "empty request did not finish");
    tree = env.render();
    assert.equal(env.button(tree, "Rejected columns").props.disabled, true);

    env.setLocale("zh-TW");
    env.render();
    await eventually(() => env.requests.length === 2, "language change did not start a new request");
    env.requests[1].resolve({ upload_id: 42 });
    await eventually(() => env.result().isError, "invalid response did not produce an error");
    tree = env.render();
    assert.equal(env.button(tree, "剔除欄位列表").props.disabled, true);
    assert.equal(env.alerts(tree).length, 1);
});
