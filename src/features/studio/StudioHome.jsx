import { AnalyticsIcon, CeramicSprite } from "./StudioIcons.jsx";

export function StudioHome({ onStartCreate, onStartVisualize }) {
  return (
    <section className="studio-main studio-fade" style={{ paddingTop: 52 }}>
      <div className="wizard-head" style={{ marginBottom: 40 }}>
        <h1 className="wizard-h1">What would you like to do?</h1>
        <p className="wizard-sub">
          Create a new CityLearn simulation step by step, or visualize results from an existing run.
        </p>
      </div>

      <div className="studio-choice-grid">
        <button type="button" className="studio-choice" onClick={onStartCreate}>
          <CeramicSprite kind="community" size={88} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--accent)",
              }}
            >
              Option 1
            </span>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>Create a new simulation</h2>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--muted)" }}>
              Follow a{" "}
              <strong style={{ color: "var(--accent-strong)", fontWeight: 600 }}>
                guided step-by-step setup
              </strong>{" "}
              to generate a dataset or configure a CityLearn v3 schema.json.
            </p>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: "var(--accent-strong)",
                marginTop: 4,
              }}
            >
              Get started →
            </span>
          </div>
        </button>

        <button type="button" className="studio-choice" onClick={onStartVisualize}>
          <AnalyticsIcon size={84} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--accent)",
              }}
            >
              Option 2
            </span>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>Visualize results</h2>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.55, color: "var(--muted)" }}>
              Import local{" "}
              <strong style={{ color: "var(--accent-strong)", fontWeight: 600 }}>
                CSV or Parquet folders
              </strong>{" "}
              or load sample results to inspect KPIs, timeseries and multi-run comparisons.
            </p>
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 600,
                color: "var(--accent-strong)",
                marginTop: 4,
              }}
            >
              Open results →
            </span>
          </div>
        </button>
      </div>
    </section>
  );
}
