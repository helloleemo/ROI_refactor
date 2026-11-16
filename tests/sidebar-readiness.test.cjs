const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { setTimeout: delay } = require("node:timers/promises");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");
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

const readiness = loadSource(["src", "utils", "readiness.ts"]);
const pathsModule = loadSource(["src", "routes", "paths.ts"]);
const paths = pathsModule.default;
const iconComponent = ({ step, status = "notStarted" }) =>
    React.createElement("span", { "data-step": step, "data-status": status });
const stepIconModule = { SidebarStepIcon: iconComponent };
const sidebarMenu = loadSource(["src", "mock", "sidebar.tsx"], {
    "@/components/layout/SidebarStepIcon": stepIconModule,
    "../components/icons": {
        N36x36WidgetsCustomLine: () => null,
        N36x36FirstMeunOverview: () => null,
    },
    "@/routes/paths": pathsModule,
    "@/utils/readiness": readiness,
});
const energySteps = sidebarMenu.MenuItem.find(
    (item) => item.key === "sidebarMenu.energy-simulation.label",
).children;
const reportStep = energySteps.find((item) => item.step === 3);
const baselineStep = energySteps.find((item) => item.step === 4);

function calculation(finalValidLen) {
    return { data_quality: { final_valid_len: finalValidLen } };
}

function mapping(projectId, result) {
    return {
        project_id: projectId,
        upload_id: 1,
        global_mapping: {},
        calculation_results: result,
    };
}

function baseline(projectId, modelResults) {
    return { project_id: projectId, model_results: modelResults };
}

function modelResults() {
    return {
        metrics: { r2: 0.9, cv_rmse: 1, nmbe: 0, formula: "y = x", intercept: 0, coefficients: {} },
        is_single_var: true,
        x1_name: "rt",
        x2_name: null,
        y_name: "system_kw",
        scatter_points: [],
        line_points: [],
        time_series_points: [],
    };
}

async function eventually(predicate, message) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (predicate()) return;
        await delay(10);
    }
    assert.fail(message);
}

function response(data, status = 200) {
    return new Response(JSON.stringify({
        success: status < 400,
        message: status < 400 ? "Success" : "Simulated failure",
        data,
    }), {
        status,
        headers: { "Content-Type": "application/json" },
    });
}

