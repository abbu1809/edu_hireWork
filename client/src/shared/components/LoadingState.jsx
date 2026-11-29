/** Centered spinner for whole-page loads (detail pages, route chunks). Sections use <Skeleton /> instead. */
export default function LoadingState({ label = "Loading", compact = false }) {
  return (
    <div className={`loading-state-container${compact ? " is-compact" : ""}`} role="status" aria-live="polite">
      <div className="spinner-green" aria-hidden="true" />
      <p className="loading-label">{label}</p>
    </div>
  );
}

