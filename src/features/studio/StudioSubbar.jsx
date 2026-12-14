import { ArrowLeft } from "lucide-react";

export function StudioSubbar({
  backLabel,
  onBack,
  title,
  centerContent,
  steps,
  activeStepId,
  lockedFuture,
  onSelectStep,
  rightAction,
}) {
  const currentIdx = steps ? steps.findIndex((s) => s.id === activeStepId) : -1;

  return (
    <div className="studio-subbar">
      <div className="studio-subbar-inner">
        <button type="button" className="studio-subbar-back" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>{backLabel}</span>
        </button>

        {steps && steps.length > 0 ? (
          <nav className="studio-stepper" aria-label="Simulation setup steps">
            {steps.map((step, idx) => {
              const isLocked = lockedFuture && idx > 0;
              return (
                <span
                  key={step.id}
                  style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                >
                  {idx > 0 && <span className="step-sep" />}
                  <button
                    type="button"
                    disabled={isLocked}
                    onClick={() => !isLocked && onSelectStep(step.id)}
                    className={[
                      "step-pill",
                      idx === currentIdx ? "is-active" : "",
                      idx < currentIdx ? "is-done" : "",
                      isLocked ? "is-locked" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                  >
                    <span className="step-num">{idx + 1}</span>
                    <span>{step.label}</span>
                  </button>
                </span>
              );
            })}
          </nav>
        ) : centerContent ? (
          <div className="studio-subbar-center">{centerContent}</div>
        ) : (
          <div className="studio-subbar-title">{title}</div>
        )}

        <div className="studio-subbar-right">{rightAction || null}</div>
      </div>
    </div>
  );
}