function createEnvironment(t, initialData, initialBaselines = {}) {
    let activeProject = "1";
    let nextValidCount = 0;
    let calculateRequests = 0;
    let trainRequests = 0;
    let failNextTrain = false;
    const database = structuredClone(initialData);
    const baselineDatabase = structuredClone(initialBaselines);
    const pendingGets = [];
    const pendingBaselineGets = [];
    const cleanupEffects = [];
    const unsubscribeObservers = [];
    const originalFetch = globalThis.fetch;
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });

    globalThis.fetch = (url, options) => {
        const projectId = options.headers.get("X-Project-Id");
        const endpoint = new URL(url).pathname;

        if (options.method === "GET" && endpoint === "/api/tag-mapping") {
            const snapshot = structuredClone(database[projectId]);
            return new Promise((resolve) => {
                pendingGets.push({
                    projectId,
                    signal: options.signal,
                    resolve: () => resolve(response(snapshot)),
                    fail: () => resolve(response(null, 500)),
                });
            });
        }

        if (options.method === "GET" && endpoint === "/api/baseline") {
            const snapshot = structuredClone(baselineDatabase[projectId]);
            return new Promise((resolve) => {
                pendingBaselineGets.push({
                    projectId,
                    signal: options.signal,
                    resolve: () => resolve(response(snapshot)),
                    fail: () => resolve(response(null, 500)),
                });
            });
        }

        if (options.method === "POST" && endpoint === "/api/tag-mapping/calculate") {
            calculateRequests += 1;
            const result = calculation(nextValidCount);
            database[projectId].calculation_results = result;
            return Promise.resolve(response(result));
        }

        if (options.method === "POST" && endpoint === "/api/tag-mapping/reset") {
            database[projectId].calculation_results = null;
            return Promise.resolve(response(null));
        }

        if (options.method === "POST" && endpoint === "/api/baseline/train") {
            trainRequests += 1;
            if (failNextTrain) {
                failNextTrain = false;
                return Promise.resolve(response(null, 500));
            }
            baselineDatabase[projectId].model_results = modelResults();
            return Promise.resolve(response(baselineDatabase[projectId]));
        }

        if (options.method === "POST" && endpoint === "/api/baseline/filter") {
            return Promise.resolve(response(baselineDatabase[projectId]));
        }

        throw new Error(`Unexpected request: ${options.method} ${endpoint}`);
    };

    const apiMethods = loadSource(["src", "api", "base", "apiMethods.ts"], {
        "./helpers": {
            getBearerToken: () => "",
            getCurrentProjectId: () => activeProject,
            getCurrentLanguage: () => "en-US",
            buildApiUrl: (endpoint) => `http://localhost/api/${endpoint}`,
        },
    });
    const endpoints = loadSource(["src", "api", "base", "apiEndpoint.ts"]);
    const queryKeys = loadSource(["src", "api", "queryKeys.ts"]);
    const { tagMappingService } = loadSource(["src", "api", "services", "tagMapping.ts"], {
        "@/api/base/apiEndpoint": endpoints,
        "../base": apiMethods,
    });
    const { mAndVBaselineService } = loadSource(["src", "api", "services", "mAndVBaseline.ts"], {
        "../base": { ...endpoints, ...apiMethods },
    });
    const projectQuery = loadSource(["src", "hooks", "useProjectQuery.ts"], {
        react: {
            useEffect: (effect) => cleanupEffects.push(effect()),
        },
        "@tanstack/react-query": {
            useQueryClient: () => client,
            useQuery: (options) => {
                const observer = new QueryObserver(client, options);
                unsubscribeObservers.push(observer.subscribe(() => {}));
                return observer;
            },
        },
        "@/api/base": apiMethods,
    });
    const { useTagMapping } = loadSource(["src", "hooks", "useTagMapping.ts"], {
        "@/api/queryKeys": queryKeys,
        "@/api/services/tagMapping": { tagMappingService },
        "@/hooks/useProjectQuery": projectQuery,
    });
    const { useMAndVBaseline } = loadSource(["src", "hooks", "useMAndVBaseline.ts"], {
        "@/api/queryKeys": queryKeys,
        "@/api/services/mAndVBaseline": { mAndVBaselineService },
        "@/hooks/useProjectQuery": projectQuery,
    });

    const unmount = () => {
        unsubscribeObservers.pop()?.();
        cleanupEffects.pop()?.();
    };

    t.after(() => {
        while (unsubscribeObservers.length > 0) unmount();
        client.clear();
        globalThis.fetch = originalFetch;
    });

    return {
        client,
        database,
        baselineDatabase,
        pendingGets,
        pendingBaselineGets,
        tagMappingService,
        mAndVBaselineService,
        mount: (projectId) => useTagMapping(projectId),
        mountBaseline: (projectId, enabled = true) => useMAndVBaseline(projectId, enabled),
        unmount,
        setProject: (projectId) => { activeProject = projectId; },
        setNextValidCount: (count) => { nextValidCount = count; },
        failNextTrain: () => { failNextTrain = true; },
        getCalculateRequests: () => calculateRequests,
        getTrainRequests: () => trainRequests,
        key: (projectId) => queryKeys.tagMappingKeys.byProjectId(projectId),
        baselineKey: (projectId) => queryKeys.mAndVBaselineKeys.byProjectId(projectId),
    };
}

test("step 3 uses the last calculation's valid row count", () => {
    assert.equal(reportStep.completion.source, "tagMapping");
    assert.equal(reportStep.completion.check, readiness.isDataQualityReportCompleted);
    assert.equal(reportStep.completion.check(mapping("1", null)), false);
    assert.equal(reportStep.completion.check(mapping("1", calculation(0))), false);
    assert.equal(reportStep.completion.check(mapping("1", calculation(-1))), false);
    assert.equal(reportStep.completion.check(mapping("1", calculation(1))), true);
    assert.equal(reportStep.completion.check(mapping("1", { data_quality: null })), false);
    assert.equal(readiness.hasValidData({ final_valid_len: null }), false);
    assert.equal(readiness.hasValidData({}), false);

    const allFields = {
        col_t_out: "a", col_t_wb: "b", col_flow: "c", col_chw_in: "d",
        col_chw_out: "e", col_chw_setpoint: "f", col_cw_in: "g", col_cw_out: "h",
    };
    const withoutValidRows = { ...mapping("1", calculation(0)), global_mapping: allFields };
    assert.equal(readiness.isDataCleaningCompleted(withoutValidRows), true);
    assert.equal(reportStep.completion.check(withoutValidRows), false);
    assert.equal(reportStep.completion.check(mapping("1", calculation(2))), true);
    assert.equal(energySteps.find((item) => item.step === 1).completion.check(withoutValidRows), true);
    assert.equal(energySteps.find((item) => item.step === 2).completion.check(withoutValidRows), true);
    const projectReadiness = { tabs: { tab5: { is_completed: false } } };
    assert.equal(energySteps.find((item) => item.step === 5).completion.check(projectReadiness), false);
});

