import type { ReactNode } from "react";

export interface EmptyStateProps {
  title: string;
  body?: ReactNode;
  /** Usually a Link or button that gets the person moving again. */
  action?: ReactNode;
  /** Tighter padding for use inside panels and lists. */
  compact?: boolean;
  className?: string;
}

/** An unlit point and a direction: every list renders this when it has nothing to show. */
export function EmptyState({ title, body, action, compact = false, className = "" }: EmptyStateProps) {
  return (
    <div className={`empty-state${compact ? " empty-state--compact" : ""} ${className}`.trim()} role="status">
      <span className="empty-state__point" aria-hidden="true" />
      <h3 className="empty-state__title">{title}</h3>
      {body && <div className="empty-state__body">{body}</div>}
      {action && <div className="empty-state__action">{action}</div>}
    </div>
  );
}
