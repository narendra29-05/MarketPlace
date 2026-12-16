import { Link } from "react-router-dom";

/** Wordmark: a single point of light and "findly" in Fraunces. */
export function Brand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link to="/" className="brand" onClick={onNavigate} aria-label="Findly home">
      <span className="brand__light" aria-hidden="true" />
      <span className="brand__word">findly</span>
    </Link>
  );
}
