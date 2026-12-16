import type { ReactNode } from "react";

export interface Stat {
  /** Pre-formatted value, e.g. "530" or "₹1,00,000". Rendered in mono. */
  value: ReactNode;
  label: string;
}

export interface StatStripProps {
  items: Stat[];
  className?: string;
}

/** A row of figures separated by hairlines; wraps to two columns on mobile. */
export function StatStrip({ items, className = "" }: StatStripProps) {
  return (
    <dl className={`stat-strip ${className}`.trim()}>
      {items.map(item => (
        <div className="stat-strip__item" key={item.label}>
          <dt className="stat-strip__label">{item.label}</dt>
          <dd className="stat-strip__value num">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
