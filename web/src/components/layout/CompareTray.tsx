import { useLocation, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useCompare } from "../../compare";

const SLOTS = 4;

/** Fixed bottom tray listing the products picked for comparison (up to 4). Hidden on /compare. */
export function CompareTray() {
  const { items, remove, clear } = useCompare();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (items.length === 0 || pathname === "/compare") return null;

  const ready = items.length >= 2;
  const empty = Math.max(0, SLOTS - items.length);

  return (
    <aside className="tray" aria-label="Compare products">
      <ol className="tray__slots">
        {items.map(item => (
          <li className="tray__slot is-filled" key={item.id}>
            <span className="tray__light" aria-hidden="true" />
            <span className="tray__name">{item.name}</span>
            <button
              type="button"
              className="tray__remove"
              onClick={() => remove(item.id)}
              aria-label={`Remove ${item.name} from compare`}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </li>
        ))}
        {Array.from({ length: empty }, (_, index) => (
          <li className="tray__slot" key={`empty-${index}`} aria-hidden="true">
            <span className="tray__light" />
          </li>
        ))}
      </ol>
      <div className="tray__actions">
        <span className="tray__hint" aria-live="polite">
          {ready ? `${items.length} of ${SLOTS} picked` : "Pick one more to compare"}
        </span>
        <button type="button" className="btn btn--ghost btn--sm" onClick={clear}>
          Clear
        </button>
        <button
          type="button"
          className="btn btn--primary btn--sm"
          disabled={!ready}
          onClick={() => navigate(`/compare?ids=${items.map(item => item.id).join(",")}`)}
        >
          Compare {items.length}
        </button>
      </div>
    </aside>
  );
}
