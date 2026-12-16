import { useCompare } from "../compare";

export interface CompareToggleProps {
  id: number;
  name: string;
  className?: string;
}

const MAX_COMPARE = 4;

/** Adds or removes a product from the compare tray. A small light turns on when it is added. */
export function CompareToggle({ id, name, className = "" }: CompareToggleProps) {
  const { has, toggle, items } = useCompare();
  const added = has(id);
  const full = !added && items.length >= MAX_COMPARE;

  return (
    <button
      type="button"
      className={`compare-toggle${added ? " is-on" : ""} ${className}`.trim()}
      aria-pressed={added}
      disabled={full}
      title={full ? `Compare holds ${MAX_COMPARE} products. Remove one to add ${name}.` : undefined}
      onClick={() => toggle({ id, name })}
    >
      <span className="compare-toggle__light" aria-hidden="true" />
      <span>{added ? "Comparing" : "Compare"}</span>
      <span className="visually-hidden">{name}</span>
    </button>
  );
}
