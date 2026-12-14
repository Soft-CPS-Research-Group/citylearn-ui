import { useEffect, useState } from "react";
import {
  Building2,
  Cpu,
  Globe,
  GraduationCap,
  Layers,
  ShieldCheck,
  Trophy,
  Zap,
} from "lucide-react";
import { AnalyticsIcon, CeramicSprite } from "../studio/StudioIcons.jsx";

const HERO_SCOPES = [
  "smart districts.",
  "energy communities.",
  "connected buildings.",
  "resilient microgrids.",
  "modern homes.",
];

const ECOSYSTEM_ITEMS = [
  { label: "OPEVA · Horizon Europe", icon: Globe },
  { label: "EnergAIze", icon: Zap },
  { label: "Linux Foundation Energy", icon: ShieldCheck },
  { label: "The CityLearn Challenge", icon: Trophy },
  { label: "NeurIPS & ACM BuildSys", icon: Cpu },
  { label: "SoftCPS · ISEP", icon: GraduationCap },
  { label: "UT Austin · IEL", icon: Building2 },
  { label: "DEMFLEX · FCT", icon: Layers },
];

export function LandingPage({ theme, onLaunchStudio, onOpenResults }) {
  const [wordIndex, setWordIndex] = useState(0);
  const base = import.meta.env.BASE_URL || "./";
  const lfeLogo =
    theme === "dark"
      ? `${base}logos/lf-energy-horizontal-white.svg`
      : `${base}logos/lf-energy-horizontal-color.svg`;

  useEffect(() => {
    const id = window.setInterval(() => {
      setWordIndex((idx) => (idx + 1) % HERO_SCOPES.length);
    }, 2600);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="landing-wrap studio-fade">
      {/* Hero */}
      <section className="landing-hero">
        <div className="landing-eyebrow">Open-Source Energy Simulator</div>

        <h1 className="landing-h1">
          Simulate and benchmark
          <span className="rotator-line" aria-live="polite">
            {HERO_SCOPES.map((word, idx) => {
              const prevIdx = (wordIndex - 1 + HERO_SCOPES.length) % HERO_SCOPES.length;
              const cls = idx === wordIndex ? "is-active" : idx === prevIdx ? "is-exit" : "";
              return (
                <span key={word} className={`rotator-word ${cls}`}>
                  {word}
                </span>
              );
            })}
          </span>
        </h1>

        <p className="landing-sub">
          Model distributed energy assets from solar PV, batteries and EV chargers to heat pumps and
          flexible appliances, and evaluate traditional control, reinforcement learning, and
          multi-agent reinforcement learning algorithms with your own agent classes.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
          <button type="button" className="st-btn-primary st-btn-lg" onClick={onLaunchStudio}>
            Launch Studio
          </button>
          <a
            className="st-btn-quiet st-btn-lg"
            href="https://www.citylearn.net/"
            target="_blank"
            rel="noreferrer"
          >
            Read Documentation
          </a>
        </div>

        <div className="landing-hero-img-wrap">
          <img
            className="landing-hero-img"
            src={`${base}assets/mediterranean/hero-community.webp`}
            alt="CityLearn distributed energy community illustration"
          />
        </div>
      </section>

      {/* Projects & Research Marquee (contained with soft edge fade & icons) */}
      <section className="marquee-band" aria-label="Research and European projects">
        <div className="marquee-inner">
          <div className="marquee-label">Used across European projects & global research</div>
          <div className="marquee-wrap">
            <div className="marquee-track">
              {[...ECOSYSTEM_ITEMS, ...ECOSYSTEM_ITEMS].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <span key={`${item.label}-${idx}`} className="marquee-item">
                    <span className="marquee-icon" aria-hidden="true">
                      <Icon size={15} strokeWidth={1.9} />
                    </span>
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Metrics + LF Energy Governance */}
      <section className="landing-section">
        <div className="stats-grid">
          <div>
            <div className="stat-value tabular">200+</div>
            <div className="stat-label">Peer-reviewed papers citing CityLearn</div>
          </div>
          <div>
            <div className="stat-value tabular">5 Editions</div>
            <div className="stat-label">International NeurIPS & global challenges</div>
          </div>
          <div>
            <div className="stat-value tabular">15+ Datasets</div>
            <div className="stat-label">Open multi-building energy benchmarks</div>
          </div>
        </div>

        <div className="lfe-strip">
          <img className="lfe-logo" src={lfeLogo} alt="Linux Foundation Energy" />
          <div style={{ flex: 1, minWidth: 240 }}>
            <div style={{ fontSize: 14.5, fontWeight: 600 }}>Part of Linux Foundation Energy</div>
            <p
              style={{
                margin: "4px 0 0",
                fontSize: 12.5,
                lineHeight: 1.55,
                color: "var(--muted)",
              }}
            >
              CityLearn is hosted under LF Energy, a Linux Foundation open-source coalition driving
              decarbonization through vendor-neutral energy software and open governance.
            </p>
          </div>
          <a
            className="st-btn-quiet st-btn-sm"
            href="https://lfenergy.org/"
            target="_blank"
            rel="noreferrer"
          >
            LF Energy ↗
          </a>
        </div>
      </section>

      {/* Inside CityLearn Studio */}
      <section className="landing-section" style={{ borderTop: "1px solid var(--line)" }}>
        <div style={{ maxWidth: 660, marginBottom: 32 }}>
          <div className="landing-eyebrow" style={{ marginBottom: 8 }}>
            Inside CityLearn Studio
          </div>
          <h2
            style={{
              margin: 0,
              fontSize: "clamp(24px, 3vw, 32px)",
              fontWeight: 500,
              letterSpacing: "-0.02em",
            }}
          >
            Design new simulations or inspect existing results.
          </h2>
          <p
            style={{
              margin: "10px 0 0",
              fontSize: 14,
              lineHeight: 1.6,
              color: "var(--muted)",
            }}
          >
            The web Studio brings the full CityLearn workflow into one guided interface. Explore
            existing simulation outputs in seconds, or configure custom scenarios step by step.
          </p>
        </div>

        <div className="studio-overview-grid">
          <div className="overview-card">
            <div className="overview-card-head">
              <CeramicSprite kind="community" size={56} />
              <div>
                <div
                  className="tabular"
                  style={{ fontSize: 11.5, fontWeight: 600, color: "var(--accent)" }}
                >
                  01 · Design
                </div>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 500 }}>
                  Step-by-step setup
                </h3>
              </div>
            </div>
            <ul>
              <li>
                · Choose between <strong>generating a dataset</strong>, editing your{" "}
                <strong>schema.json</strong>, or starting from a benchmark.
              </li>
              <li>
                · Equip <strong>solar PV, batteries, EV chargers, heat pumps</strong>, and flexible
                appliances.
              </li>
              <li>
                · Tune <strong>single-phase or three-phase limits</strong> and CityLearn v3
                capabilities such as demand response and robustness.
              </li>
            </ul>
          </div>

          <div className="overview-card">
            <div className="overview-card-head">
              <CeramicSprite kind="cluster" size={56} />
              <div>
                <div
                  className="tabular"
                  style={{ fontSize: 11.5, fontWeight: 600, color: "var(--accent)" }}
                >
                  02 · Export & Run
                </div>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 500 }}>
                  Execute on your machine
                </h3>
              </div>
            </div>
            <ul>
              <li>
                · Pair a <strong>reference BAU baseline</strong> with rule-based, RL, MARL, or your
                own Python controller.
              </li>
              <li>
                · Download a <strong>validated CityLearn v3 schema.json</strong> or generator config
                plus a ready-to-run Python script.
              </li>
              <li>
                · Run locally today, with <strong>remote compute backends</strong> planned for
                future releases.
              </li>
            </ul>
          </div>

          <div className="overview-card">
            <div className="overview-card-head">
              <AnalyticsIcon size={56} />
              <div>
                <div
                  className="tabular"
                  style={{ fontSize: 11.5, fontWeight: 600, color: "var(--accent)" }}
                >
                  03 · Visualize
                </div>
                <h3 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 500 }}>
                  Inspect & benchmark
                </h3>
              </div>
            </div>
            <ul>
              <li>
                · Import <strong>local CSV or Parquet folders</strong> directly in your browser
                without uploading data.
              </li>
              <li>
                · Explore zoomable timeseries, <strong>BAU-paired KPI scorecards</strong>, and EV
                service metrics.
              </li>
              <li>
                · Compare multiple controllers <strong>side by side</strong> across cost, peak
                demand, and communities.
              </li>
            </ul>
          </div>
        </div>

        <div
          style={{
            marginTop: 40,
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
            <button type="button" className="st-btn-primary" onClick={onLaunchStudio}>
              Launch Studio
            </button>
            <button type="button" className="st-btn-quiet" onClick={onOpenResults}>
              Visualize Results
            </button>
          </div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>
            Runs in your browser · No account required
          </div>
        </div>
      </section>
    </div>
  );
}
