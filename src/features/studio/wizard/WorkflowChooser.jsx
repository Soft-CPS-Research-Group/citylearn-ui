import { CeramicSprite, SchemaIcon } from "../StudioIcons.jsx";

export function WorkflowChooser({ onStartGenerate, onStartSchema, onChooseBenchmark }) {
  return (
    <section className="wizard-center studio-fade" style={{ paddingTop: 20 }}>
      <div className="wizard-head">
        <h1 className="wizard-h1">How would you like to start?</h1>
        <p className="wizard-sub">
          Generate a new community dataset from scratch, configure a schema.json for your own data,
          or customize a CityLearn benchmark.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: 18,
        }}
      >
        <button type="button" className="template-card" onClick={onStartGenerate}>
          <CeramicSprite kind="community" size={64} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>Generate a dataset</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--muted)" }}>
              Design a community from scratch with building profiles, phases, EVs and scenarios,
              then generate the dataset.
            </div>
          </div>
        </button>

        <button type="button" className="template-card" onClick={onStartSchema}>
          <SchemaIcon size={64} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>Configure or import schema.json</div>
            <div style={{ fontSize: 12.5, lineHeight: 1.5, color: "var(--muted)" }}>
              Open an existing CityLearn schema.json from your machine, or configure a new schema
              for your own CSV / Parquet files.
            </div>
          </div>
        </button>
      </div>

      <div style={{ paddingTop: 22, borderTop: "1px solid var(--line)" }}>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 600,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--muted)",
            marginBottom: 14,
          }}
        >
          Or start from a CityLearn benchmark
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: 14,
          }}
        >
          <button
            type="button"
            className="template-card is-col"
            onClick={() => onChooseBenchmark("single")}
          >
            <CeramicSprite kind="house" size={48} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Single Smart Home</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                1 home · 1Ø · PV + Battery
              </div>
            </div>
          </button>

          <button
            type="button"
            className="template-card is-col"
            onClick={() => onChooseBenchmark("residential")}
          >
            <CeramicSprite kind="community" size={48} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>Residential Trio</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                3 homes · 1Ø · Solar + EV
              </div>
            </div>
          </button>

          <button
            type="button"
            className="template-card is-col"
            onClick={() => onChooseBenchmark("mixed")}
          >
            <CeramicSprite kind="factory" size={48} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600 }}>3-Phase District + EV Hub</div>
              <div style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                3 buildings · 3Ø limits · V2G · DR
              </div>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
}
