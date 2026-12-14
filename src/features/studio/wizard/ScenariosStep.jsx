import { InfoTip } from "../InfoTip.jsx";
import { CeramicSprite } from "../StudioIcons.jsx";

const ROBUSTNESS_MODULES = [
  ["observations", "Sensor noise, bias, frozen readings or dropped telemetry."],
  ["forecasts", "Corrupted or biased future load, solar and price predictions."],
  ["actions", "Communication delays, dropped commands or stuck setpoints."],
  ["assets", "Temporary battery, PV inverter or charger unavailability."],
];

export function ScenariosStep({ stepTag, config, onChange, onBack, onNext }) {
  const e = config.env;
  const dynOn = e.topology_mode === "dynamic";

  const toggleMarket = () =>
    onChange((prev) => ({
      ...prev,
      env: {
        ...prev.env,
        community_market: {
          ...prev.env.community_market,
          enabled: !prev.env.community_market.enabled,
        },
      },
    }));

  const toggleDr = () =>
    onChange((prev) => ({
      ...prev,
      env: {
        ...prev.env,
        demand_response: {
          ...prev.env.demand_response,
          enabled: !prev.env.demand_response.enabled,
        },
      },
    }));

  const toggleRobustness = () =>
    onChange((prev) => ({
      ...prev,
      env: {
        ...prev.env,
        robustness: { ...prev.env.robustness, enabled: !prev.env.robustness.enabled },
      },
    }));

  const toggleDynamic = () =>
    onChange((prev) => ({
      ...prev,
      env: {
        ...prev.env,
        topology_mode: prev.env.topology_mode === "dynamic" ? "static" : "dynamic",
      },
    }));

  return (
    <section className="wizard-center studio-fade">
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">Which scenarios do you want to test?</h1>
        <p className="wizard-sub">
          Click any scenario to include it in your simulation. Keep things simple or turn on
          realistic grid conditions.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 16,
        }}
      >
        {/* Local Energy Sharing */}
        <div
          role="button"
          tabIndex={0}
          onClick={toggleMarket}
          onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && toggleMarket()}
          className={`scenario-card ${e.community_market.enabled ? "is-on" : ""}`}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <CeramicSprite kind="pv" size={44} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  Local energy sharing
                  <InfoTip>
                    Allows buildings in the same community to trade surplus solar or battery energy
                    locally before exporting to the main grid, settling shared kWh at the local
                    price ratio.
                  </InfoTip>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  Buildings trade surplus solar energy locally
                </div>
              </div>
            </div>
            <span className="check-dot">✓</span>
          </div>

          {e.community_market.enabled && (
            <div
              onClick={(ev) => ev.stopPropagation()}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--line)",
                fontSize: 12,
              }}
            >
              <span style={{ color: "var(--muted)" }}>
                Local price ratio (0 to 1)
                <InfoTip>
                  Fraction of the grid import tariff paid for energy shared locally between
                  buildings (for example, 0.8 means local energy costs 80% of the grid tariff).
                </InfoTip>
              </span>
              <input
                type="number"
                step={0.05}
                min={0}
                max={1}
                value={e.community_market.local_price_ratio_to_grid_import}
                onChange={(ev) =>
                  onChange((prev) => ({
                    ...prev,
                    env: {
                      ...prev.env,
                      community_market: {
                        ...prev.env.community_market,
                        local_price_ratio_to_grid_import: Number(ev.target.value),
                      },
                    },
                  }))
                }
                className="field-input tabular"
                style={{ width: 76, padding: "4px 8px", textAlign: "center" }}
              />
            </div>
          )}
        </div>

        {/* Demand Response */}
        <div
          role="button"
          tabIndex={0}
          onClick={toggleDr}
          onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && toggleDr()}
          className={`scenario-card ${e.demand_response.enabled ? "is-on" : ""}`}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <CeramicSprite kind="meter" size={44} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  Demand response
                  <InfoTip align="tip-right">
                    Simulates grid operator (DSO) flexibility requests asking the district to reduce
                    or shift power during specific windows, scored against a pre-event baseline.
                  </InfoTip>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  Grid operator requests flexibility windows
                </div>
              </div>
            </div>
            <span className="check-dot">✓</span>
          </div>

          {e.demand_response.enabled && (
            <div
              onClick={(ev) => ev.stopPropagation()}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--line)",
                fontSize: 12,
              }}
            >
              <span style={{ color: "var(--muted)" }}>
                Pre-event baseline
                <InfoTip>
                  Window immediately before a demand response event used to estimate each
                  building&apos;s normal load baseline and measure delivered flexibility.
                </InfoTip>
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="number"
                  step={15}
                  value={Math.round(e.demand_response.baseline_window_seconds / 60)}
                  onChange={(ev) =>
                    onChange((prev) => ({
                      ...prev,
                      env: {
                        ...prev.env,
                        demand_response: {
                          ...prev.env.demand_response,
                          baseline_window_seconds: Number(ev.target.value) * 60,
                        },
                      },
                    }))
                  }
                  className="field-input tabular"
                  style={{ width: 68, padding: "4px 8px", textAlign: "center" }}
                />
                <span style={{ color: "var(--muted)" }}>min</span>
              </div>
            </div>
          )}
        </div>

        {/* Faults & Robustness */}
        <div
          role="button"
          tabIndex={0}
          onClick={toggleRobustness}
          onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && toggleRobustness()}
          className={`scenario-card ${e.robustness.enabled ? "is-on" : ""}`}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <CeramicSprite kind="cluster" size={44} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  Faults & robustness
                  <InfoTip>
                    Injects real-world operational faults defined in{" "}
                    <code>robustness_events.csv</code> to test how well controllers degrade under
                    imperfect sensing, forecasts, actuation or hardware faults.
                  </InfoTip>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  Missing sensors, noisy forecasts, delays, outages
                </div>
              </div>
            </div>
            <span className="check-dot">✓</span>
          </div>

          {e.robustness.enabled && (
            <div
              onClick={(ev) => ev.stopPropagation()}
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 6,
                paddingTop: 12,
                borderTop: "1px solid var(--line)",
              }}
            >
              {ROBUSTNESS_MODULES.map(([m, desc]) => (
                <button
                  key={m}
                  type="button"
                  className={`toggle-chip ${e.robustness[m] ? "is-on" : ""}`}
                  onClick={() =>
                    onChange((prev) => ({
                      ...prev,
                      env: {
                        ...prev.env,
                        robustness: { ...prev.env.robustness, [m]: !prev.env.robustness[m] },
                      },
                    }))
                  }
                >
                  <span>{e.robustness[m] ? "✓" : "+"}</span>
                  <span style={{ textTransform: "capitalize" }}>{m}</span>
                  <InfoTip>{desc}</InfoTip>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dynamic Membership & Assets */}
        <div
          role="button"
          tabIndex={0}
          onClick={toggleDynamic}
          onKeyDown={(ev) => (ev.key === "Enter" || ev.key === " ") && toggleDynamic()}
          className={`scenario-card ${dynOn ? "is-on" : ""}`}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <CeramicSprite kind="community" size={44} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>
                  Dynamic membership & assets
                  <InfoTip align="tip-right">
                    Enables <code>topology_mode: dynamic</code> so buildings, batteries, PV panels
                    or EV chargers can join, leave or go offline mid-episode using active masks.
                  </InfoTip>
                </div>
                <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                  Buildings or devices join and leave mid-episode
                </div>
              </div>
            </div>
            <span className="check-dot">✓</span>
          </div>
        </div>
      </div>

      {/* Forecasting single row */}
      <div
        style={{
          paddingTop: 20,
          borderTop: "1px solid var(--line)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>
            How should forecasts work?
            <InfoTip>
              <strong>Causal persistence</strong> predicts future load and solar using only past
              data (same time yesterday), avoiding data leakage. <strong>Oracle</strong> exposes
              exact future values as an upper-bound benchmark.
            </InfoTip>
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
            Choose between realistic causal predictions or perfect future values
          </div>
        </div>
        <div className="seg-bar">
          <button
            type="button"
            className={`seg-btn ${e.derived_load_pv_method === "daily_persistence" ? "is-active" : ""}`}
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                env: { ...prev.env, derived_load_pv_method: "daily_persistence" },
              }))
            }
          >
            Causal persistence
          </button>
          <button
            type="button"
            className={`seg-btn ${e.derived_load_pv_method === "actual_future" ? "is-active" : ""}`}
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                env: { ...prev.env, derived_load_pv_method: "actual_future" },
              }))
            }
          >
            Oracle (future truth)
          </button>
        </div>
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          ← Back: Name & Time
        </button>
        <button type="button" className="st-btn-primary" onClick={onNext}>
          Next: Buildings →
        </button>
      </div>
    </section>
  );
}
