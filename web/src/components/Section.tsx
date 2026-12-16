import type { ReactNode } from "react";

export interface SectionProps {
  title: ReactNode;
  /** One muted line under the title saying what the section is for. */
  lede?: ReactNode;
  /** Right-aligned header action, e.g. a "See all" link. */
  action?: ReactNode;
  id?: string;
  children: ReactNode;
  className?: string;
}

/** A page section with an h2 header row. Does not add a container; place it inside one. */
export function Section({ title, lede, action, id, children, className = "" }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className={`section ${className}`.trim()} id={id} aria-labelledby={headingId}>
      <header className="section__head">
        <div className="section__titles">
          <h2 className="section__title" id={headingId}>
            {title}
          </h2>
          {lede && <p className="section__lede">{lede}</p>}
        </div>
        {action && <div className="section__action">{action}</div>}
      </header>
      {children}
    </section>
  );
}
