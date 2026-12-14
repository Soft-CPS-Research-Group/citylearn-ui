function resolvePublicAsset(relPath) {
  const base = import.meta.env.BASE_URL || "./";
  const path = `${base}${relPath}`;
  if (typeof document !== "undefined" && document.baseURI) {
    try {
      return new URL(path, document.baseURI).href;
    } catch {
      return path;
    }
  }
  return path;
}

export function CeramicSprite({ kind, size = 48 }) {
  const mainSheet = resolvePublicAsset("assets/mediterranean/ceramic.webp");
  const extraSheet = resolvePublicAsset("assets/mediterranean/ceramic-extra.webp");
  const map = {
    house: { cls: "ceramic sp-house", sheet: mainSheet },
    community: { cls: "ceramic sp-community", sheet: mainSheet },
    pv: { cls: "ceramic sp-pv", sheet: mainSheet },
    battery: { cls: "ceramic sp-battery", sheet: mainSheet },
    ev: { cls: "ceramic sp-ev", sheet: mainSheet },
    charger: { cls: "ceramic sp-ev", sheet: mainSheet },
    cluster: { cls: "ceramic sp-cluster", sheet: mainSheet },
    apartment: { cls: "ceramic ceramic-extra sp-apartment", sheet: extraSheet },
    shop: { cls: "ceramic ceramic-extra sp-shop", sheet: extraSheet },
    factory: { cls: "ceramic ceramic-extra sp-factory", sheet: extraSheet },
    meter: { cls: "ceramic ceramic-extra sp-meter", sheet: extraSheet },
    hvac: { cls: "ceramic ceramic-extra sp-heatpump", sheet: extraSheet },
    deferrable: { cls: "ceramic ceramic-extra sp-appliance", sheet: extraSheet },
  };
  const entry = map[kind] || map.house;
  const style = {
    width: size,
    height: size,
    backgroundImage: `url("${entry.sheet}")`,
  };
  return <span className={entry.cls} style={style} aria-hidden="true" />;
}

export function AnalyticsIcon({ size = 64 }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 80 80" width={size} height={size}>
        <rect
          x="6"
          y="10"
          width="68"
          height="60"
          rx="18"
          fill="var(--studio-soft)"
          stroke="var(--studio-line-strong)"
          strokeWidth="1.5"
        />
        <line
          x1="16"
          y1="58"
          x2="64"
          y2="58"
          stroke="var(--studio-line-strong)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <rect x="19" y="40" width="10" height="18" rx="3.5" fill="#9fb29e" />
        <rect x="35" y="30" width="10" height="28" rx="3.5" fill="#59765b" />
        <rect x="51" y="21" width="10" height="37" rx="3.5" fill="#c08457" />
        <path
          d="M21 33 L38 24 L56 16"
          fill="none"
          stroke="#3f6e78"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="56" cy="16" r="3.5" fill="#3f6e78" />
      </svg>
    </span>
  );
}

export function SchemaIcon({ size = 64 }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size} height={size}>
        <rect
          x="10"
          y="6"
          width="44"
          height="52"
          rx="12"
          fill="var(--studio-soft)"
          stroke="var(--studio-line-strong)"
          strokeWidth="1.5"
        />
        <rect x="18" y="15" width="28" height="6" rx="3" fill="#59765b" />
        <rect x="18" y="26" width="16" height="4" rx="2" fill="#9fb29e" />
        <rect x="18" y="34" width="24" height="4" rx="2" fill="#c08457" />
        <rect x="18" y="42" width="18" height="4" rx="2" fill="#3f6e78" />
        <circle
          cx="44"
          cy="44"
          r="7"
          fill="var(--studio-surface)"
          stroke="#59765b"
          strokeWidth="2"
        />
        <path
          d="M41.5 44 L43.3 45.8 L46.8 42.3"
          fill="none"
          stroke="#59765b"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}