test("step 4 checks the baseline model results instead of project readiness", () => {
    assert.equal(baselineStep.completion.source, "baseline");
    assert.equal(baselineStep.completion.check, readiness.hasModelResults);
    assert.equal(baselineStep.completion.check(baseline("1", null)), false);
    assert.equal(baselineStep.completion.check({ project_id: "1" }), false);
    assert.equal(baselineStep.completion.check(baseline("1", modelResults())), true);
});

test("calculate and reset refresh the sidebar after an overlapping initial GET", async (t) => {
    const env = createEnvironment(t, { "1": mapping("1", null) });
    const observer = env.mount("1");
    await eventually(() => env.pendingGets.length === 1, "initial GET did not start");

    env.setNextValidCount(5);
    const result = await env.tagMappingService.calculate();
    assert.equal(result.data_quality.final_valid_len, 5);
    await eventually(() => env.pendingGets.length === 2, "calculation did not refresh mapping");
    assert.equal(env.pendingGets[0].signal.aborted, true);

    env.pendingGets[0].resolve();
    env.pendingGets[1].resolve();
    await eventually(
        () => env.client.getQueryData(env.key("1"))?.calculation_results?.data_quality.final_valid_len === 5,
        "latest calculation was not loaded",
    );
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("1"))), true);

    env.setNextValidCount(0);
    await env.tagMappingService.calculate();
    await eventually(() => env.pendingGets.length === 3, "recalculation did not refresh mapping");
    env.pendingGets[2].resolve();
    await eventually(
        () => env.client.getQueryData(env.key("1"))?.calculation_results?.data_quality.final_valid_len === 0,
        "zero-row calculation was not loaded",
    );
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("1"))), false);

    await env.tagMappingService.reset();
    await eventually(() => env.pendingGets.length === 4, "reset did not refresh mapping");
    env.pendingGets[3].resolve();
    await eventually(
        () => env.client.getQueryData(env.key("1"))?.calculation_results === null,
        "reset result was not loaded",
    );
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("1"))), false);

    env.setNextValidCount(7);
    await env.tagMappingService.calculate();
    await eventually(() => env.pendingGets.length === 5, "final refresh did not start");
    env.pendingGets[4].fail();
    await eventually(() => observer.getCurrentResult().isError, "GET failure was not surfaced");
    assert.equal(env.getCalculateRequests(), 3);
});

test("saved results are restored per project without calculating in the sidebar", async (t) => {
    const env = createEnvironment(t, {
        "1": mapping("1", calculation(5)),
        "2": mapping("2", calculation(0)),
    });

    env.mount("1");
    await eventually(() => env.pendingGets.length === 1, "project 1 GET did not start");
    env.pendingGets[0].resolve();
    await eventually(() => env.client.getQueryData(env.key("1")) !== undefined, "project 1 did not load");
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("1"))), true);

    env.unmount();
    env.setProject("2");
    env.mount("2");
    await eventually(() => env.pendingGets.length === 2, "project 2 GET did not start");
    assert.equal(env.pendingGets[1].projectId, "2");
    env.pendingGets[1].resolve();
    await eventually(() => env.client.getQueryData(env.key("2")) !== undefined, "project 2 did not load");
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("2"))), false);

    env.unmount();
    env.client.clear();
    env.setProject("1");
    env.mount("1");
    await eventually(() => env.pendingGets.length === 3, "reloaded project GET did not start");
    env.pendingGets[2].resolve();
    await eventually(() => env.client.getQueryData(env.key("1")) !== undefined, "saved result was not restored");
    assert.equal(reportStep.completion.check(env.client.getQueryData(env.key("1"))), true);
    assert.equal(env.getCalculateRequests(), 0);
});

