import { useState } from "react";
import { computeDurationEndStep } from "../../../studio/model/presets.js";
import { InfoTip } from "../InfoTip.jsx";

const STEP_PRESETS = [
  [3600, "1 h"],
  [1800, "30 min"],
  [900, "15 min"],
  [300, "5 min"],
  [60, "1 min"],
  [15, "15 s"],
];

export function NameTimeStep({ stepTag, backLabel, config, onChange, onBack, onNext }) {
  const e = config.env;
  const isPreset = STEP_PRESETS.some(([s]) => s === e.seconds_per_time_step);
  const [customOpen, setCustomOpen] = useState(!isPreset);
  const [unit, setUnit] = useState(() => {
    const s = e.seconds_per_time_step;
    if (s >= 3600 && s % 3600 === 0) return "hr";
    if (s >= 60 && s % 60 === 0) return "min";
    return "sec";
  });

  const showCustom = customOpen || !isPreset;
  const unitMult = unit === "hr" ? 3600 : unit === "min" ? 60 : 1;
  const unitVal = Number((e.seconds_per_time_step / unitMult).toFixed(2));
  const totalSteps = Math.max(1, e.simulation_end_time_step - e.simulation_start_time_step + 1);

  const updateTimeStep = (seconds) => {
    const clamped = Math.min(86400, Math.max(1, Math.round(seconds)));
    onChange((prev) => {
      const nextEnv = { ...prev.env, seconds_per_time_step: clamped };
      if (prev.durationPreset !== "custom") {
        nextEnv.simulation_start_time_step = 0;
        nextEnv.simulation_end_time_step = computeDurationEndStep(clamped, prev.durationPreset);
      }
      return { ...prev, env: nextEnv };
    });
  };

  const applyDuration = (preset) => {
    onChange((prev) => {
      const nextEnv = { ...prev.env };
      if (preset !== "custom") {
        nextEnv.simulation_start_time_step = 0;
        nextEnv.simulation_end_time_step = computeDurationEndStep(
          prev.env.seconds_per_time_step,
          preset,
        );
      }
      return { ...prev, durationPreset: preset, env: nextEnv };
    });
  };

  return (
    <section className="wizard-narrow studio-fade">
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">Name & time resolution</h1>
        <p className="wizard-sub">
          Give your environment a clear name and choose how often the simulation steps.
        </p>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <label htmlFor="studio-env-name" style={{ fontSize: 13.5, fontWeight: 500 }}>
            Environment name
          </label>
          <input
            id="studio-env-name"
            type="text"
            value={config.name}
            onChange={(ev) => onChange((prev) => ({ ...prev, name: ev.target.value }))}
            placeholder="e.g. Porto Solar District"
            className="field-input"
            style={{ width: "100%", padding: "11px 14px", fontSize: 15 }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 13.5, fontWeight: 500 }}>
              Time step
              <InfoTip>
                Physical duration of each simulation step (<code>seconds_per_time_step</code>).
                CityLearn scales power (kW) to energy (kWh) and resamples data accordingly.
              </InfoTip>
            </span>
            <span className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
              = {e.seconds_per_time_step.toLocaleString()} seconds per time step
            </span>
          </div>

          <div className="seg-bar is-full">
            {STEP_PRESETS.map(([s, lbl]) => (
              <button
                key={s}
                type="button"
                className={`seg-btn ${!showCustom && e.seconds_per_time_step === s ? "is-active" : ""}`}
                onClick={() => {
                  setCustomOpen(false);
                  updateTimeStep(s);
                }}
              >
                {lbl}
              </button>
            ))}
            <button
              type="button"
              className={`seg-btn ${showCustom ? "is-active" : ""}`}
              onClick={() => setCustomOpen(true)}
            >
              Custom
            </button>
          </div>

          {showCustom && (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 10,
                fontSize: 12.5,
              }}
            >
              <span style={{ color: "var(--muted)" }}>Any step from 1 s to 24 h:</span>
              <input
                type="number"
                min={1}
                max={86400}
                step="any"
                value={unitVal}
                aria-label="Custom time step value"
                onChange={(ev) => {
                  const num = parseFloat(ev.target.value);
                  if (Number.isFinite(num) && num > 0) updateTimeStep(num * unitMult);
                }}
                className="field-input tabular"
                style={{ width: 92, textAlign: "center" }}
              />
              <div className="seg-bar">
                {[
                  ["sec", "Seconds"],
                  ["min", "Minutes"],
                  ["hr", "Hours"],
                ].map(([u, lbl]) => (
                  <button
                    key={u}
                    type="button"
                    className={`seg-btn ${unit === u ? "is-active" : ""}`}
                    onClick={() => setUnit(u)}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 13.5, fontWeight: 500 }}>
              Simulation length
              <InfoTip>
                Total horizon simulated per episode. Pick a preset or switch to{" "}
                <strong>Custom</strong> to slice exact start and end time steps from your dataset.
              </InfoTip>
            </span>
            <span className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
              {totalSteps.toLocaleString()} steps
            </span>
          </div>

          <div className="seg-bar is-full">
            {[
              ["week", "1 week"],
              ["month", "1 month"],
              ["year", "1 year"],
              ["custom", "Custom"],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                className={`seg-btn ${config.durationPreset === k ? "is-active" : ""}`}
                onClick={() => applyDuration(k)}
              >
                {lbl}
              </button>
            ))}
          </div>

          {config.durationPreset === "custom" && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: 12,
                paddingTop: 6,
                fontSize: 12,
              }}
            >
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "var(--muted)" }}>
                  Start date
                  <InfoTip>
                    Calendar origin for step 0, used to align timestamps, weekdays and exported
                    results.
                  </InfoTip>
                </span>
                <input
                  type="text"
                  value={e.start_date}
                  onChange={(ev) =>
                    onChange((prev) => ({
                      ...prev,
                      env: { ...prev.env, start_date: ev.target.value },
                    }))
                  }
                  className="field-input tabular"
                />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "var(--muted)" }}>Start step</span>
                <input
                  type="number"
                  value={e.simulation_start_time_step}
                  onChange={(ev) =>
                    onChange((prev) => ({
                      ...prev,
                      env: { ...prev.env, simulation_start_time_step: Number(ev.target.value) },
                    }))
                  }
                  className="field-input tabular"
                />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "var(--muted)" }}>End step</span>
                <input
                  type="number"
                  value={e.simulation_end_time_step}
                  onChange={(ev) =>
                    onChange((prev) => ({
                      ...prev,
                      env: { ...prev.env, simulation_end_time_step: Number(ev.target.value) },
                    }))
                  }
                  className="field-input tabular"
                />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ color: "var(--muted)" }}>
                  Random seed
                  <InfoTip align="tip-right">
                    Fixes random number generation so stochastic outages, fault events and RL
                    experiments are 100% reproducible.
                  </InfoTip>
                </span>
                <input
                  type="number"
                  value={e.random_seed}
                  onChange={(ev) =>
                    onChange((prev) => ({
                      ...prev,
                      env: { ...prev.env, random_seed: Number(ev.target.value) },
                    }))
                  }
                  className="field-input tabular"
                />
              </label>
            </div>
          )}
        </div>
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          {backLabel}
        </button>
        <button type="button" className="st-btn-primary" onClick={onNext}>
          Next: Scenarios →
        </button>
      </div>
    </section>
  );
}
