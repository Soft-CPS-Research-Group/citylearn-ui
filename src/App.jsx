import { useRef, useState, useMemo, useEffect, useCallback } from "react";
import { mergeSimulations, unique } from "./utils/collections.js";
import { createImportTask } from "./results/import-task.js";
import { ImportProgress } from "./components/ImportProgress.jsx";
import { Footer } from "./components/Footer.jsx";
import { EmptyState, Sidebar } from "./components/Sidebar.jsx";
import { TimeseriesView } from "./features/timeseries/TimeseriesView.jsx";
import { KpiView } from "./features/kpis/KpiView.jsx";
import { CompareView } from "./features/comparison/CompareView.jsx";
import { LandingPage } from "./features/landing/LandingPage.jsx";
import { StudioHeader } from "./features/studio/StudioHeader.jsx";
import { StudioSubbar } from "./features/studio/StudioSubbar.jsx";
import { StudioHome } from "./features/studio/StudioHome.jsx";
import { SimulationWizard } from "./features/studio/wizard/SimulationWizard.jsx";
import { createBaseConfig, WORKFLOW_STEPS } from "./studio/model/presets.js";
import { buildCityLearnSchema, parseImportedSchema } from "./studio/model/schema-io.js";
import { BarChart3, GitCompareArrows, Plus, Table2 } from "lucide-react";
import { CeramicSprite } from "./features/studio/StudioIcons.jsx";