test("training and later writes refresh baseline results without accepting an old GET", async (t) => {
    const env = createEnvironment(t, { "1": mapping("1", null) }, { "1": baseline("1", null) });
    const observer = env.mountBaseline("1");
    const params = { x1: "rt", x2: "none", y: "system_kw", train_split_ratio: 0.8 };
    await eventually(() => env.pendingBaselineGets.length === 1, "initial baseline GET did not start");

    const trained = await env.mAndVBaselineService.train(params);
    assert.deepEqual(trained.model_results, modelResults());
    await eventually(() => env.pendingBaselineGets.length === 2, "training did not refresh baseline");
    assert.equal(env.pendingBaselineGets[0].signal.aborted, true);

    env.pendingBaselineGets[0].resolve();
    env.pendingBaselineGets[1].resolve();
    await eventually(
        () => env.client.getQueryData(env.baselineKey("1"))?.model_results != null,
        "trained model was not loaded",
    );
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);

    await env.mAndVBaselineService.filter({ balance_mode: "none" });
    await eventually(() => env.pendingBaselineGets.length === 3, "filter did not refresh baseline");
    env.pendingBaselineGets[2].resolve();
    await eventually(() => !observer.getCurrentResult().isFetching, "filter refresh did not complete");
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);

    env.failNextTrain();
    await assert.rejects(env.mAndVBaselineService.train(params), /Simulated failure/);
    await delay(20);
    assert.equal(env.pendingBaselineGets.length, 3);
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);

    env.baselineDatabase["1"].model_results = null;
    await env.mAndVBaselineService.filter({ balance_mode: "none" });
    await eventually(() => env.pendingBaselineGets.length === 4, "changed model was not refreshed");
    env.pendingBaselineGets[3].resolve();
    await eventually(
        () => env.client.getQueryData(env.baselineKey("1"))?.model_results === null,
        "cleared model result was not loaded",
    );
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), false);

    await env.mAndVBaselineService.train(params);
    await eventually(() => env.pendingBaselineGets.length === 5, "baseline retry did not start");
    env.pendingBaselineGets[4].fail();
    await eventually(() => observer.getCurrentResult().isError, "baseline GET failure was not surfaced");
    assert.equal(env.getTrainRequests(), 3);
});

test("baseline query waits for prerequisites and keeps project headers and caches isolated", async (t) => {
    const env = createEnvironment(
        t,
        { "1": mapping("1", null), "2": mapping("2", null) },
        { "1": baseline("1", modelResults()), "2": baseline("2", null) },
    );

    env.mountBaseline("1", false);
    await delay(20);
    assert.equal(env.pendingBaselineGets.length, 0);
    env.unmount();

    env.mountBaseline("", true);
    await delay(20);
    assert.equal(env.pendingBaselineGets.length, 0);
    env.unmount();

    env.mountBaseline("1");
    await eventually(() => env.pendingBaselineGets.length === 1, "project 1 baseline GET did not start");
    assert.equal(env.pendingBaselineGets[0].projectId, "1");
    env.pendingBaselineGets[0].resolve();
    await eventually(() => env.client.getQueryData(env.baselineKey("1")) !== undefined, "project 1 did not load");
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);

    env.setProject("2");
    await env.tagMappingService.reset();
    await eventually(() => env.pendingBaselineGets.length === 2, "project 1 refresh did not start");
    assert.equal(env.pendingBaselineGets[1].projectId, "1");
    env.pendingBaselineGets[1].resolve();
    await eventually(
        () => !env.client.getQueryState(env.baselineKey("1")).isInvalidated,
        "project 1 refresh did not complete",
    );
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);

    env.unmount();
    env.mountBaseline("2");
    await eventually(() => env.pendingBaselineGets.length === 3, "project 2 baseline GET did not start");
    assert.equal(env.pendingBaselineGets[2].projectId, "2");
    env.pendingBaselineGets[2].resolve();
    await eventually(() => env.client.getQueryData(env.baselineKey("2")) !== undefined, "project 2 did not load");
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("2"))), false);

    env.unmount();
    env.client.clear();
    env.setProject("1");
    env.mountBaseline("1");
    await eventually(() => env.pendingBaselineGets.length === 4, "baseline reload did not start");
    env.pendingBaselineGets[3].resolve();
    await eventually(() => env.client.getQueryData(env.baselineKey("1")) !== undefined, "saved model was not restored");
    assert.equal(baselineStep.completion.check(env.client.getQueryData(env.baselineKey("1"))), true);
    assert.equal(env.getTrainRequests(), 0);
});

