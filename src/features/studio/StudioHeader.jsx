import { Moon, Sun } from "lucide-react";

export function StudioHeader({ theme, onToggleTheme, layer, onOpenLanding, onOpenStudio }) {
  const base = import.meta.env.BASE_URL || "./";
  const logoSrc =
    theme === "dark"
      ? `${base}logos/citylearn-horizontal-white.svg`
      : `${base}logos/citylearn-horizontal-color.svg`;

  return (
    <header className="studio-header">
      <div className="studio-header-inner">
        <button
          type="button"
          className="studio-brand-btn"
          onClick={onOpenLanding}
          aria-label="CityLearn Studio Home"
        >
          <img className="studio-brand-logo" src={logoSrc} alt="CityLearn" />
        </button>

        <nav className="studio-nav" aria-label="Primary navigation">
          <a href="https://www.citylearn.net/" target="_blank" rel="noreferrer">
            Docs
          </a>
          <a
            href="https://github.com/intelligent-environments-lab/CityLearn"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <button
            type="button"
            className="studio-icon-btn"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button type="button" className="st-btn-primary" onClick={onOpenStudio}>
            {layer === "landing" ? "Launch Studio" : "Studio"}
          </button>
        </nav>
      </div>
    </header>
  );
}
