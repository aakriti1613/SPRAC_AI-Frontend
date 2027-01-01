// The AI builder page: describe -> plan (review and edit) -> build -> push -> deploy.
// All real work happens on the server; this page only collects choices and shows results.
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { apiFetch } from "../lib/api";
import { applyManualConfig, createBuilderClient, refreshFromSignals } from "./builderClient";
import { loadTemplate } from "../home/presets";
import { applyChoices, initialState, reduce, setComponent, signalsFromConfig } from "./builderState";
import StepDescribe from "./StepDescribe";
import StepPlan from "./StepPlan";
import StepResult from "./StepResult";
import { ErrorBox, Spinner, StepBar } from "./ui";

export default function Builder() {
  const client = useMemo(() => createBuilderClient(apiFetch), []);
  const [params] = useSearchParams();
  const typeFromUrl = params.get("type");
  const templateFromUrl = params.get("template"); // a ready template: skip the description, fill it in
  const [state, dispatch] = useReducer(reduce, typeFromUrl, (type) => ({ ...initialState, chosenType: type || null, templateId: templateFromUrl || null }));
  const [options, setOptions] = useState(null);
  const [optionsError, setOptionsError] = useState("");
  const latest = useRef(0); // the newest edit wins if several are in flight
  const detailsRef = useRef(null); // the hand-edited content, read by every rebuild

  useEffect(() => {
    let alive = true;
    client
      .options()
      .then((o) => alive && setOptions(o))
      .catch((e) => alive && setOptionsError(e.message));
    return () => {
      alive = false;
    };
  }, [client]);

  useEffect(() => {
    detailsRef.current = state.details;
  }, [state.details]);

  /** Open the ready template named in the address. */
  useEffect(() => {
    if (!options || !templateFromUrl) return undefined;
    let alive = true;
    (async () => {
      try {
        const r = await applyManualConfig(client, JSON.stringify(await loadTemplate(templateFromUrl)));
        if (!r.ok) throw new Error(r.errors.join("; "));
        if (alive) dispatch({ type: "template", id: templateFromUrl, config: r.config, signals: signalsFromConfig(options, r.config), composition: r.composition, lock: r.lock });
      } catch (e) {
        if (alive) setOptionsError(e.message);
      }
    })();
    return () => {
      alive = false;
    };
  }, [client, options, templateFromUrl]);

  /** Rebuild the config from choices and refresh which components are used. */
  const refresh = useCallback(
    async (signals) => {
      const id = ++latest.current;
      dispatch({ type: "busy", value: "rebuilding" });
      try {
        const r = await refreshFromSignals(client, signals, detailsRef.current);
        if (id === latest.current) dispatch({ type: "refreshed", ...r });
      } catch (e) {
        if (id === latest.current) dispatch({ type: "error", message: e.message });
      }
    },
    [client]
  );

  const onEdit = useCallback(
    (signals) => {
      dispatch({ type: "edited", signals });
      refresh(signals);
    },
    [refresh]
  );

  /** The user picked another component for a room: use it, and let the server learn from it. */
  const onPickComponent = useCallback(
    (room, option, styleLevel) => {
      onEdit(setComponent(state.signals, room, option.slug));
      client.prefer({ websiteType: state.signals.websiteType, industry: state.signals.industry, room, styleLevel, chosen: { slug: option.slug, source: option.source }, description: state.description });
    },
    [client, onEdit, state.signals, state.description]
  );

  const onPlan = useCallback(async () => {
    dispatch({ type: "busy", value: "planning" });
    try {
      const plan = await client.plan({ description: state.description.trim(), styleLevel: state.styleChoice === "auto" ? undefined : state.styleChoice, websiteType: state.chosenType || undefined });
      // What was chosen on the home screen and in the Basics wins over what the planner guessed.
      const signals = applyChoices(options, plan.signals, state);
      dispatch({ type: "planned", plan: { ...plan, signals } });
      refresh({ ...signals, disabledOptional: [] });
    } catch (e) {
      dispatch({ type: "error", message: e.message });
    }
  }, [client, options, state, refresh]);

  /** A config edited as JSON: check it on the server, then use it. Returns { ok, errors } for the editor. */
  const onManualApply = useCallback(
    async (text) => {
      const r = await applyManualConfig(client, text);
      if (r.ok) dispatch({ type: "manualApplied", config: r.config, composition: r.composition, lock: r.lock });
      return r;
    },
    [client]
  );

  /** The content form saved a new config: check it, then use it. */
  const onDetailsApply = useCallback(
    async (config) => {
      const r = await applyManualConfig(client, JSON.stringify(config));
      if (r.ok) dispatch({ type: "manualApplied", config: r.config, composition: r.composition, lock: r.lock });
      return r;
    },
    [client]
  );

  const onBuild = useCallback(async () => {
    dispatch({ type: "busy", value: "building" });
    try {
      dispatch({ type: "built", result: await client.build({ config: state.config, name: state.projectName, feedback: { plannedModuleIds: state.plan?.signals?.moduleIds ?? [], description: state.description } }) });
    } catch (e) {
      dispatch({ type: "error", message: e.message });
    }
  }, [client, state.config, state.projectName, state.description, state.plan]);

  // After a build the website is tried in a real browser by itself. It never blocks the buttons.
  const testRun = useRef(0);
  const onTest = useCallback(async (name) => {
    const run = ++testRun.current;
    dispatch({ type: "testsStarted", run });
    try {
      const report = await client.test(name, (event) => event.status !== "complete" && dispatch({ type: "testsProgress", run, event }));
      dispatch({ type: "testsDone", run, report });
    } catch (e) {
      dispatch({ type: "testsDone", run, error: e.message });
    }
  }, [client]);
  const builtResult = state.buildResult;
  useEffect(() => {
    if (builtResult) onTest(builtResult.name);
  }, [builtResult, onTest]);

  const onPush = useCallback(async () => {
    dispatch({ type: "busy", value: "pushing" });
    try {
      dispatch({ type: "pushed", repo: await client.push({ projectName: state.buildResult.name, description: `${state.config.brand.name} generated by SPARC AI` }) });
    } catch (e) {
      dispatch({ type: "error", message: e.message });
    }
  }, [client, state.buildResult, state.config]);

  const onDeploy = useCallback(async () => {
    dispatch({ type: "busy", value: "deploying" });
    try {
      dispatch({ type: "deployed", deployment: await client.deploy({ repoName: state.repo.repoName, owner: state.repo.owner }, (event) => event.message && event.status !== "complete" && dispatch({ type: "progress", message: event.message })) });
    } catch (e) {
      dispatch({ type: "error", message: e.message });
    }
  }, [client, state.repo]);

  return (
    <main className="min-h-screen bg-[#070b14] text-slate-100 antialiased">
      <div className="mx-auto w-full max-w-5xl px-6 py-10">
        <Link to={state.chosenType ? `/new/${state.chosenType}${state.templateId ? "/templates" : ""}` : "/"} className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-white">{state.templateId ? "Fill in your template" : "Build with SPARC AI"}</h1>
        <p className="mb-8 mt-2 max-w-2xl text-sm text-slate-400">{state.templateId ? "Replace the sample text with your own, choose a style, then build and deploy." : "Describe your website in plain words. SPARC AI plans it from tested, reusable parts, you adjust the plan, and it builds and checks the site."}</p>

        <StepBar step={state.templateId && state.step === "describe" ? "plan" : state.step} fromTemplate={Boolean(state.templateId)} />

        {optionsError ? (
          <ErrorBox title="The builder is not available" message={optionsError} />
        ) : !options ? (
          <Spinner text="Loading…" />
        ) : state.templateId && !state.config ? (
          <Spinner text="Opening the template…" />
        ) : state.step === "describe" ? (
          <StepDescribe state={state} options={options} dispatch={dispatch} onPlan={onPlan} />
        ) : state.step === "plan" && state.signals ? (
          <StepPlan state={state} options={options} dispatch={dispatch} onEdit={onEdit} onPickComponent={onPickComponent} onReplan={onPlan} onManualApply={onManualApply} onDetailsApply={onDetailsApply} />
        ) : state.step === "result" && state.config ? (
          <StepResult state={state} dispatch={dispatch} onBuild={onBuild} onTest={onTest} onPush={onPush} onDeploy={onDeploy} />
        ) : null}
      </div>
    </main>
  );
}