test("existing direct GET calls still use the current project", async (t) => {
    const env = createEnvironment(t, { "2": mapping("2", null) }, { "2": baseline("2", modelResults()) });
    env.setProject("2");

    const mappingRequest = env.tagMappingService.get();
    await eventually(() => env.pendingGets.length === 1, "direct tag mapping GET did not start");
    assert.equal(env.pendingGets[0].projectId, "2");
    env.pendingGets[0].resolve();
    assert.equal((await mappingRequest).project_id, "2");

    const baselineRequest = env.mAndVBaselineService.get();
    await eventually(() => env.pendingBaselineGets.length === 1, "direct baseline GET did not start");
    assert.equal(env.pendingBaselineGets[0].projectId, "2");
    env.pendingBaselineGets[0].resolve();
    assert.equal((await baselineRequest).project_id, "2");
});

test("sidebar renders report completion, loading, and query failure distinctly", () => {
    let query = { data: mapping("1", calculation(5)), isFetching: false, isError: false };
    let baselineQuery = { data: baseline("1", modelResults()), isFetching: false, isError: false };
    let baselineRequest;
    const sidebarModule = loadSource(["src", "components", "layout", "Sidebar2.tsx"], {
        "react-router-dom": {
            useLocation: () => ({
                pathname: `/${paths.energySavingOverview}/${paths.dataQualityAndSteadyStateReport}`,
            }),
            useNavigate: () => () => {},
        },
        "react-i18next": { useTranslation: () => ({ t: (key) => key }) },
        "@/mock/sidebar": sidebarMenu,
        "@/contexts/ProjectContext": { useProject: () => ({ currentProject: { id: "1" } }) },
        "@/hooks/useReadiness": { useReadiness: () => ({ data: { tabs: {} } }) },
        "@/hooks/useTagMapping": { useTagMapping: () => query },
        "@/hooks/useMAndVBaseline": {
            useMAndVBaseline: (projectId, enabled) => {
                baselineRequest = { projectId, enabled };
                return baselineQuery;
            },
        },
        "@/components/layout/SidebarStepIcon": stepIconModule,
        "@/utils/readiness": readiness,
    });
    const render = () => renderToStaticMarkup(React.createElement(sidebarModule.default));

    const completed = render();
    assert.match(completed, /data-step="3" data-status="completed"/);
    assert.match(completed, /data-step="4" data-status="completed"/);
    assert.deepEqual(baselineRequest, { projectId: "1", enabled: true });

    query = { data: mapping("1", calculation(0)), isFetching: false, isError: false };
    const withoutValidRows = render();
    assert.match(withoutValidRows, /data-step="3" data-status="notStarted"/);
    assert.match(withoutValidRows, /data-step="4" data-status="completed"/);

    query = { data: mapping("1", calculation(5)), isFetching: true, isError: false };
    assert.match(render(), /aria-label="sidebarMenu\.progress_loading"/);
    query = { data: mapping("1", calculation(5)), isFetching: false, isError: true };
    const failed = render();
    assert.match(failed, /sidebarMenu\.progress_load_failed/);
    assert.doesNotMatch(failed, /data-step="3" data-status="completed"/);
    assert.doesNotMatch(failed, /data-step="4" data-status="completed"/);
    assert.equal(baselineRequest.enabled, false);

    query = { data: mapping("1", calculation(5)), isFetching: false, isError: false };
    baselineQuery = { data: baseline("1", null), isFetching: false, isError: false };
    assert.match(render(), /data-step="4" data-status="notStarted"/);
    baselineQuery = { data: baseline("1", modelResults()), isFetching: true, isError: false };
    const loadingBaseline = render();
    assert.match(loadingBaseline, /aria-label="sidebarMenu\.progress_loading"/);
    assert.doesNotMatch(loadingBaseline, /data-step="4" data-status="completed"/);
    baselineQuery = { data: baseline("1", modelResults()), isFetching: false, isError: true };
    const failedBaseline = render();
    assert.match(failedBaseline, /sidebarMenu\.progress_load_failed/);
    assert.doesNotMatch(failedBaseline, /data-step="4" data-status="completed"/);

    query = { data: { ...mapping("1", null), upload_id: null }, isFetching: false, isError: false };
    baselineQuery = { data: baseline("1", modelResults()), isFetching: false, isError: false };
    assert.match(render(), /data-step="4" data-status="notStarted"/);
    assert.equal(baselineRequest.enabled, false);
});
