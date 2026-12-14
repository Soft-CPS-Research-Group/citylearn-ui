import { useState } from "react";
import { BUILDING_PROFILES_BY_TYPE, makeBuilding } from "../../../studio/model/presets.js";
import { inspectCsvText } from "../../../studio/model/csv-inspect.js";
import { InfoTip } from "../InfoTip.jsx";
import { CeramicSprite } from "../StudioIcons.jsx";
import { BuildingAssetEditor } from "./BuildingAssetEditor.jsx";

function buildingAssetsList(b) {
  const list = [];
  const is3Ph = b.electrical_service.mode === "three_phase";
  const splitLbl =
    b.electrical_service.default_split === "balanced" ? "3Ø" : b.electrical_service.default_split;
  const phLbl = (p) => (p === "all_phases" ? "3Ø" : p);
  if (b.pv.enabled) {
    list.push({
      kind: "pv",
      id: "pv",
      label: "Solar PV",
      meta: `${b.pv.nominal_power} kW`,
      phaseBadge: is3Ph ? splitLbl : null,
    });
  }
  if (b.electrical_storage.enabled) {
    list.push({
      kind: "battery",
      id: "battery",
      label: "Battery",
      meta: `${b.electrical_storage.capacity} kWh · ${b.electrical_storage.nominal_power} kW`,
      phaseBadge: is3Ph ? phLbl(b.electrical_storage.phase_connection) : null,
    });
  }
  b.chargers.forEach((c) =>
    list.push({
      kind: "charger",
      id: c.id,
      label: c.id,
      meta: `${c.max_charge} kW${Number(c.max_v2g) > 0 ? " · V2G" : ""}`,
      phaseBadge: is3Ph ? phLbl(c.phase) : null,
    }),
  );
  if (b.hvac.enabled) {
    list.push({
      kind: "hvac",
      id: "hvac",
      label: "Heat pump",
      meta: `${b.hvac.cooling_kw} kW`,
      phaseBadge: is3Ph ? splitLbl : null,
    });
  }
  b.deferrables.forEach((d) =>
    list.push({
      kind: "deferrable",
      id: d.id,
      label: d.id,
      meta: "Appliance",
      phaseBadge: is3Ph ? splitLbl : null,
    }),
  );
  return list;
}

