import { useState } from "react";
import { formatStepLabel } from "../../../studio/model/presets.js";
import { SchemaIcon } from "../StudioIcons.jsx";

export function SchemaLoadStep({
  stepTag,
  config,
  schemaLoaded,
  onImportSchemaFile,
  onLoadSampleSchema,
  onResetSchema,
  onStartBlankSchema,
  onBack,
  onNext,
}) {
  const [isDrag, setIsDrag] = useState(false);
  const threePh = config.buildings.filter(
    (b) => b.electrical_service.mode === "three_phase",
  ).length;
  const stepLbl = formatStepLabel(config.env.seconds_per_time_step);

  const handleFile = (file) => {
    if (!file) return;
    onImportSchemaFile(file);
  };

  return (
    <section className="wizard-center studio-fade" style={{ maxWidth: 680 }}>
      <div className="wizard-head">
        <div className="wizard-step-tag">{stepTag}</div>
        <h1 className="wizard-h1">Import or create a schema.json</h1>
        <p className="wizard-sub">
          Drop an existing CityLearn schema.json to inspect and edit it visually, or start a clean
          schema for your own CSV / Parquet files.
        </p>
      </div>

      <div
        className={`schema-dropzone ${isDrag ? "is-drag" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDrag(true);
        }}
        onDragLeave={() => setIsDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDrag(false);
          handleFile(e.dataTransfer.files?.[0]);
        }}
      >
        <SchemaIcon size={60} />
        <div style={{ fontSize: 15, fontWeight: 500 }}>
          Drop your{" "}
          <code
            style={{
              fontFamily: "monospace",
              fontSize: 13,
              padding: "2px 6px",
              borderRadius: 6,
              background: "var(--studio-soft)",
            }}
          >
            schema.json
          </code>{" "}
          here
        </div>
        <div style={{ fontSize: 12.5, color: "var(--muted)", maxWidth: 440, lineHeight: 1.55 }}>
          Parsed 100% locally in your browser. Loads buildings, electrical phase limits, PV,
          batteries, EV chargers, scenarios and controller settings.
        </div>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            justifyContent: "center",
            marginTop: 6,
          }}
        >
          <label className="st-btn-primary" style={{ cursor: "pointer" }}>
            Choose schema.json
            <input
              type="file"
              accept=".json"
              className="hidden-input"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          <button type="button" className="st-btn-quiet" onClick={onLoadSampleSchema}>
            Load sample 3-phase schema.json
          </button>
        </div>
      </div>

      {schemaLoaded && (
        <div
          className="studio-fade"
          style={{
            padding: "14px 18px",
            borderRadius: 16,
            background: "var(--studio-tint)",
            border: "1px solid var(--accent)",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--accent-strong)" }}>
            ✓ Loaded {config.importedFileName || `${config.name}.json`} ({config.buildings.length}{" "}
            buildings · {threePh} three-phase · {stepLbl} step · {config.evFleet.length} EVs)
          </div>
          <button
            type="button"
            onClick={onResetSchema}
            style={{
              background: "transparent",
              border: 0,
              fontSize: 12,
              textDecoration: "underline",
              color: "var(--muted)",
            }}
          >
            Load a different file
          </button>
        </div>
      )}

      <div
        className="service-board"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 14, fontWeight: 500 }}>
            Have CSV / Parquet files, but no schema.json yet?
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
            Create a new schema.json from scratch and link your own building, weather and pricing
            files in Step 4.
          </div>
        </div>
        <button type="button" className="st-btn-quiet st-btn-sm" onClick={onStartBlankSchema}>
          New schema from my files →
        </button>
      </div>

      <div className="wizard-foot">
        <button type="button" className="st-btn-quiet" onClick={onBack}>
          ← Change workflow
        </button>
        <button type="button" className="st-btn-primary" disabled={!schemaLoaded} onClick={onNext}>
          Next: Name & Time →
        </button>
      </div>
    </section>
  );
}
