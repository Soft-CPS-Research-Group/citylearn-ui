import { InfoTip } from "../InfoTip.jsx";
import { CeramicSprite } from "../StudioIcons.jsx";

export function BuildingAssetEditor({
  building,
  kind,
  assetId,
  onUpdateBuilding,
  onBackToBuilding,
}) {
  const is3Ph = building.electrical_service.mode === "three_phase";
  const phaseChoices = is3Ph ? ["L1", "L2", "L3", "all_phases"] : ["L1"];

  const backBar = (
    <div style={{ marginBottom: 8 }}>
      <button type="button" className="st-btn-quiet st-btn-sm" onClick={onBackToBuilding}>
        ← Back to {building.name}
      </button>
    </div>
  );

  const doneBar = (
    <div
      style={{
        paddingTop: 18,
        borderTop: "1px solid var(--line)",
        display: "flex",
        justifyContent: "flex-end",
      }}
    >
      <button type="button" className="st-btn-primary st-btn-sm" onClick={onBackToBuilding}>
        Done, back to {building.name}
      </button>
    </div>
  );

  if (kind === "pv") {
    const pv = building.pv;
    const es = building.electrical_service;
    return (
      <div
        className="studio-fade"
        style={{ maxWidth: 660, display: "flex", flexDirection: "column", gap: 20 }}
      >
        {backBar}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 14,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind="pv" size={48} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{building.name}</div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>Solar PV</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateBuilding((b) => ({ ...b, pv: { ...b.pv, enabled: false } }));
              onBackToBuilding();
            }}
            style={{ background: "transparent", border: 0, fontSize: 12.5, color: "var(--rose)" }}
          >
            Remove
          </button>
        </div>

        <div>
          <div className="setting-row">
            <div>
              <div className="setting-label">
                Installed capacity
                <InfoTip>
                  Peak DC/AC solar array size in kW (<code>nominal_power</code>). Used to scale
                  normalized solar profiles or cap generation.
                </InfoTip>
              </div>
              <div className="setting-hint">Peak solar output in kW</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                step={0.5}
                value={pv.nominal_power}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    pv: { ...b.pv, nominal_power: Number(ev.target.value) },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">
                Input data interpretation
                <InfoTip>
                  <strong>Normalized (W / kW):</strong> the dataset stores generation per 1 kW of
                  installed PV, so CityLearn multiplies it by your installed capacity above.
                  <br />
                  <br />
                  <strong>Measured (kWh / step):</strong> the dataset already contains real metered
                  PV energy for this building and is used directly without scaling.
                </InfoTip>
              </div>
              <div className="setting-hint">How the dataset&apos;s solar column is scaled</div>
            </div>
            <div className="seg-bar">
              <button
                type="button"
                className={`seg-btn ${pv.generation_mode === "per_kw" ? "is-active" : ""}`}
                onClick={() =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    pv: { ...b.pv, generation_mode: "per_kw" },
                  }))
                }
              >
                Normalized (W / kW)
              </button>
              <button
                type="button"
                className={`seg-btn ${pv.generation_mode === "absolute" ? "is-active" : ""}`}
                onClick={() =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    pv: { ...b.pv, generation_mode: "absolute" },
                  }))
                }
              >
                Measured (kWh / step)
              </button>
            </div>
          </div>

          {is3Ph && (
            <div className="setting-row">
              <div>
                <div className="setting-label">
                  Building PV & load phase split
                  <InfoTip>
                    In CityLearn v3, PV generation and base loads share{" "}
                    <code>electrical_service.default_split</code>: either split evenly across all 3
                    phases (Balanced 3Ø) or placed on one phase.
                  </InfoTip>
                </div>
                <div className="setting-hint">
                  In CityLearn v3, PV shares the building&apos;s default phase split
                </div>
              </div>
              <div className="seg-bar">
                {[
                  ["balanced", "Balanced 3Ø"],
                  ["L1", "L1"],
                  ["L2", "L2"],
                  ["L3", "L3"],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    className={`seg-btn ${es.default_split === val ? "is-active" : ""}`}
                    onClick={() =>
                      onUpdateBuilding((b) => ({
                        ...b,
                        electrical_service: { ...b.electrical_service, default_split: val },
                      }))
                    }
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <details className="advanced-drawer">
          <summary>
            <span>Advanced PV parameters</span>
            <span className="adv-arrow">▸</span>
          </summary>
          <div style={{ paddingTop: 14, fontSize: 12.5 }}>
            <label
              style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={pv.autosize}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    pv: { ...b.pv, autosize: ev.target.checked },
                  }))
                }
              />
              <span>
                Autosize PV from building load
                <InfoTip>
                  Automatically computes PV nominal power so annual solar generation roughly matches
                  the building&apos;s annual electricity demand, overriding the manual kW value.
                </InfoTip>
              </span>
            </label>
          </div>
        </details>

        {doneBar}
      </div>
    );
  }

  if (kind === "battery") {
    const st = building.electrical_storage;
    return (
      <div
        className="studio-fade"
        style={{ maxWidth: 660, display: "flex", flexDirection: "column", gap: 20 }}
      >
        {backBar}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 14,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind="battery" size={48} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{building.name}</div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>Battery Storage</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateBuilding((b) => ({
                ...b,
                electrical_storage: { ...b.electrical_storage, enabled: false },
              }));
              onBackToBuilding();
            }}
            style={{ background: "transparent", border: 0, fontSize: 12.5, color: "var(--rose)" }}
          >
            Remove
          </button>
        </div>

        <div>
          <div className="setting-row">
            <div>
              <div className="setting-label">
                Capacity
                <InfoTip>
                  Total energy storage capacity in kWh (<code>capacity</code>). Combined with Depth
                  of Discharge, this sets usable kWh.
                </InfoTip>
              </div>
              <div className="setting-hint">Total energy storage size</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                step={0.5}
                value={st.capacity}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      capacity: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kWh</span>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">
                Nominal power
                <InfoTip>
                  Inverter power rating in kW (<code>nominal_power</code>). Caps the maximum rate at
                  which the battery can charge or discharge in any step.
                </InfoTip>
              </div>
              <div className="setting-hint">Maximum charge / discharge rate</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                step={0.5}
                value={st.nominal_power}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      nominal_power: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">
                Phase connection
                <InfoTip>
                  Assign the battery inverter to a single phase (L1, L2 or L3) or spread its power
                  evenly across all three phases (All 3Ø).
                </InfoTip>
              </div>
              <div className="setting-hint">Electrical phase wired to this battery</div>
            </div>
            <div className="seg-bar">
              {phaseChoices.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`seg-btn ${st.phase_connection === p ? "is-active" : ""}`}
                  onClick={() =>
                    onUpdateBuilding((b) => ({
                      ...b,
                      electrical_storage: { ...b.electrical_storage, phase_connection: p },
                    }))
                  }
                >
                  {p === "all_phases" ? "All 3Ø" : p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <details className="advanced-drawer">
          <summary>
            <span>Advanced battery parameters (efficiency, DoD, initial SoC, degradation)</span>
            <span className="adv-arrow">▸</span>
          </summary>
          <div
            style={{
              paddingTop: 14,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
              fontSize: 12,
            }}
          >
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Initial SoC (0 to 1)
                <InfoTip>State of charge at step 0 (for example, 0.5 starts half full).</InfoTip>
              </span>
              <input
                type="number"
                step={0.05}
                min={0}
                max={1}
                value={st.initial_soc}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      initial_soc: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Depth of discharge (0 to 1)
                <InfoTip>
                  Maximum usable fraction of total capacity. A DoD of 0.9 reserves 10% at the
                  bottom.
                </InfoTip>
              </span>
              <input
                type="number"
                step={0.05}
                min={0.1}
                max={1}
                value={st.depth_of_discharge}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      depth_of_discharge: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Round-trip efficiency
                <InfoTip>Share of energy recovered after a full charge/discharge cycle.</InfoTip>
              </span>
              <input
                type="number"
                step={0.01}
                min={0.5}
                max={1}
                value={st.efficiency}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      efficiency: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Hourly standby loss
                <InfoTip>
                  Fraction of stored energy lost to self-discharge per hour when idle.
                </InfoTip>
              </span>
              <input
                type="number"
                step={0.001}
                min={0}
                value={st.loss_coefficient}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      loss_coefficient: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Degradation coefficient
                <InfoTip>Permanent capacity lost per full cycle (set 0 to disable ageing).</InfoTip>
              </span>
              <input
                type="number"
                step={0.00001}
                min={0}
                value={st.capacity_loss_coefficient}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    electrical_storage: {
                      ...b.electrical_storage,
                      capacity_loss_coefficient: Number(ev.target.value),
                    },
                  }))
                }
                className="field-input tabular"
              />
            </label>
          </div>
        </details>

        {doneBar}
      </div>
    );
  }

  if (kind === "charger") {
    const charger = building.chargers.find((x) => x.id === assetId);
    if (!charger) return null;
    const v2gOn = Number(charger.max_v2g) > 0;
    const patchCharger = (patch) =>
      onUpdateBuilding((b) => ({
        ...b,
        chargers: b.chargers.map((c) => (c.id === assetId ? { ...c, ...patch } : c)),
      }));

    return (
      <div
        className="studio-fade"
        style={{ maxWidth: 660, display: "flex", flexDirection: "column", gap: 20 }}
      >
        {backBar}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 14,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind="charger" size={48} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{building.name}</div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{charger.id}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateBuilding((b) => ({
                ...b,
                chargers: b.chargers.filter((c) => c.id !== assetId),
              }));
              onBackToBuilding();
            }}
            style={{ background: "transparent", border: 0, fontSize: 12.5, color: "var(--rose)" }}
          >
            Remove
          </button>
        </div>

        <div>
          <div className="setting-row">
            <div>
              <div className="setting-label">Max charging power</div>
              <div className="setting-hint">Upper charging rate (7.4 kW, 11 kW, 22 kW)</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                step={0.1}
                value={charger.max_charge}
                onChange={(ev) => patchCharger({ max_charge: Number(ev.target.value) })}
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">
                Bidirectional charging (V2G)
                <InfoTip>
                  Enables Vehicle-to-Grid / Vehicle-to-Building discharge so connected EVs can
                  supply power back when prices or loads peak.
                </InfoTip>
              </div>
              <div className="setting-hint">Allow EVs to discharge back to the building</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {v2gOn && (
                <>
                  <input
                    type="number"
                    step={0.1}
                    value={charger.max_v2g}
                    onChange={(ev) => patchCharger({ max_v2g: Number(ev.target.value) })}
                    className="field-input tabular"
                    style={{ width: 76, textAlign: "center" }}
                  />
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
                </>
              )}
              <input
                type="checkbox"
                checked={v2gOn}
                onChange={(ev) =>
                  patchCharger({ max_v2g: ev.target.checked ? charger.max_charge : 0 })
                }
              />
            </div>
          </div>

          <div className="setting-row">
            <div>
              <div className="setting-label">
                Phase connection
                <InfoTip>
                  Single-phase wallboxes (e.g. 7.4 kW) wire to L1, L2 or L3. Three-phase chargers
                  (11 kW or 22 kW) wire across All 3Ø.
                </InfoTip>
              </div>
              <div className="setting-hint">Electrical phase powering this charger</div>
            </div>
            <div className="seg-bar">
              {phaseChoices.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`seg-btn ${charger.phase === p ? "is-active" : ""}`}
                  onClick={() => patchCharger({ phase: p })}
                >
                  {p === "all_phases" ? "All 3Ø" : p}
                </button>
              ))}
            </div>
          </div>
        </div>

        <details className="advanced-drawer">
          <summary>
            <span>Advanced charger parameters (minimum power, efficiency, schedule file)</span>
            <span className="adv-arrow">▸</span>
          </summary>
          <div
            style={{
              paddingTop: 14,
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 14,
              fontSize: 12,
            }}
          >
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Min charging power (kW)
                <InfoTip>
                  Lowest stable charging rate (~1.4 kW at 6A on 1Ø, or ~4.1 kW on 3Ø). Requests
                  below this deadband pause to 0 kW.
                </InfoTip>
              </span>
              <input
                type="number"
                step={0.1}
                value={charger.min_charge}
                onChange={(ev) => patchCharger({ min_charge: Number(ev.target.value) })}
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Min V2G power (kW)
                <InfoTip>Lowest stable discharging rate when V2G is active.</InfoTip>
              </span>
              <input
                type="number"
                step={0.1}
                value={charger.min_v2g}
                onChange={(ev) => patchCharger({ min_v2g: Number(ev.target.value) })}
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Efficiency (0 to 1)
                <InfoTip>AC/DC conversion efficiency between the grid and the EV battery.</InfoTip>
              </span>
              <input
                type="number"
                step={0.01}
                value={charger.efficiency}
                onChange={(ev) => patchCharger({ efficiency: Number(ev.target.value) })}
                className="field-input tabular"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>
                Schedule file
                <InfoTip>
                  CSV or Parquet file specifying EV arrivals, departures, arrival SoC and target SoC
                  at this charger.
                </InfoTip>
              </span>
              <input
                type="text"
                value={charger.file}
                onChange={(ev) => patchCharger({ file: ev.target.value })}
                className="field-input"
              />
            </label>
          </div>
        </details>

        {doneBar}
      </div>
    );
  }

  if (kind === "hvac") {
    const h = building.hvac;
    return (
      <div
        className="studio-fade"
        style={{ maxWidth: 660, display: "flex", flexDirection: "column", gap: 20 }}
      >
        {backBar}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 14,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind="hvac" size={48} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{building.name}</div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>
                Heat Pump & Thermal Storage
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateBuilding((b) => ({ ...b, hvac: { ...b.hvac, enabled: false } }));
              onBackToBuilding();
            }}
            style={{ background: "transparent", border: 0, fontSize: 12.5, color: "var(--rose)" }}
          >
            Remove
          </button>
        </div>

        <div>
          <div className="setting-row">
            <div className="setting-label">
              Cooling power
              <InfoTip>Maximum electrical power input of the heat pump in cooling mode.</InfoTip>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                value={h.cooling_kw}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    hvac: { ...b.hvac, cooling_kw: Number(ev.target.value) },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
            </div>
          </div>
          <div className="setting-row">
            <div className="setting-label">
              Heating power
              <InfoTip>
                Maximum electrical power input of the heat pump in space heating mode.
              </InfoTip>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                value={h.heating_kw}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    hvac: { ...b.hvac, heating_kw: Number(ev.target.value) },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kW</span>
            </div>
          </div>
          <div className="setting-row">
            <div className="setting-label">
              Hot water storage tank
              <InfoTip>
                Thermal capacity of the domestic hot water (DHW) tank in kWh, enabling pre-heating
                during cheap or sunny hours.
              </InfoTip>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <input
                type="number"
                value={h.dhw_tank_kwh}
                onChange={(ev) =>
                  onUpdateBuilding((b) => ({
                    ...b,
                    hvac: { ...b.hvac, dhw_tank_kwh: Number(ev.target.value) },
                  }))
                }
                className="field-input tabular"
                style={{ width: 88, textAlign: "center" }}
              />
              <span style={{ fontSize: 12, color: "var(--muted)" }}>kWh</span>
            </div>
          </div>
        </div>

        {doneBar}
      </div>
    );
  }

  if (kind === "deferrable") {
    const d = building.deferrables.find((x) => x.id === assetId);
    if (!d) return null;
    const patchDef = (patch) =>
      onUpdateBuilding((b) => ({
        ...b,
        deferrables: b.deferrables.map((x) => (x.id === assetId ? { ...x, ...patch } : x)),
      }));

    return (
      <div
        className="studio-fade"
        style={{ maxWidth: 660, display: "flex", flexDirection: "column", gap: 20 }}
      >
        {backBar}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: 14,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind="deferrable" size={48} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>{building.name}</div>
              <h2 style={{ margin: 0, fontSize: 20, fontWeight: 500 }}>{d.id}</h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onUpdateBuilding((b) => ({
                ...b,
                deferrables: b.deferrables.filter((x) => x.id !== assetId),
              }));
              onBackToBuilding();
            }}
            style={{ background: "transparent", border: 0, fontSize: 12.5, color: "var(--rose)" }}
          >
            Remove
          </button>
        </div>

        <div>
          <div className="setting-row">
            <div className="setting-label">
              Cycle profiles file
              <InfoTip>
                CSV defining the fixed power curve of the appliance cycle once started.
              </InfoTip>
            </div>
            <input
              type="text"
              value={d.profiles}
              onChange={(ev) => patchDef({ profiles: ev.target.value })}
              className="field-input"
              style={{ width: 240 }}
            />
          </div>
          <div className="setting-row">
            <div className="setting-label">
              Flexibility schedule file
              <InfoTip>
                CSV listing the earliest start time and deadline for each requested run.
              </InfoTip>
            </div>
            <input
              type="text"
              value={d.schedule}
              onChange={(ev) => patchDef({ schedule: ev.target.value })}
              className="field-input"
              style={{ width: 240 }}
            />
          </div>
          <div className="setting-row">
            <div>
              <div className="setting-label">
                Start trigger threshold
                <InfoTip>
                  For continuous RL actions in [0, 1], the appliance starts its uninterruptible
                  cycle as soon as the agent&apos;s action exceeds this threshold.
                </InfoTip>
              </div>
              <div className="setting-hint">Action above this value starts the cycle</div>
            </div>
            <input
              type="number"
              step={0.05}
              min={0}
              max={1}
              value={d.threshold}
              onChange={(ev) => patchDef({ threshold: Number(ev.target.value) })}
              className="field-input tabular"
              style={{ width: 88, textAlign: "center" }}
            />
          </div>
        </div>

        {doneBar}
      </div>
    );
  }

  return null;
}
