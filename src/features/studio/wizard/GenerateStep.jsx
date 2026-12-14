import { useMemo, useState } from "react";
import { formatStepLabel } from "../../../studio/model/presets.js";
import { buildCityLearnSchema } from "../../../studio/model/schema-io.js";
import {
  buildCliCommand,
  buildCommunityYaml,
  buildPythonRunner,
} from "../../../studio/model/generator-io.js";

function triggerDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function GenerateStep({
  stepTag,
  workflow,
  config,
  onJumpStep,
  onNotify,
  onBack,
  onOpenResults,
}) {
  const [codeTab, setCodeTab] = useState("cli");

  const schemaJson = useMemo(() => JSON.stringify(buildCityLearnSchema(config), null, 2), [config]);
  const communityYaml = useMemo(() => buildCommunityYaml(config), [config]);
  const pythonRunner = useMemo(() => buildPythonRunner(config, workflow), [config, workflow]);
  const cliCmd = useMemo(
    () => buildCliCommand(workflow, config.dataSource),
    [workflow, config.dataSource],
  );

  const threePh = config.buildings.filter(
    (b) => b.electrical_service.mode === "three_phase",
  ).length;
  const totalPv = config.buildings.reduce(
    (s, b) => s + (b.pv.enabled ? Number(b.pv.nominal_power) : 0),
    0,
  );
  const totalBat = config.buildings.reduce(
    (s, b) => s + (b.electrical_storage.enabled ? Number(b.electrical_storage.capacity) : 0),
    0,
  );
  const totalChg = config.buildings.reduce((s, b) => s + b.chargers.length, 0);
  const stepLbl = formatStepLabel(config.env.seconds_per_time_step);
  const totalSteps = Math.max(
    1,
    config.env.simulation_end_time_step - config.env.simulation_start_time_step + 1,
  );
  const scenarios =
    [
      config.env.community_market.enabled ? "Local sharing" : null,
      config.env.demand_response.enabled ? "Demand response" : null,
      config.env.robustness.enabled ? "Robustness" : null,
      config.env.topology_mode === "dynamic" ? "Dynamic topology" : null,
    ]
      .filter(Boolean)
      .join(" · ") || "Normal operation";
  const baseLbl =
    config.baselineType === "none" ? "No baseline" : config.baselineType.split(".").pop();
  const ctrlLbl =
    config.controllerCategory === "none"
      ? "No controller"
      : config.controllerCategory === "custom"
        ? "Custom Python agent"
        : (config.agentType || "").split(".").pop();

  const isGenerate = workflow === "generate";
  const codeShown = codeTab === "python" ? pythonRunner : cliCmd;
  const primaryText = isGenerate ? communityYaml : schemaJson;
  const primaryFilename = isGenerate ? "community.yaml" : "schema.json";

  const copyText = (text, label) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify(label);
  };

  return (
    <section className="wizard-center studio-fade">
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">
          {isGenerate ? "Your community dataset package is ready" : "Your schema.json is ready"}
        </h1>
        <p className="wizard-sub">
          Review your configuration, jump back to adjust anything if needed, or download your files
          to run on your machine.
        </p>
      </div>

      {config.importedRawSchema && !isGenerate && (
        <div
          style={{
            padding: "13px 16px",
            borderRadius: 14,
            background: "var(--studio-tint)",
            color: "var(--accent-strong)",
            fontSize: 12.5,
          }}
        >
          ✓ <strong>Non-destructive export of {config.importedFileName || "schema.json"}:</strong>{" "}
          your visual edits are merged cleanly onto the imported schema while preserving all
          untouched original fields (observations, actions, thermal models, etc.).
        </div>
      )}

      {/* Package Card */}
      <div
        className="service-board"
        style={{
          borderColor: "var(--accent)",
          borderWidth: 1.5,
          display: "flex",
          flexDirection: "column",
          gap: 18,
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 11.5,
                fontWeight: 600,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "var(--accent-strong)",
              }}
            >
              ✓ Package generated
            </div>
            <div style={{ fontSize: 17, fontWeight: 500, marginTop: 2 }}>
              {isGenerate
                ? "Ready to build & simulate your community"
                : "Ready to run your CityLearn simulation"}
            </div>
          </div>

          <div className="seg-bar">
            <button
              type="button"
              className={`seg-btn ${codeTab === "cli" ? "is-active" : ""}`}
              onClick={() => setCodeTab("cli")}
            >
              CLI command
            </button>
            <button
              type="button"
              className={`seg-btn ${codeTab === "python" ? "is-active" : ""}`}
              onClick={() => setCodeTab("python")}
            >
              run_simulation.py
            </button>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontSize: 12,
            }}
          >
            <span style={{ color: "var(--muted)" }}>
              {codeTab === "cli"
                ? "Run in your terminal (saves outputs to ./results)"
                : "Self-contained Python runner for baseline + controller"}
            </span>
            <button
              type="button"
              onClick={() => copyText(codeShown, "Code copied")}
              style={{
                background: "transparent",
                border: 0,
                color: "var(--accent)",
                fontWeight: 600,
              }}
            >
              Copy code
            </button>
          </div>
          <pre className="studio-code">{codeShown}</pre>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            className="st-btn-primary"
            onClick={() => {
              triggerDownload(
                primaryFilename,
                primaryText,
                isGenerate ? "text/yaml;charset=utf-8" : "application/json;charset=utf-8",
              );
              onNotify(`Downloaded ${primaryFilename}`);
            }}
          >
            Download {primaryFilename}
          </button>
          <button
            type="button"
            className="st-btn-quiet"
            onClick={() => {
              triggerDownload("run_simulation.py", pythonRunner, "text/x-python;charset=utf-8");
              onNotify("Downloaded run_simulation.py");
            }}
          >
            Download run_simulation.py
          </button>
          {isGenerate && (
            <button
              type="button"
              className="st-btn-quiet"
              onClick={() => {
                triggerDownload("schema.json", schemaJson, "application/json;charset=utf-8");
                onNotify("Downloaded schema.json");
              }}
            >
              Download schema.json
            </button>
          )}
          <button
            type="button"
            onClick={() => copyText(primaryText, `${primaryFilename} copied`)}
            style={{
              background: "transparent",
              border: 0,
              fontSize: 12.5,
              fontWeight: 600,
              color: "var(--accent)",
              padding: "6px 8px",
            }}
          >
            Copy config
          </button>
        </div>

        <details className="advanced-drawer" style={{ marginTop: 4 }}>
          <summary>
            <span>Preview generated {primaryFilename}</span>
            <span className="adv-arrow">▸</span>
          </summary>
          <pre className="studio-code" style={{ marginTop: 12, maxHeight: 340 }}>
            {primaryText}
          </pre>
        </details>
      </div>

      {/* Editable Summary */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          Configuration summary (click Edit to adjust any step)
        </div>
        <div className="service-board" style={{ padding: "8px 20px" }}>
          {[
            [
              config.name,
              `${stepLbl} step · ${totalSteps.toLocaleString()} steps · ${isGenerate ? "Generated dataset" : config.dataSource === "own" ? "Your CSV / Parquet files" : "CityLearn benchmark"}`,
              "name",
            ],
            [
              "Scenarios & forecasting",
              `${scenarios} · ${config.env.derived_load_pv_method === "daily_persistence" ? "Causal forecasts" : "Oracle forecasts"}`,
              "scenarios",
            ],
            [
              `${config.buildings.length} buildings (${threePh} three-phase)`,
              `${totalPv.toFixed(1)} kW PV · ${totalBat.toFixed(1)} kWh storage · ${totalChg} EV chargers`,
              "buildings",
            ],
            [
              `${config.evFleet.length} electric vehicles`,
              config.evFleet.length
                ? config.evFleet.map((e) => `${e.id} (${e.capacity} kWh)`).join(", ")
                : "No vehicles configured",
              "evs",
            ],
            [
              "Baseline & controller",
              `Baseline: ${baseLbl} · Controller: ${ctrlLbl} · Output: ${config.env.render_file_format.toUpperCase()}`,
              "controller",
            ],
          ].map(([title, sub, targetStep]) => (
            <div key={targetStep} className="setting-row" style={{ padding: "12px 0" }}>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500 }}>{title}</div>
                <div className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
                  {sub}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onJumpStep(targetStep)}
                style={{
                  background: "transparent",
                  border: 0,
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: "var(--accent)",
                }}
              >
                Edit
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          ← Back: Adjust settings
        </button>
        <button type="button" className="st-btn-primary" onClick={onOpenResults}>
          Already ran it? Open Results →
        </button>
      </div>
    </section>
  );
}
