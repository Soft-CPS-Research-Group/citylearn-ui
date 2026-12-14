import { useState } from "react";
import {
  EV_DIST_LABELS,
  EV_PATTERN_LABELS,
  EV_PRESETS,
  getAllChargers,
} from "../../../studio/model/presets.js";
import { InfoTip } from "../InfoTip.jsx";
import { CeramicSprite } from "../StudioIcons.jsx";

export function EvsStep({ stepTag, workflow, config, onChange, onNotify, onBack, onNext }) {
  const [expandedIdx, setExpandedIdx] = useState(null);
  const allChargers = getAllChargers(config.buildings);

  const addEvPreset = (preset) => {
    const idx = config.evFleet.length + 1;
    const defaultCharger = allChargers.length
      ? allChargers[(idx - 1) % allChargers.length].key
      : "any";
    const ev = {
      id: `EV ${idx}`,
      capacity: preset.capacity,
      power: preset.power,
      initSoc: preset.initSoc,
      targetSoc: preset.targetSoc,
      dod: preset.dod,
      eff: preset.eff,
      loss: preset.loss,
      pattern: preset.pattern,
      dailyDistance: preset.dailyDistance,
      homeCharger: defaultCharger,
      workCharger: "none",
    };
    onChange((prev) => ({ ...prev, evFleet: [...prev.evFleet, ev] }));
    onNotify(`Added ${preset.label} (${preset.capacity} kWh)`);
  };

  const patchEv = (index, patch) => {
    onChange((prev) => ({
      ...prev,
      evFleet: prev.evFleet.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }));
  };

  const duplicateEv = (index) => {
    const src = config.evFleet[index];
    if (!src) return;
    const copy = structuredClone(src);
    copy.id = `EV ${config.evFleet.length + 1}`;
    onChange((prev) => ({ ...prev, evFleet: [...prev.evFleet, copy] }));
    onNotify(`Duplicated ${src.id}`);
  };

  const removeEv = (index) => {
    onChange((prev) => ({
      ...prev,
      evFleet: prev.evFleet.filter((_, i) => i !== index),
    }));
    if (expandedIdx === index) setExpandedIdx(null);
  };

  const totalKwh = config.evFleet.reduce((s, e) => s + Number(e.capacity || 0), 0);

  return (
    <section className="wizard-center studio-fade">
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">Configure your electric vehicles</h1>
        <p className="wizard-sub">
          Add vehicles, link them to your building chargers, and choose driving & charging profiles.
        </p>
      </div>

      {/* Building Chargers ↔ EV Assignment Board */}
      {allChargers.length === 0 ? (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: 16,
            background: "var(--studio-soft)",
            color: "var(--muted)",
            fontSize: 12.5,
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <span>
            No EV chargers were added in Buildings yet. Add a charger so vehicles can plug in.
          </span>
          <button
            type="button"
            onClick={onBack}
            style={{
              background: "transparent",
              border: 0,
              fontWeight: 600,
              textDecoration: "underline",
              color: "var(--accent-strong)",
            }}
          >
            ← Go add a charger
          </button>
        </div>
      ) : (
        <div
          className="service-board"
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <div style={{ fontSize: 12.5, fontWeight: 500, color: "var(--muted)" }}>
            Building chargers & linked vehicles ({allChargers.length})
            <InfoTip>
              In CityLearn, each charger&apos;s schedule file (<code>charger_simulation</code>)
              defines which EVs plug in and when. Linking EVs here sets home/workplace sessions when
              generating datasets and highlights the matching charger schedule in your schema.
            </InfoTip>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 10,
            }}
          >
            {allChargers.map((c) => {
              const linked = config.evFleet.filter(
                (ev) => ev.homeCharger === c.key || ev.workCharger === c.key,
              );
              return (
                <div
                  key={c.key}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--studio-soft)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                    <CeramicSprite kind="charger" size={20} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 500 }}>
                        {c.bName} · {c.id}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {c.kw} kW{c.v2g ? " · V2G" : ""}
                        {workflow === "schema" ? ` · ${c.file}` : ""}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: 4,
                      justifyContent: "flex-end",
                    }}
                  >
                    {linked.length > 0 ? (
                      linked.map((ev) => (
                        <span
                          key={ev.id}
                          style={{
                            padding: "2px 8px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 600,
                            background: "var(--studio-tint)",
                            color: "var(--accent-strong)",
                          }}
                        >
                          {ev.id}
                        </span>
                      ))
                    ) : (
                      <span style={{ fontSize: 11, color: "var(--muted)" }}>Unassigned</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Add Presets */}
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
          Add a vehicle
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: 10,
          }}
        >
          {EV_PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              className="add-bldg-tile"
              style={{ alignItems: "flex-start", textAlign: "left", padding: "12px 14px" }}
              onClick={() => addEvPreset(p)}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CeramicSprite kind="ev" size={28} />
                <span style={{ fontSize: 12.5, fontWeight: 600 }}>+ {p.label}</span>
              </div>
              <span className="tabular" style={{ fontSize: 11, color: "var(--muted)" }}>
                {p.meta}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Fleet Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <span
            style={{
              fontSize: 11.5,
              fontWeight: 600,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--muted)",
            }}
          >
            Fleet ({config.evFleet.length})
          </span>
          {config.evFleet.length > 0 && (
            <span className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
              Total mobile storage: {totalKwh} kWh
            </span>
          )}
        </div>

        {config.evFleet.length === 0 ? (
          <div
            style={{
              padding: 32,
              borderRadius: 18,
              border: "1px dashed var(--studio-line-strong)",
              background: "var(--studio-surface)",
              textAlign: "center",
              fontSize: 12.5,
              color: "var(--muted)",
            }}
          >
            No electric vehicles added yet. Pick any vehicle preset above to build your fleet.
          </div>
        ) : (
          config.evFleet.map((ev, i) => {
            const isOpen = expandedIdx === i;
            const patLbl = EV_PATTERN_LABELS[ev.pattern || "commuter"];
            const distLbl = EV_DIST_LABELS[ev.dailyDistance || "typical"];
            const tgtPct = Math.round((ev.targetSoc ?? 0.8) * 100);
            const homeKey = ev.homeCharger || "any";
            const workKey = ev.workCharger || "none";

            return (
              <div
                key={`${ev.id}-${i}`}
                className="service-board"
                style={{ display: "flex", flexDirection: "column", gap: 16, padding: "16px 18px" }}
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
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <CeramicSprite kind="ev" size={40} />
                    <div>
                      <div className="editable-inline">
                        <input
                          type="text"
                          value={ev.id}
                          aria-label="Vehicle name"
                          onChange={(event) => patchEv(i, { id: event.target.value })}
                          style={{ fontSize: 14, fontWeight: 600, width: 110 }}
                        />
                        <span style={{ fontSize: 11, color: "var(--muted)" }}>✎</span>
                      </div>
                      <div className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {ev.capacity} kWh · {ev.power} kW max · {patLbl} ({distLbl}, {tgtPct}%
                        target)
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 10,
                      fontSize: 12,
                    }}
                  >
                    {allChargers.length > 0 && (
                      <label style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <span style={{ color: "var(--muted)" }}>
                          Parks at
                          <InfoTip>
                            Primary building charger where this vehicle normally plugs in (e.g.
                            overnight home charger or depot bay).
                          </InfoTip>
                        </span>
                        <select
                          value={homeKey}
                          onChange={(event) => patchEv(i, { homeCharger: event.target.value })}
                          className="field-input"
                          style={{ padding: "5px 8px", fontSize: 12 }}
                        >
                          <option value="any">Any charger (shared)</option>
                          {allChargers.map((c) => (
                            <option key={c.key} value={c.key}>
                              {c.bName} · {c.id}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    <button
                      type="button"
                      className="st-btn-quiet st-btn-sm"
                      onClick={() => setExpandedIdx(isOpen ? null : i)}
                    >
                      {isOpen ? "Hide details" : "Configure"}
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateEv(i)}
                      style={{ background: "transparent", border: 0, color: "var(--muted)" }}
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={() => removeEv(i)}
                      style={{ background: "transparent", border: 0, color: "var(--rose)" }}
                    >
                      Remove
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div
                    style={{
                      paddingTop: 16,
                      borderTop: "1px solid var(--line)",
                      display: "flex",
                      flexDirection: "column",
                      gap: 18,
                      fontSize: 12,
                    }}
                  >
                    {/* Driving & building link */}
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          color: "var(--muted)",
                        }}
                      >
                        Driving, building link & charging profile
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                          gap: 12,
                        }}
                      >
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Primary charger (home / depot)
                            <InfoTip>Main building charger where this EV normally parks.</InfoTip>
                          </span>
                          <select
                            value={homeKey}
                            onChange={(event) => patchEv(i, { homeCharger: event.target.value })}
                            className="field-input"
                          >
                            <option value="any">Shared across any charger</option>
                            {allChargers.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.bName} · {c.id} ({c.kw} kW)
                              </option>
                            ))}
                          </select>
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Secondary charger (workplace / daytime)
                            <InfoTip align="tip-right">
                              Optional second building charger in the same community (for example,
                              an office hub charger during working hours).
                            </InfoTip>
                          </span>
                          <select
                            value={workKey}
                            onChange={(event) => patchEv(i, { workCharger: event.target.value })}
                            className="field-input"
                          >
                            <option value="none">None (charges only at primary)</option>
                            {allChargers.map((c) => (
                              <option key={c.key} value={c.key}>
                                {c.bName} · {c.id} ({c.kw} kW)
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                          gap: 12,
                        }}
                      >
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Mobility profile
                            <InfoTip>
                              <strong>Commuter:</strong> away 08:00 to 18:30 on weekdays.{" "}
                              <strong>Home flexible:</strong> often parked during midday sun.{" "}
                              <strong>Commercial fleet:</strong> predictable daily depot returns.
                            </InfoTip>
                          </span>
                          <select
                            value={ev.pattern || "commuter"}
                            onChange={(event) => patchEv(i, { pattern: event.target.value })}
                            className="field-input"
                          >
                            <option value="commuter">Weekday commuter</option>
                            <option value="home">Home / daytime flexible</option>
                            <option value="night">Evening / night shift</option>
                            <option value="fleet">Commercial fleet</option>
                          </select>
                        </label>

                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Daily driving distance
                            <InfoTip>
                              Determines how much battery energy is used between departure and
                              return.
                            </InfoTip>
                          </span>
                          <div className="seg-bar is-full">
                            {[
                              ["short", "Short"],
                              ["typical", "Typical"],
                              ["long", "Long"],
                            ].map(([v, lbl]) => (
                              <button
                                key={v}
                                type="button"
                                className={`seg-btn ${(ev.dailyDistance || "typical") === v ? "is-active" : ""}`}
                                onClick={() => patchEv(i, { dailyDistance: v })}
                              >
                                {lbl}
                              </button>
                            ))}
                          </div>
                        </div>

                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Departure target SoC
                            <InfoTip align="tip-right">
                              Minimum battery level expected when departing (e.g. 80%).
                            </InfoTip>
                          </span>
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <input
                              type="number"
                              step={5}
                              min={30}
                              max={100}
                              value={tgtPct}
                              onChange={(event) =>
                                patchEv(i, {
                                  targetSoc: Math.min(
                                    1,
                                    Math.max(0.3, Number(event.target.value) / 100),
                                  ),
                                })
                              }
                              className="field-input tabular"
                              style={{ width: "100%", textAlign: "center" }}
                            />
                            <span style={{ color: "var(--muted)" }}>%</span>
                          </div>
                        </label>
                      </div>
                    </div>

                    {/* Battery specifications */}
                    <div
                      style={{
                        paddingTop: 14,
                        borderTop: "1px solid var(--line)",
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: "0.08em",
                          color: "var(--muted)",
                        }}
                      >
                        Battery specifications
                      </div>
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                          gap: 12,
                        }}
                      >
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Capacity (kWh)
                            <InfoTip>Total onboard EV battery pack size in kWh.</InfoTip>
                          </span>
                          <input
                            type="number"
                            min={5}
                            value={ev.capacity}
                            onChange={(event) =>
                              patchEv(i, { capacity: Number(event.target.value) })
                            }
                            className="field-input tabular"
                          />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Max power (kW)
                            <InfoTip>Maximum charging rate accepted by the vehicle.</InfoTip>
                          </span>
                          <input
                            type="number"
                            step={0.5}
                            min={1}
                            value={ev.power}
                            onChange={(event) => patchEv(i, { power: Number(event.target.value) })}
                            className="field-input tabular"
                          />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Initial SoC (0 to 1)
                            <InfoTip align="tip-right">
                              Fallback starting state of charge when not set by an arrival session.
                            </InfoTip>
                          </span>
                          <input
                            type="number"
                            step={0.05}
                            min={0}
                            max={1}
                            value={ev.initSoc}
                            onChange={(event) =>
                              patchEv(i, { initSoc: Number(event.target.value) })
                            }
                            className="field-input tabular"
                          />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Depth of discharge
                            <InfoTip>Usable share of the battery pack (e.g. 0.9).</InfoTip>
                          </span>
                          <input
                            type="number"
                            step={0.05}
                            min={0.2}
                            max={1}
                            value={ev.dod ?? 0.9}
                            onChange={(event) => patchEv(i, { dod: Number(event.target.value) })}
                            className="field-input tabular"
                          />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Efficiency
                            <InfoTip>
                              Internal EV battery efficiency (typically 0.90 to 0.96).
                            </InfoTip>
                          </span>
                          <input
                            type="number"
                            step={0.01}
                            min={0.6}
                            max={1}
                            value={ev.eff ?? 0.92}
                            onChange={(event) => patchEv(i, { eff: Number(event.target.value) })}
                            className="field-input tabular"
                          />
                        </label>
                        <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          <span style={{ color: "var(--muted)" }}>
                            Standby loss
                            <InfoTip align="tip-right">Hourly self-discharge when parked.</InfoTip>
                          </span>
                          <input
                            type="number"
                            step={0.001}
                            min={0}
                            value={ev.loss ?? 0.0}
                            onChange={(event) => patchEv(i, { loss: Number(event.target.value) })}
                            className="field-input tabular"
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          ← Back: Buildings
        </button>
        <button type="button" className="st-btn-primary" onClick={onNext}>
          Next: Controller →
        </button>
      </div>
    </section>
  );
}
