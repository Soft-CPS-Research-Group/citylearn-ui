export function InfoTip({ children, align = "tip-left" }) {
  return (
    <span
      className={`info-tip ${align}`}
      tabIndex={0}
      onClick={(e) => e.stopPropagation()}
      aria-label="More information"
    >
      i<span className="tip-bubble">{children}</span>
    </span>
  );
}