export function BuildingsStep({ stepTag, workflow, config, onChange, onNotify, onBack, onNext }) {
  const [selected, setSelected] = useState(() => ({
    kind: "building",
    id: config.buildings[0]?.id || null,
  }));

  const activeBldgId = selected.kind === "asset" ? selected.buildingId : selected.id;
  const activeBuilding =
    config.buildings.find((b) => b.id === activeBldgId) || config.buildings[0] || null;

  const updateBuilding = (bId, updater) => {
    onChange((prev) => ({
      ...prev,
      buildings: prev.buildings.map((b) => (b.id === bId ? updater(b) : b)),
    }));
  };

  const addBuilding = (type) => {
    const labels = { house: "House", apartment: "Apartment", shop: "Shop", factory: "Office Hub" };
    const id = `B${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 9)}`;
    const nextNum = config.buildings.length + 1;
    const b = makeBuilding(id, `${labels[type]} ${nextNum}`, type, {
      expanded: true,
      threePhase: type === "factory",
    });
    onChange((prev) => ({ ...prev, buildings: [...prev.buildings, b] }));
    setSelected({ kind: "building", id: b.id });
    onNotify(`Added ${b.name}`);
  };

  const duplicateBuilding = (src) => {
    const copy = structuredClone(src);
    copy.id = `B${Date.now().toString().slice(-4)}${Math.floor(Math.random() * 9)}`;
    copy.name = `${src.name} (copy)`;
    copy.expanded = true;
    onChange((prev) => ({ ...prev, buildings: [...prev.buildings, copy] }));
    setSelected({ kind: "building", id: copy.id });
    onNotify(`Duplicated ${src.name}`);
  };

  const removeBuilding = (bId) => {
    if (config.buildings.length <= 1) {
      onNotify("At least one building is required");
      return;
    }
    const remaining = config.buildings.filter((b) => b.id !== bId);
    onChange((prev) => ({ ...prev, buildings: remaining }));
    setSelected({ kind: "building", id: remaining[0].id });
  };

  const inspectFile = (file, onMeta) => {
    if (!file) return;
    if (file.name.toLowerCase().endsWith(".csv")) {
      const reader = new FileReader();
      reader.onload = () => onMeta(inspectCsvText(reader.result));
      reader.readAsText(file);
    } else {
      const rows = Math.max(
        1,
        config.env.simulation_end_time_step - config.env.simulation_start_time_step + 1,
      );
      onMeta({ rows, cols: 12, hasSolar: true });
    }
  };

  const renderBuildingOverview = (b) => {
    const es = b.electrical_service;
    const is3Ph = es.mode === "three_phase";
    const assets = buildingAssetsList(b);
    const wired = [];
    if (b.electrical_storage.enabled) {
      wired.push({
        kind: "battery",
        id: "bess",
        label: "Battery",
        kw: Number(b.electrical_storage.nominal_power) || 0,
        phase: is3Ph ? b.electrical_storage.phase_connection : "L1",
      });
    }
    b.chargers.forEach((c) => {
      wired.push({
        kind: "charger",
        id: c.id,
        label: c.id,
        kw: Number(c.max_charge) || 0,
        phase: is3Ph ? c.phase : "L1",
      });
    });

    const profGroup = BUILDING_PROFILES_BY_TYPE[b.type] || BUILDING_PROFILES_BY_TYPE.house;
    const profOpt = profGroup.options.find((o) => o.id === b.siteArchetype) || profGroup.options[0];
    const estDailyKwh = Math.round(
      profOpt.dailyKwh *
        (b.profileIntensity === "high" ? 1.35 : b.profileIntensity === "low" ? 0.7 : 1),
    );

    const setPhaseMode = (mode) => {
      updateBuilding(b.id, (cur) => ({
        ...cur,
        electrical_service: {
          ...cur.electrical_service,
          mode,
          default_split: mode === "single_phase" ? "L1" : cur.electrical_service.default_split,
        },
        electrical_storage:
          mode === "single_phase"
            ? { ...cur.electrical_storage, phase_connection: "L1" }
            : cur.electrical_storage,
        chargers:
          mode === "single_phase" ? cur.chargers.map((c) => ({ ...c, phase: "L1" })) : cur.chargers,
      }));
    };

    return (
      <div className="studio-fade" style={{ display: "flex", flexDirection: "column", gap: 26 }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 16,
            paddingBottom: 16,
            borderBottom: "1px solid var(--line)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <CeramicSprite kind={b.type} size={56} />
            <div>
              <div style={{ fontSize: 12, color: "var(--muted)", textTransform: "capitalize" }}>
                {b.type}
              </div>
              <div className="editable-inline">
                <input
                  type="text"
                  value={b.name}
                  size={Math.max(8, (b.name || "").length + 1)}
                  aria-label="Building name"
                  onChange={(ev) =>
                    updateBuilding(b.id, (cur) => ({ ...cur, name: ev.target.value }))
                  }
                  style={{
                    fontSize: 22,
                    fontWeight: 500,
                    width: "auto",
                    minWidth: 90,
                    maxWidth: 280,
                  }}
                />
                <span style={{ fontSize: 12, color: "var(--muted)" }}>✎</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              type="button"
              className="st-btn-quiet st-btn-sm"
              onClick={() => duplicateBuilding(b)}
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={() => removeBuilding(b.id)}
              style={{
                background: "transparent",
                border: 0,
                fontSize: 12.5,
                color: "var(--rose)",
                padding: "4px 8px",
              }}
            >
              Remove
            </button>
          </div>
        </div>

        {/* Equipment */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div className="setting-label">
              Equipment
              <InfoTip>
                Distributed energy resources installed in this building. Uncontrollable base load
                comes from the building&apos;s data or demand profile; add PV, storage, EV chargers,
                heat pumps or deferrable appliances here.
              </InfoTip>
            </div>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>
              Click any device to edit parameters
            </span>
          </div>

          {assets.length > 0 ? (
            <div className="asset-grid">
              {assets.map((a) => (
                <button
                  key={`${a.kind}-${a.id}`}
                  type="button"
                  className="asset-tile"
                  onClick={() =>
                    setSelected({
                      kind: "asset",
                      buildingId: b.id,
                      assetKind: a.kind,
                      assetId: a.id,
                    })
                  }
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
                    <CeramicSprite kind={a.kind} size={42} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 13.5, fontWeight: 500 }}>{a.label}</span>
                        {a.phaseBadge && (
                          <span
                            className="tabular"
                            style={{
                              fontSize: 10.5,
                              fontWeight: 600,
                              padding: "1px 6px",
                              borderRadius: 6,
                              background: "var(--studio-tint)",
                              color: "var(--accent-strong)",
                            }}
                          >
                            {a.phaseBadge}
                          </span>
                        )}
                      </div>
                      <div className="tabular" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {a.meta}
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: 12, color: "var(--muted)", flexShrink: 0 }}>Edit →</span>
                </button>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, fontSize: 12.5, color: "var(--muted)" }}>
              No equipment installed yet. Add devices below.
            </p>
          )}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {!b.pv.enabled && (
              <button
                type="button"
                className="add-equip-btn"
                onClick={() => {
                  updateBuilding(b.id, (cur) => ({
                    ...cur,
                    expanded: true,
                    pv: { ...cur.pv, enabled: true },
                  }));
                  onNotify("Added Solar PV. Click it to fine-tune parameters.");
                }}
              >
                <CeramicSprite kind="pv" size={22} />+ Solar PV
              </button>
            )}
            {!b.electrical_storage.enabled && (
              <button
                type="button"
                className="add-equip-btn"
                onClick={() => {
                  updateBuilding(b.id, (cur) => ({
                    ...cur,
                    expanded: true,
                    electrical_storage: { ...cur.electrical_storage, enabled: true },
                  }));
                  onNotify("Added Battery. Click it to fine-tune parameters.");
                }}
              >
                <CeramicSprite kind="battery" size={22} />+ Battery
              </button>
            )}
            <button
              type="button"
              className="add-equip-btn"
              onClick={() => {
                const cid = `Charger ${b.chargers.length + 1}`;
                updateBuilding(b.id, (cur) => ({
                  ...cur,
                  expanded: true,
                  chargers: [
                    ...cur.chargers,
                    {
                      id: cid,
                      file: `charger_${cur.chargers.length + 1}.parquet`,
                      max_charge: 7.4,
                      min_charge: 1.4,
                      max_v2g: 0,
                      min_v2g: 0,
                      efficiency: 0.95,
                      phase: "L1",
                    },
                  ],
                }));
                onNotify(`Added ${cid}. Click it to fine-tune parameters.`);
              }}
            >
              <CeramicSprite kind="charger" size={22} />+ EV Charger
            </button>
            {!b.hvac.enabled && (
              <button
                type="button"
                className="add-equip-btn"
                onClick={() => {
                  updateBuilding(b.id, (cur) => ({
                    ...cur,
                    expanded: true,
                    hvac: { ...cur.hvac, enabled: true },
                  }));
                  onNotify("Added Heat pump. Click it to fine-tune parameters.");
                }}
              >
                <CeramicSprite kind="hvac" size={22} />+ Heat pump
              </button>
            )}
            <button
              type="button"
              className="add-equip-btn"
              onClick={() => {
                const did = `Appliance ${b.deferrables.length + 1}`;
                updateBuilding(b.id, (cur) => ({
                  ...cur,
                  expanded: true,
                  deferrables: [
                    ...cur.deferrables,
                    { id: did, profiles: "profiles.csv", schedule: "schedule.csv", threshold: 0.5 },
                  ],
                }));
                onNotify(`Added ${did}. Click it to fine-tune parameters.`);
              }}
            >
              <CeramicSprite kind="deferrable" size={22} />+ Appliance
            </button>
          </div>
        </div>

        {/* Electrical connection & phase limits */}
        <div
          className="service-board"
          style={{ display: "flex", flexDirection: "column", gap: 20 }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 14,
            }}
          >
            <div>
              <div className="setting-label">
                Electrical connection & phases
                <InfoTip>
                  Enforces active power import and export limits at the building meter and per phase
                  (L1, L2, L3). Requests above the limit are proportionally clipped by CityLearn.
                </InfoTip>
              </div>
              <div className="setting-hint">
                Set line power limits and choose which phase each asset connects to
              </div>
            </div>
            <div className="seg-bar">
              <button
                type="button"
                className={`seg-btn ${!is3Ph ? "is-active" : ""}`}
                onClick={() => setPhaseMode("single_phase")}
              >
                Single-phase (1Ø)
              </button>
              <button
                type="button"
                className={`seg-btn ${is3Ph ? "is-active" : ""}`}
                onClick={() => setPhaseMode("three_phase")}
              >
                Three-phase (3Ø)
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="phase-table tabular">
              <thead>
                <tr>
                  <th style={{ width: 96 }}>Line</th>
                  <th>Import limit</th>
                  <th>Export limit</th>
                  <th>Connected</th>
                  <th>Wired on line</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ fontWeight: 600 }}>Total</td>
                  <td>
                    <span className="phase-kw-cell">
                      <input
                        type="number"
                        step={0.5}
                        value={es.total_import_kw}
                        onChange={(ev) =>
                          updateBuilding(b.id, (cur) => ({
                            ...cur,
                            electrical_service: {
                              ...cur.electrical_service,
                              total_import_kw: Number(ev.target.value),
                            },
                          }))
                        }
                        className="field-input tabular"
                        style={{ width: 68, padding: "4px 6px", textAlign: "center" }}
                      />
                      <span style={{ color: "var(--muted)" }}>kW</span>
                    </span>
                  </td>
                  <td>
                    <span className="phase-kw-cell">
                      <input
                        type="number"
                        step={0.5}
                        value={es.total_export_kw}
                        onChange={(ev) =>
                          updateBuilding(b.id, (cur) => ({
                            ...cur,
                            electrical_service: {
                              ...cur.electrical_service,
                              total_export_kw: Number(ev.target.value),
                            },
                          }))
                        }
                        className="field-input tabular"
                        style={{ width: 68, padding: "4px 6px", textAlign: "center" }}
                      />
                      <span style={{ color: "var(--muted)" }}>kW</span>
                    </span>
                  </td>
                  <td style={{ color: "var(--muted)", whiteSpace: "nowrap" }}>
                    {wired.reduce((s, a) => s + a.kw, 0).toFixed(1)} kW
                  </td>
                  <td style={{ color: "var(--muted)" }}>
                    {is3Ph ? "3-phase supply" : "1-phase supply"}
                  </td>
                </tr>

                {(is3Ph ? ["L1", "L2", "L3"] : ["L1"]).map((ph) => {
                  const limit = Number(es.per_phase[ph].import_kw) || 0;
                  const onPh = wired.filter(
                    (a) => a.phase === ph || (is3Ph && a.phase === "all_phases"),
                  );
                  const connectedKw = onPh.reduce(
                    (sum, a) => sum + (a.phase === "all_phases" && is3Ph ? a.kw / 3 : a.kw),
                    0,
                  );
                  const pct =
                    limit > 0 ? Math.min(100, Math.round((connectedKw / limit) * 100)) : 0;
                  const over = limit > 0 && connectedKw > limit;
                  const pvOnPh =
                    es.default_split === ph || (is3Ph && es.default_split === "balanced") || !is3Ph;

                  return (
                    <tr key={ph}>
                      <td style={{ fontWeight: 600, color: "var(--accent-strong)" }}>Phase {ph}</td>
                      <td>
                        <span className="phase-kw-cell">
                          <input
                            type="number"
                            step={0.5}
                            value={es.per_phase[ph].import_kw}
                            onChange={(ev) =>
                              updateBuilding(b.id, (cur) => ({
                                ...cur,
                                electrical_service: {
                                  ...cur.electrical_service,
                                  per_phase: {
                                    ...cur.electrical_service.per_phase,
                                    [ph]: {
                                      ...cur.electrical_service.per_phase[ph],
                                      import_kw: Number(ev.target.value),
                                    },
                                  },
                                },
                              }))
                            }
                            className="field-input tabular"
                            style={{ width: 68, padding: "4px 6px", textAlign: "center" }}
                          />
                          <span style={{ color: "var(--muted)" }}>kW</span>
                        </span>
                      </td>
                      <td>
                        <span className="phase-kw-cell">
                          <input
                            type="number"
                            step={0.5}
                            value={es.per_phase[ph].export_kw}
                            onChange={(ev) =>
                              updateBuilding(b.id, (cur) => ({
                                ...cur,
                                electrical_service: {
                                  ...cur.electrical_service,
                                  per_phase: {
                                    ...cur.electrical_service.per_phase,
                                    [ph]: {
                                      ...cur.electrical_service.per_phase[ph],
                                      export_kw: Number(ev.target.value),
                                    },
                                  },
                                },
                              }))
                            }
                            className="field-input tabular"
                            style={{ width: 68, padding: "4px 6px", textAlign: "center" }}
                          />
                          <span style={{ color: "var(--muted)" }}>kW</span>
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div
                            style={{
                              width: 52,
                              height: 6,
                              borderRadius: 999,
                              background: "var(--studio-soft)",
                              overflow: "hidden",
                              flexShrink: 0,
                            }}
                          >
                            <div
                              style={{
                                width: `${pct}%`,
                                height: "100%",
                                background: over ? "var(--amber)" : "var(--accent)",
                              }}
                            />
                          </div>
                          <span
                            style={{
                              color: over ? "var(--amber)" : "var(--muted)",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {connectedKw.toFixed(1)} kW
                          </span>
                        </div>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                          {onPh.map((a) => (
                            <span
                              key={`${a.kind}-${a.id}`}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "2px 8px",
                                borderRadius: 999,
                                fontSize: 11,
                                background: "var(--studio-soft)",
                              }}
                            >
                              <CeramicSprite kind={a.kind} size={14} />
                              {a.label}
                            </span>
                          ))}
                          {b.pv.enabled && pvOnPh && (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "2px 8px",
                                borderRadius: 999,
                                fontSize: 11,
                                background: "var(--studio-tint)",
                                color: "var(--accent-strong)",
                              }}
                            >
                              <CeramicSprite kind="pv" size={14} />
                              Solar PV
                            </span>
                          )}
                          {onPh.length === 0 && !(b.pv.enabled && pvOnPh) && (
                            <span style={{ color: "var(--muted)" }}>Base loads only</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {is3Ph && (
            <div style={{ paddingTop: 14, borderTop: "1px solid var(--line)" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "baseline",
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    fontSize: 11.5,
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "var(--muted)",
                  }}
                >
                  Wire assets to phases
                  <InfoTip>
                    Assign each controllable asset to L1, L2, L3 or balanced across All 3Ø. If
                    requests on any single phase exceed its limit, CityLearn proportionally clips
                    power on that phase.
                  </InfoTip>
                </div>
                <span style={{ fontSize: 11.5, color: "var(--muted)" }}>
                  Switch any device to see L1, L2 and L3 update above
                </span>
              </div>

              {wired.map((a) => (
                <div
                  key={`${a.kind}-${a.id}`}
                  className="setting-row"
                  style={{ padding: "10px 0" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
                    <CeramicSprite kind={a.kind} size={26} />
                    <span style={{ fontWeight: 500 }}>{a.label}</span>
                    <span className="tabular" style={{ color: "var(--muted)" }}>
                      {a.kw} kW
                    </span>
                  </div>
                  <div className="seg-bar">
                    {[
                      ["L1", "L1"],
                      ["L2", "L2"],
                      ["L3", "L3"],
                      ["all_phases", "All 3Ø"],
                    ].map(([val, lbl]) => (
                      <button
                        key={val}
                        type="button"
                        className={`seg-btn ${a.phase === val ? "is-active" : ""}`}
                        onClick={() => {
                          if (a.kind === "battery") {
                            updateBuilding(b.id, (cur) => ({
                              ...cur,
                              electrical_storage: {
                                ...cur.electrical_storage,
                                phase_connection: val,
                              },
                            }));
                          } else {
                            updateBuilding(b.id, (cur) => ({
                              ...cur,
                              chargers: cur.chargers.map((c) =>
                                c.id === a.id ? { ...c, phase: val } : c,
                              ),
                            }));
                          }
                        }}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              ))}

              <div className="setting-row" style={{ padding: "10px 0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 12.5 }}>
                  <CeramicSprite kind="pv" size={26} />
                  <div>
                    <div style={{ fontWeight: 500 }}>
                      {b.pv.enabled
                        ? `Solar PV (${b.pv.nominal_power} kW) & building loads`
                        : "Building base & HVAC loads"}
                      <InfoTip>
                        Controls <code>electrical_service.default_split</code>.{" "}
                        <strong>Balanced 3Ø</strong> divides PV and base loads equally across L1, L2
                        and L3 (1/3 each). Choosing <strong>L1</strong>, <strong>L2</strong> or{" "}
                        <strong>L3</strong> puts them on a single phase.
                      </InfoTip>
                    </div>
                    <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                      In CityLearn v3, PV and base loads follow the building default split
                    </div>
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
                        updateBuilding(b.id, (cur) => ({
                          ...cur,
                          electrical_service: { ...cur.electrical_service, default_split: val },
                        }))
                      }
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Workflow-specific section: Demand Profile (Generate) vs Own Data Files (Schema) */}
        {workflow === "generate" ? (
          <div
            className="service-board"
            style={{ display: "flex", flexDirection: "column", gap: 18 }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div>
                <div className="setting-label">
                  {profGroup.title}
                  <InfoTip>
                    Tailored specifically for this building type. Shapes the synthetic electricity,
                    hot water and HVAC load curves generated for this building.
                  </InfoTip>
                </div>
                <div className="setting-hint">
                  Occupancy pattern, demand intensity and thermal profile
                </div>
              </div>
              <span
                className="tabular"
                style={{
                  fontSize: 12,
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: "var(--studio-tint)",
                  color: "var(--accent-strong)",
                }}
              >
                ~{estDailyKwh} kWh/day ·{" "}
                {b.profileSchedule === "daytime"
                  ? "Daytime peak"
                  : b.profileSchedule === "flat_24h"
                    ? "24/7 flat"
                    : "Morning & evening peak"}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 14,
                fontSize: 12,
              }}
            >
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "var(--muted)" }}>
                  Profile subtype
                  <InfoTip>
                    Matches the building type you selected on the left (House, Apartment, Shop or
                    Office Hub).
                  </InfoTip>
                </span>
                <select
                  value={profOpt.id}
                  onChange={(ev) =>
                    updateBuilding(b.id, (cur) => ({ ...cur, siteArchetype: ev.target.value }))
                  }
                  className="field-input"
                >
                  {profGroup.options.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "var(--muted)" }}>
                  Demand intensity
                  <InfoTip align="tip-right">
                    Scales daily electricity consumption up or down relative to a typical building
                    of this type.
                  </InfoTip>
                </span>
                <div className="seg-bar is-full">
                  {[
                    ["low", "Low"],
                    ["medium", "Medium"],
                    ["high", "High"],
                  ].map(([v, lbl]) => (
                    <button
                      key={v}
                      type="button"
                      className={`seg-btn ${b.profileIntensity === v ? "is-active" : ""}`}
                      onClick={() =>
                        updateBuilding(b.id, (cur) => ({ ...cur, profileIntensity: v }))
                      }
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "var(--muted)" }}>
                  Peak occupancy window
                  <InfoTip>
                    Controls when daily electricity demand peaks: residential morning/evening,
                    business hours, or flat 24/7 operation.
                  </InfoTip>
                </span>
                <div className="seg-bar is-full">
                  {[
                    ["morning_evening", "Morn / Eve"],
                    ["daytime", "Daytime"],
                    ["flat_24h", "24/7"],
                  ].map(([v, lbl]) => (
                    <button
                      key={v}
                      type="button"
                      className={`seg-btn ${b.profileSchedule === v ? "is-active" : ""}`}
                      onClick={() =>
                        updateBuilding(b.id, (cur) => ({ ...cur, profileSchedule: v }))
                      }
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ color: "var(--muted)" }}>
                  Thermal & HVAC sensitivity
                  <InfoTip align="tip-right">
                    How strongly outdoor weather drives heating, cooling and domestic hot water
                    load.
                  </InfoTip>
                </span>
                <div className="seg-bar is-full">
                  {[
                    ["mild", "Mild"],
                    ["standard", "Standard"],
                    ["high", "High"],
                  ].map(([v, lbl]) => (
                    <button
                      key={v}
                      type="button"
                      className={`seg-btn ${b.profileThermal === v ? "is-active" : ""}`}
                      onClick={() => updateBuilding(b.id, (cur) => ({ ...cur, profileThermal: v }))}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          config.dataSource === "own" && (
            <div
              className="service-board"
              style={{ display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <div className="setting-label">
                  Building data file
                  <InfoTip>
                    Enter the filename referenced in <code>schema.json</code> (works even if files
                    live on a remote server), or click <strong>Inspect local file</strong> to fill
                    the name and check columns locally in your browser without uploading anything.
                  </InfoTip>
                </div>
                <div className="setting-hint">
                  Type the filename directly or pick a local CSV / Parquet file to verify headers
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                <input
                  type="text"
                  value={b.energy_simulation}
                  onChange={(ev) =>
                    updateBuilding(b.id, (cur) => ({ ...cur, energy_simulation: ev.target.value }))
                  }
                  placeholder="Building_1.csv"
                  className="field-input"
                  style={{ flex: 1, minWidth: 200, fontFamily: "monospace", fontSize: 12.5 }}
                />
                <label className="st-btn-quiet st-btn-sm" style={{ cursor: "pointer" }}>
                  Inspect local file
                  <input
                    type="file"
                    accept=".csv,.parquet,.pq"
                    className="hidden-input"
                    onChange={(ev) => {
                      const file = ev.target.files?.[0];
                      if (!file) return;
                      inspectFile(file, (meta) => {
                        updateBuilding(b.id, (cur) => ({
                          ...cur,
                          energy_simulation: file.name,
                          dataFileMeta: meta,
                        }));
                        onNotify(`Verified ${file.name} (${meta.rows.toLocaleString()} rows)`);
                      });
                      ev.target.value = "";
                    }}
                  />
                </label>
              </div>
              {b.dataFileMeta && (
                <div
                  style={{
                    fontSize: 12,
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: "var(--studio-tint)",
                    color: "var(--accent-strong)",
                  }}
                >
                  ✓ Verified locally: {b.dataFileMeta.rows.toLocaleString()} rows ·{" "}
                  {b.dataFileMeta.cols} columns
                  {b.dataFileMeta.hasSolar ? " · solar column detected" : ""}
                </div>
              )}

              <div
                style={{
                  paddingTop: 12,
                  borderTop: "1px solid var(--line)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                  gap: 10,
                  fontSize: 12,
                }}
              >
                {[
                  ["weather", "Weather"],
                  ["pricing", "Pricing"],
                  ["carbon_intensity", "Carbon intensity"],
                ].map(([k, lbl]) => (
                  <div key={k} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span style={{ color: "var(--muted)" }}>{lbl}</span>
                      <label style={{ color: "var(--accent)", cursor: "pointer", fontSize: 11 }}>
                        Inspect
                        <input
                          type="file"
                          accept=".csv,.parquet,.pq"
                          className="hidden-input"
                          onChange={(ev) => {
                            const file = ev.target.files?.[0];
                            if (!file) return;
                            inspectFile(file, (meta) => {
                              onChange((prev) => ({
                                ...prev,
                                sharedFiles: { ...prev.sharedFiles, [k]: file.name },
                                sharedFileMeta: { ...prev.sharedFileMeta, [k]: meta },
                                buildings: prev.buildings.map((x) => ({ ...x, [k]: file.name })),
                              }));
                              onNotify(`Attached ${file.name} for all buildings`);
                            });
                            ev.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={config.sharedFiles[k]}
                      onChange={(ev) => {
                        const val = ev.target.value;
                        onChange((prev) => ({
                          ...prev,
                          sharedFiles: { ...prev.sharedFiles, [k]: val },
                          buildings: prev.buildings.map((x) => ({ ...x, [k]: val })),
                        }));
                      }}
                      className="field-input"
                      style={{ fontFamily: "monospace", fontSize: 11.5 }}
                    />
                    {config.sharedFileMeta[k] && (
                      <div style={{ fontSize: 11, color: "var(--accent-strong)" }}>
                        ✓ {config.sharedFileMeta[k].rows.toLocaleString()} rows
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )
        )}

        {/* Advanced outages & filenames */}
        <details className="advanced-drawer">
          <summary>
            <span>Dataset filenames & power outages</span>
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
              <span style={{ color: "var(--muted)" }}>Energy file</span>
              <input
                type="text"
                value={b.energy_simulation}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({ ...cur, energy_simulation: ev.target.value }))
                }
                className="field-input"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>Weather file</span>
              <input
                type="text"
                value={b.weather}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({ ...cur, weather: ev.target.value }))
                }
                className="field-input"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>Pricing file</span>
              <input
                type="text"
                value={b.pricing}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({ ...cur, pricing: ev.target.value }))
                }
                className="field-input"
              />
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ color: "var(--muted)" }}>Carbon intensity file</span>
              <input
                type="text"
                value={b.carbon_intensity}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({ ...cur, carbon_intensity: ev.target.value }))
                }
                className="field-input"
              />
            </label>
            <label
              style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={b.simulate_power_outage}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({
                    ...cur,
                    simulate_power_outage: ev.target.checked,
                  }))
                }
              />
              <span>
                Simulate power outages
                <InfoTip>
                  Enables grid blackout events where this building relies on local solar, battery
                  storage and optional V2B.
                </InfoTip>
              </span>
            </label>
            <label
              style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={b.outage_vehicle_to_building}
                onChange={(ev) =>
                  updateBuilding(b.id, (cur) => ({
                    ...cur,
                    outage_vehicle_to_building: ev.target.checked,
                  }))
                }
              />
              <span>
                Allow Vehicle-to-Building (V2B)
                <InfoTip>
                  Allows connected EVs on V2G-capable chargers to supply critical load during a grid
                  outage.
                </InfoTip>
              </span>
            </label>
          </div>
        </details>
      </div>
    );
  };

  return (
    <section className="studio-fade" style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: 14,
          paddingBottom: 16,
          borderBottom: "1px solid var(--line)",
        }}
      >
        <div>
          <div className="wizard-step-tag">{stepTag}</div>
          <h1 style={{ margin: "4px 0 0", fontSize: 24, fontWeight: 500 }}>
            {workflow === "schema"
              ? "Buildings, files, equipment & phases"
              : "Buildings, profiles & phases"}
          </h1>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button type="button" className="st-btn-quiet" onClick={onBack}>
            ← Scenarios
          </button>
          <button type="button" className="st-btn-primary" onClick={onNext}>
            Next: Electric Vehicles →
          </button>
        </div>
      </div>

      <div className="buildings-grid">
        {/* Left Tree */}
        <aside className="tree-panel">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "2px 6px 10px",
              borderBottom: "1px solid var(--line)",
              fontSize: 11.5,
              fontWeight: 600,
              textTransform: "uppercase",
              letterSpacing: "0.08em",
              color: "var(--muted)",
            }}
          >
            <span>Buildings</span>
            <span className="tabular">{config.buildings.length}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {config.buildings.map((b) => {
              const assets = buildingAssetsList(b);
              const phaseTag = b.electrical_service.mode === "three_phase" ? "3Ø" : "1Ø";
              const isSel = selected.kind === "building" && selected.id === b.id;

              return (
                <div key={b.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    className={`tree-row ${isSel ? "is-selected" : ""}`}
                    onClick={() => {
                      updateBuilding(b.id, (cur) => ({ ...cur, expanded: true }));
                      setSelected({ kind: "building", id: b.id });
                    }}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        updateBuilding(b.id, (cur) => ({ ...cur, expanded: true }));
                        setSelected({ kind: "building", id: b.id });
                      }
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                      <button
                        type="button"
                        aria-label={b.expanded ? "Collapse" : "Expand"}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          updateBuilding(b.id, (cur) => ({ ...cur, expanded: !cur.expanded }));
                        }}
                        style={{
                          background: "transparent",
                          border: 0,
                          width: 16,
                          padding: 0,
                          fontSize: 10,
                          color: "var(--muted)",
                        }}
                      >
                        {assets.length ? (b.expanded ? "▾" : "▸") : "·"}
                      </button>
                      <CeramicSprite kind={b.type} size={26} />
                      <span
                        style={{
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {b.name}
                      </span>
                    </span>
                    <span className="tabular" style={{ fontSize: 11, color: "var(--muted)" }}>
                      {phaseTag}
                    </span>
                  </div>

                  {b.expanded && assets.length > 0 && (
                    <div className="tree-branch">
                      {assets.map((a) => {
                        const isAssetSel =
                          selected.kind === "asset" &&
                          selected.buildingId === b.id &&
                          selected.assetKind === a.kind &&
                          selected.assetId === a.id;
                        return (
                          <button
                            key={`${a.kind}-${a.id}`}
                            type="button"
                            className={`tree-leaf ${isAssetSel ? "is-selected" : ""}`}
                            onClick={() =>
                              setSelected({
                                kind: "asset",
                                buildingId: b.id,
                                assetKind: a.kind,
                                assetId: a.id,
                              })
                            }
                          >
                            <span
                              style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}
                            >
                              <CeramicSprite kind={a.kind} size={16} />
                              <span
                                style={{
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {a.label}
                              </span>
                            </span>
                            <span className="tabular" style={{ fontSize: 10.5, flexShrink: 0 }}>
                              {a.meta.split(" · ")[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ paddingTop: 12, marginTop: 4, borderTop: "1px solid var(--line)" }}>
            <div
              style={{
                fontSize: 11,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.08em",
                color: "var(--muted)",
                marginBottom: 8,
                paddingLeft: 4,
              }}
            >
              Add building
            </div>
            <div className="add-bldg-grid">
              <button type="button" className="add-bldg-tile" onClick={() => addBuilding("house")}>
                <CeramicSprite kind="house" size={36} />
                <span>+ House</span>
              </button>
              <button
                type="button"
                className="add-bldg-tile"
                onClick={() => addBuilding("apartment")}
              >
                <CeramicSprite kind="apartment" size={36} />
                <span>+ Apartment</span>
              </button>
              <button type="button" className="add-bldg-tile" onClick={() => addBuilding("shop")}>
                <CeramicSprite kind="shop" size={36} />
                <span>+ Shop</span>
              </button>
              <button
                type="button"
                className="add-bldg-tile"
                onClick={() => addBuilding("factory")}
              >
                <CeramicSprite kind="factory" size={36} />
                <span>+ Office Hub</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Stage */}
        <div>
          {activeBuilding &&
            (selected.kind === "asset" ? (
              <BuildingAssetEditor
                building={activeBuilding}
                kind={selected.assetKind}
                assetId={selected.assetId}
                onUpdateBuilding={(updater) => updateBuilding(activeBuilding.id, updater)}
                onBackToBuilding={() => setSelected({ kind: "building", id: activeBuilding.id })}
              />
            ) : (
              renderBuildingOverview(activeBuilding)
            ))}
        </div>
      </div>
    </section>
  );
}