function App() {
  const fileInputRef = useRef(null);
  const importTask = useRef(null);
  const toastTimerRef = useRef(null);

  // App-level navigation & theme
  const [theme, setTheme] = useState("light");
  const [layer, setLayer] = useState("landing"); // landing | studio
  const [studioMode, setStudioMode] = useState("home"); // home | create | visualize
  const [workflow, setWorkflow] = useState("generate"); // generate | schema
  const [wizardStep, setWizardStep] = useState("start");
  const [schemaLoaded, setSchemaLoaded] = useState(false);
  const [studioConfig, setStudioConfig] = useState(() => createBaseConfig("mixed"));
  const [toast, setToast] = useState("");

  // Results viewer state (100% preserved)
  const [progress, setProgress] = useState(null);
  const [importNotice, setImportNotice] = useState("");
  const [simulations, setSimulations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState("timeseries");
  const [lastResultView, setLastResultView] = useState("timeseries");
  const [isParsing, setIsParsing] = useState(false);
  const [importError, setImportError] = useState("");
  const [simulationQuery, setSimulationQuery] = useState("");
  const [compareIds, setCompareIds] = useState([]);
  const [selectedEpisodeBySimulation, setSelectedEpisodeBySimulation] = useState({});
  const [selectedResultItem, setSelectedResultItem] = useState(null);

  useEffect(() => () => importTask.current?.cancel(), []);
  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const notify = useCallback((msg) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 2400);
  }, []);

  const activeSimulation = useMemo(
    () => simulations.find((simulation) => simulation.id === activeId) || null,
    [simulations, activeId],
  );

  useEffect(() => {
    if (simulations.length === 0) {
      setActiveId(null);
      return;
    }

    if (!simulations.some((simulation) => simulation.id === activeId)) {
      setActiveId(simulations[0].id);
    }
  }, [simulations, activeId]);

  const setFolderInputRef = (node) => {
    fileInputRef.current = node;
    if (node) {
      node.setAttribute("webkitdirectory", "");
      node.setAttribute("directory", "");
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  const openLanding = () => {
    setLayer("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openStudioHome = () => {
    setLayer("studio");
    setStudioMode("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCreateFlow = () => {
    setLayer("studio");
    setStudioMode("create");
    setWizardStep("start");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openVisualizeFlow = () => {
    setLayer("studio");
    setStudioMode("visualize");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goWizardStep = (step) => {
    setLayer("studio");
    setStudioMode("create");
    setWizardStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const startGenerateWorkflow = () => {
    const cfg = createBaseConfig("residential");
    cfg.dataSource = "synthetic";
    cfg.name = "Porto Synthetic Community";
    setWorkflow("generate");
    setSchemaLoaded(true);
    setStudioConfig(cfg);
    goWizardStep("name");
  };

  const startSchemaWorkflow = () => {
    const cfg = createBaseConfig("scratch");
    cfg.dataSource = "own";
    setWorkflow("schema");
    setSchemaLoaded(false);
    setStudioConfig(cfg);
    goWizardStep("schema-load");
  };

  const chooseBenchmark = (key) => {
    const cfg = createBaseConfig(key);
    cfg.dataSource = "dataset";
    setWorkflow("schema");
    setSchemaLoaded(true);
    setStudioConfig(cfg);
    notify(`Benchmark loaded: ${cfg.name}`);
    goWizardStep("name");
  };

  const handleImportSchemaFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseImportedSchema(String(reader.result || "{}"), file.name);
        setWorkflow("schema");
        setStudioConfig(parsed);
        setSchemaLoaded(true);
        notify(`Loaded ${file.name} (${parsed.buildings.length} buildings)`);
      } catch (error) {
        notify(error.message || "Could not parse schema.json");
      }
    };
    reader.readAsText(file);
  };

  const handleLoadSampleSchema = () => {
    const sampleCfg = createBaseConfig("mixed");
    sampleCfg.dataSource = "own";
    sampleCfg.name = "citylearn_three_phase_demo";
    sampleCfg.importedRawSchema = buildCityLearnSchema(sampleCfg);
    sampleCfg.importedFileName = "citylearn_three_phase_demo/schema.json";
    setWorkflow("schema");
    setStudioConfig(sampleCfg);
    setSchemaLoaded(true);
    notify("Loaded sample 3-phase schema.json");
  };

  const handleResetSchema = () => {
    setSchemaLoaded(false);
    setStudioConfig((prev) => ({
      ...prev,
      importedRawSchema: null,
      importedFileName: null,
    }));
  };

  const handleStartBlankSchema = () => {
    const cfg = createBaseConfig("scratch");
    cfg.dataSource = "own";
    setWorkflow("schema");
    setStudioConfig(cfg);
    setSchemaLoaded(true);
    goWizardStep("name");
  };

  const importFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length || importTask.current) return;
    // Automatically open Visualize results when folders are loaded from anywhere (also preserves E2E root upload).
    setLayer("studio");
    setStudioMode("visualize");
    setIsParsing(true);
    setImportError("");
    setImportNotice("");
    setProgress({ phase: "starting", files: 0, totalFiles: files.length });
    const accepted = [];
    const task = createImportTask(files, {
      onProgress: setProgress,
      onSimulation(simulation) {
        if (
          !simulation ||
          !(simulation.kpis || simulation.series.length || simulation.quality?.diagnostics.length)
        )
          return;
        const id = simulation.id;
        accepted.push(id);
        setSimulations((current) => mergeSimulations(current, [simulation]));
        if (accepted.length === 1) setActiveId(id);
        setCompareIds((current) => unique([...current, id]).slice(0, 4));
      },
    });
    importTask.current = task;
    try {
      const batch = await task.promise;
      if (batch.rejected.length)
        setImportError(batch.rejected.map((r) => `${r.folder}: ${r.message}`).join("; "));
      if (!accepted.length && !batch.rejected.length)
        throw new Error("No simulations could be parsed from the selected files.");
    } catch (error) {
      if (error.name === "AbortError")
        setImportNotice("Import cancelled. Completed folders remain available.");
      else setImportError(error.message || "The selected folder could not be imported.");
    } finally {
      if (importTask.current === task) {
        importTask.current = null;
        setIsParsing(false);
        setProgress(null);
      }
    }
  };

  const handleFolderUpload = async (event) => {
    const { files } = event.target;
    await importFiles(files);
    event.target.value = "";
  };

  const loadBundledSampleResults = async () => {
    if (isParsing) return;
    const base = import.meta.env.BASE_URL || "./";
    try {
      setIsParsing(true);
      setImportError("");
      const manifestRes = await fetch(`${base}sample-demo/manifest.json`);
      if (!manifestRes.ok) throw new Error("Sample results could not be fetched.");
      const manifest = await manifestRes.json();
      const fetchedFiles = [];
      for (const entry of manifest) {
        for (const relPath of entry.files) {
          const res = await fetch(`${base}sample-demo/${relPath}`);
          if (!res.ok) continue;
          const blob = await res.blob();
          const fileName = relPath.split("/").pop();
          const file = new File([blob], fileName, { type: "text/csv" });
          Object.defineProperty(file, "webkitRelativePath", {
            value: `sample-demo/${relPath}`,
            configurable: true,
          });
          fetchedFiles.push(file);
        }
      }
      setIsParsing(false);
      if (fetchedFiles.length > 0) {
        await importFiles(fetchedFiles);
        notify("Loaded 2 sample simulations (Smart RBC vs Basic RBC)");
      }
    } catch (error) {
      setIsParsing(false);
      setImportError(error.message || "Could not load sample results.");
    }
  };

  const removeSimulation = (id) => {
    setSimulations((current) => current.filter((simulation) => simulation.id !== id));
    setCompareIds((current) => current.filter((compareId) => compareId !== id));
    setSelectedResultItem((current) => (current?.simulationId === id ? null : current));
    setSelectedEpisodeBySimulation((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const switchResultView = (nextView) => {
    setLastResultView(nextView);
    setView(nextView);
  };

  const enterCompareMode = () => {
    if (view !== "compare") {
      setLastResultView(view);
    }
    setView("compare");
  };

  const exitCompareMode = () => {
    setView(lastResultView || "timeseries");
  };

  const base = import.meta.env.BASE_URL || "./";
  const shellStyle = {
    "--ceramic-url": `url("${base}assets/mediterranean/ceramic.webp")`,
    "--ceramic-extra-url": `url("${base}assets/mediterranean/ceramic-extra.webp")`,
  };

  const subbarProps = (() => {
    if (studioMode === "home") {
      return {
        backLabel: "Home",
        onBack: openLanding,
        title: "CityLearn Studio",
        steps: null,
      };
    }
    if (studioMode === "visualize") {
      return {
        backLabel: "Studio",
        onBack: openStudioHome,
        title: "Results",
        centerContent:
          simulations.length > 0 ? (
            <div className="results-subbar-tabs" role="tablist" aria-label="Result views">
              {VIEW_TABS.map((tab) => {
                const Icon = tab.icon;
                const isCompareTab = tab.id === "compare";
                const disabled = isCompareTab && simulations.length < 2;
                return (
                  <button
                    key={tab.id}
                    className={view === tab.id ? "results-tab is-active" : "results-tab"}
                    type="button"
                    disabled={disabled}
                    onClick={() => (isCompareTab ? enterCompareMode() : switchResultView(tab.id))}
                    role="tab"
                    aria-selected={view === tab.id}
                  >
                    <Icon size={15} aria-hidden="true" />
                    <span>{tab.label}</span>
                    {isCompareTab && simulations.length >= 2 && (
                      <span className="results-tab-count tabular" aria-hidden="true">
                        {compareIds.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : null,
        steps: null,
        rightAction: (
          <button type="button" className="st-btn-quiet st-btn-sm" onClick={openCreateFlow}>
            <Plus size={14} aria-hidden="true" />
            New simulation
          </button>
        ),
      };
    }
    if (wizardStep === "start") {
      return {
        backLabel: "Studio",
        onBack: openStudioHome,
        title: "New simulation",
        steps: null,
      };
    }
    return {
      backLabel: "Workflows",
      onBack: () => goWizardStep("start"),
      title: "",
      steps: WORKFLOW_STEPS[workflow] || WORKFLOW_STEPS.generate,
      activeStepId: wizardStep,
      lockedFuture: workflow === "schema" && !schemaLoaded,
      onSelectStep: goWizardStep,
    };
  })();

  return (
    <div className="app-shell" data-theme={theme} style={shellStyle}>
      <input
        ref={setFolderInputRef}
        className="hidden-input"
        type="file"
        multiple
        onChange={handleFolderUpload}
        aria-label="Upload simulation folders"
      />

      <StudioHeader
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        layer={layer}
        onOpenLanding={openLanding}
        onOpenStudio={openStudioHome}
      />

      {layer === "studio" && <StudioSubbar {...subbarProps} />}

      {layer === "landing" && (
        <LandingPage
          theme={theme}
          onLaunchStudio={openStudioHome}
          onOpenResults={openVisualizeFlow}
        />
      )}

      {layer === "studio" && studioMode === "home" && (
        <StudioHome onStartCreate={openCreateFlow} onStartVisualize={openVisualizeFlow} />
      )}

      {layer === "studio" && studioMode === "create" && (
        <SimulationWizard
          workflow={workflow}
          stepId={wizardStep}
          schemaLoaded={schemaLoaded}
          config={studioConfig}
          onChangeConfig={setStudioConfig}
          onGoStep={goWizardStep}
          onStartGenerate={startGenerateWorkflow}
          onStartSchema={startSchemaWorkflow}
          onChooseBenchmark={chooseBenchmark}
          onImportSchemaFile={handleImportSchemaFile}
          onLoadSampleSchema={handleLoadSampleSchema}
          onResetSchema={handleResetSchema}
          onStartBlankSchema={handleStartBlankSchema}
          onNotify={notify}
          onOpenResults={openVisualizeFlow}
        />
      )}

      {layer === "studio" && studioMode === "visualize" && (
        <div className="studio-main-results studio-fade">
          {isParsing && (
            <ImportProgress progress={progress} onCancel={() => importTask.current?.cancel()} />
          )}
          {importNotice && (
            <p className="import-notice" role="status">
              {importNotice}
            </p>
          )}

          {simulations.length === 0 ? (
            <EmptyState
              onImport={openFilePicker}
              onLoadSample={loadBundledSampleResults}
              isParsing={isParsing}
              error={importError}
            />
          ) : (
            <div className="app-body">
              <Sidebar
                simulations={simulations}
                activeId={activeId}
                setActiveId={setActiveId}
                query={simulationQuery}
                setQuery={setSimulationQuery}
                onImport={openFilePicker}
                onRemove={removeSimulation}
                isParsing={isParsing}
                importError={importError}
                view={view}
                onEnterCompare={enterCompareMode}
                onExitCompare={exitCompareMode}
                compareReturnLabel={lastResultView === "kpis" ? "KPIs" : "Timeseries"}
                compareIds={compareIds}
                setCompareIds={setCompareIds}
              />

              <main className="workspace">
                <section className="workspace-heading-bar" aria-label="Current simulation">
                  <div className="workspace-heading-left">
                    <CeramicSprite kind={view === "compare" ? "cluster" : "community"} size={38} />
                    <div className="simulation-heading">
                      <span className="eyebrow">
                        {view === "compare" ? "KPI comparison" : "Selected simulation"}
                      </span>
                      <h2>
                        {view === "compare"
                          ? `${compareIds.length} simulations selected`
                          : activeSimulation?.name || "No simulation selected"}
                      </h2>
                    </div>
                  </div>
                </section>

                {view === "timeseries" && activeSimulation && (
                  <TimeseriesView
                    simulation={activeSimulation}
                    selectedEpisodeBySimulation={selectedEpisodeBySimulation}
                    setSelectedEpisodeBySimulation={setSelectedEpisodeBySimulation}
                    selectedResultItem={selectedResultItem}
                    setSelectedResultItem={setSelectedResultItem}
                  />
                )}

                {view === "kpis" && activeSimulation && <KpiView simulation={activeSimulation} />}

                {view === "compare" && (
                  <CompareView simulations={simulations} compareIds={compareIds} />
                )}
              </main>
            </div>
          )}
        </div>
      )}

      {toast && (
        <div className="studio-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <Footer />
    </div>
  );
}

const VIEW_TABS = [
  { id: "timeseries", label: "Timeseries", icon: BarChart3 },
  { id: "kpis", label: "KPIs", icon: Table2 },
  { id: "compare", label: "Compare", icon: GitCompareArrows },
];

export default App;
