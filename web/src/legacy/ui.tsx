/**
 * Minimal helpers kept for the vendor portal and admin pages until Task 12 restyles them.
 * New screens use web/src/components instead.
 */
import type { ReactNode } from "react";

export { Pager } from "../components/Pager";

export type StatusTone = "ok" | "warn" | "bad" | "mute";

export function StatusPill({ label, tone }: { label: string; tone: StatusTone }) {
  return <span className={`status-pill status-pill--${tone}`}>{label}</span>;
}

export function statusTone(status: number): StatusTone {
  if (status === 2) return "ok";
  if (status === 1) return "warn";
  if (status === 3) return "bad";
  return "mute";
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
    </div>
  );
}
