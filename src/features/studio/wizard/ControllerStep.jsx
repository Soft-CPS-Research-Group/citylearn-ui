import {
  BASELINE_OPTIONS,
  OBSERVATION_BUNDLES,
  RBC_OPTIONS,
  REWARD_OPTIONS,
  RL_OPTIONS,
} from "../../../studio/model/presets.js";
import { InfoTip } from "../InfoTip.jsx";

const CONTROLLER_CARDS = [
  [
    "rbc",
    "Rule-Based Controller (RBC)",
    "Smart RBC, Community Sharing RBC or EV-Aware RBC with zero training.",
  ],
  ["rl", "Built-in RL / MARL", "Train SAC, MARLISA or Tabular Q-Learning directly in CityLearn."],
  ["custom", "My own Python agent", "Connect your own Gymnasium, PettingZoo or PyTorch policy."],
  ["none", "No controller (baseline only)", "Run or export only the environment and baseline."],
];

export function ControllerStep({ stepTag, workflow, config, onChange, onBack, onNext }) {
  const selectCategory = (cat) => {
    onChange((prev) => {
      let nextAgent = prev.agentType;
      if (cat === "none") nextAgent = null;
      if (cat === "rbc") nextAgent = "citylearn.agents.baseline.RBCSmartPolicy";
      if (cat === "rl") nextAgent = "citylearn.agents.sac.SAC";
      if (cat === "custom") nextAgent = "custom";
      return { ...prev, controllerCategory: cat, agentType: nextAgent };
    });
  };

  const setBundlesPreset = (mode) => {
    onChange((prev) => {
      const next = {};
      Object.keys(prev.env.observation_bundles).forEach((k) => {
        next[k] =
          mode === "all" ? true : k === "entity_core_electrical" || k === "entity_temporal_derived";
      });
      return { ...prev, env: { ...prev.env, observation_bundles: next } };
    });
  };

  return (
    <section className="wizard-center studio-fade">
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">Baseline, controller & observations</h1>
        <p className="wizard-sub">
          Choose your reference baseline, optional controller, observation bundles and output
          format.
        </p>
      </div>

      {/* 1 · Reference baseline */}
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
          1 · Reference baseline
          <InfoTip>
            CityLearn runs a baseline by default so every KPI in Results (cost savings, peak
            reduction, self-consumption) is benchmarked against a fair reference.
          </InfoTip>
        </div>
        <div className="service-board">
          <div className="setting-row" style={{ padding: "4px 0" }}>
            <div>
              <div className="setting-label">
                Baseline run
                <InfoTip>
                  <strong>Business as Usual (BAU)</strong> models passive uncontrolled operation
                  (recommended default). You can also pick Zero Action or Basic RBC as your
                  reference.
                </InfoTip>
              </div>
              <div className="setting-hint">
                Runs by default alongside your controller for KPI comparison
              </div>
            </div>
            <select
              value={config.baselineType}
              onChange={(ev) => onChange((prev) => ({ ...prev, baselineType: ev.target.value }))}
              className="field-input"
              style={{ fontSize: 12.5 }}
            >
              {BASELINE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 2 · Controller (optional) */}
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--muted)",
          }}
        >
          2 · Controller (optional)
          <InfoTip>
            Choose the control strategy you want to evaluate against the baseline: a rule-based
            controller (RBC), a built-in RL/MARL agent, your own Python policy, or none.
          </InfoTip>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
            gap: 14,
          }}
        >
          {CONTROLLER_CARDS.map(([k, title, desc]) => (
            <div
              key={k}
              role="button"
              tabIndex={0}
              onClick={() => selectCategory(k)}
              onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && selectCategory(k)}
              className={`scenario-card ${config.controllerCategory === k ? "is-on" : ""}`}
            >
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
                <span className="check-dot">✓</span>
              </div>
              <div style={{ fontSize: 12, lineHeight: 1.5, color: "var(--muted)" }}>{desc}</div>
            </div>
          ))}
        </div>

        {config.controllerCategory !== "none" && (
          <div className="service-board">
            {config.controllerCategory === "rbc" && (
              <div className="setting-row">
                <div>
                  <div className="setting-label">
                    Rule-based strategy
                    <InfoTip>
                      <strong>Smart RBC</strong> shifts battery and EV charging to sunny/cheap
                      hours. <strong>Community RBC</strong> coordinates local sharing.
                    </InfoTip>
                  </div>
                  <div className="setting-hint">Deterministic heuristic controller</div>
                </div>
                <select
                  value={config.agentType || RBC_OPTIONS[0].value}
                  onChange={(ev) => onChange((prev) => ({ ...prev, agentType: ev.target.value }))}
                  className="field-input"
                  style={{ fontSize: 12.5 }}
                >
                  {RBC_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {config.controllerCategory === "rl" && (
              <>
                <div className="setting-row">
                  <div>
                    <div className="setting-label">
                      RL / MARL algorithm
                      <InfoTip>
                        <strong>SAC</strong> trains continuous soft actor-critic policies.{" "}
                        <strong>MARLISA</strong> adds iterative multi-agent coordination across
                        buildings.
                      </InfoTip>
                    </div>
                    <div className="setting-hint">Built-in CityLearn learning agent</div>
                  </div>
                  <select
                    value={config.agentType || RL_OPTIONS[0].value}
                    onChange={(ev) => {
                      const val = ev.target.value;
                      onChange((prev) => ({
                        ...prev,
                        agentType: val,
                        env: val.endsWith(".MARLISA")
                          ? { ...prev.env, central_agent: false }
                          : prev.env,
                      }));
                    }}
                    className="field-input"
                    style={{ fontSize: 12.5 }}
                  >
                    {RL_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="setting-row">
                  <div>
                    <div className="setting-label">
                      Reward function
                      <InfoTip>
                        Objective maximized during training: electricity cost, solar
                        self-consumption, EV readiness, comfort or outage resilience.
                      </InfoTip>
                    </div>
                    <div className="setting-hint">Training objective</div>
                  </div>
                  <select
                    value={config.rewardType}
                    onChange={(ev) =>
                      onChange((prev) => ({ ...prev, rewardType: ev.target.value }))
                    }
                    className="field-input"
                    style={{ fontSize: 12.5 }}
                  >
                    {REWARD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {config.controllerCategory === "custom" && (
              <div className="setting-row">
                <div>
                  <div className="setting-label">
                    Reward function
                    <InfoTip>
                      Reward returned by <code>env.step(actions)</code> to your Python training
                      loop.
                    </InfoTip>
                  </div>
                  <div className="setting-hint">Returned at every step in Python</div>
                </div>
                <select
                  value={config.rewardType}
                  onChange={(ev) => onChange((prev) => ({ ...prev, rewardType: ev.target.value }))}
                  className="field-input"
                  style={{ fontSize: 12.5 }}
                >
                  {REWARD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="setting-row">
              <div>
                <div className="setting-label">
                  Control architecture
                  <InfoTip>
                    Depends on how your controller coordinates buildings:{" "}
                    <strong>Decentralized</strong> runs one policy per building (MARL), while{" "}
                    <strong>Centralized</strong> controls the whole district from one agent.
                  </InfoTip>
                </div>
                <div className="setting-hint">
                  One policy per building or one central controller
                </div>
              </div>
              <div className="seg-bar">
                <button
                  type="button"
                  className={`seg-btn ${!config.env.central_agent ? "is-active" : ""}`}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, env: { ...prev.env, central_agent: false } }))
                  }
                >
                  Decentralized
                </button>
                <button
                  type="button"
                  className={`seg-btn ${config.env.central_agent ? "is-active" : ""}`}
                  onClick={() =>
                    onChange((prev) => ({ ...prev, env: { ...prev.env, central_agent: true } }))
                  }
                >
                  Centralized
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3 · Observations & output */}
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
          3 · Observations & output
        </div>
        <div className="service-board">
          <div style={{ paddingBottom: 16, borderBottom: "1px solid var(--line)" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                marginBottom: 10,
              }}
            >
              <div className="setting-label">
                Observation bundles
                <InfoTip>
                  Curated groups of observations exposed by CityLearn&apos;s Entity interface. Hover
                  any chip to see what signals it provides.
                </InfoTip>
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 11.5 }}>
                <button
                  type="button"
                  onClick={() => setBundlesPreset("all")}
                  style={{ background: "transparent", border: 0, color: "var(--accent)" }}
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={() => setBundlesPreset("minimal")}
                  style={{ background: "transparent", border: 0, color: "var(--muted)" }}
                >
                  Minimal
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {OBSERVATION_BUNDLES.map((b) => {
                const active = Boolean(config.env.observation_bundles[b.key]);
                return (
                  <button
                    key={b.key}
                    type="button"
                    className={`toggle-chip ${active ? "is-on" : ""}`}
                    onClick={() =>
                      onChange((prev) => ({
                        ...prev,
                        env: {
                          ...prev.env,
                          observation_bundles: {
                            ...prev.env.observation_bundles,
                            [b.key]: !active,
                          },
                        },
                      }))
                    }
                  >
                    <span>{active ? "✓" : "+"}</span>
                    <span>{b.label}</span>
                    <InfoTip>{b.tip}</InfoTip>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="setting-row" style={{ paddingBottom: 2 }}>
            <div>
              <div className="setting-label">
                Output file format
                <InfoTip>
                  <strong>Parquet</strong> (recommended default) is faster and ~5x smaller for
                  multi-building runs. <strong>CSV</strong> opens directly in spreadsheets. Both
                  load in Results.
                </InfoTip>
              </div>
              <div className="setting-hint">Format written by CityLearn for Results</div>
            </div>
            <div className="seg-bar">
              <button
                type="button"
                className={`seg-btn ${config.env.render_file_format === "parquet" ? "is-active" : ""}`}
                onClick={() =>
                  onChange((prev) => ({
                    ...prev,
                    env: { ...prev.env, render_file_format: "parquet" },
                  }))
                }
              >
                Parquet
              </button>
              <button
                type="button"
                className={`seg-btn ${config.env.render_file_format === "csv" ? "is-active" : ""}`}
                onClick={() =>
                  onChange((prev) => ({ ...prev, env: { ...prev.env, render_file_format: "csv" } }))
                }
              >
                CSV
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          ← Back: EVs
        </button>
        <button type="button" className="st-btn-primary" onClick={onNext}>
          {workflow === "schema" ? "Export schema →" : "Generate dataset package →"}
        </button>
      </div>
    </section>
  );
}
