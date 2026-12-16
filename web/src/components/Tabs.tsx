import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { tabId, tabPanelId } from "../lib/tabs";

export interface TabItem {
  id: string;
  label: ReactNode;
  /** Optional count shown after the label in mono. */
  count?: number;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  /** Accessible name of the tab list, e.g. "Product sections". */
  label: string;
  /** Prefix for tab/panel ids; panels use `${idBase}-panel-${id}`. */
  idBase?: string;
  className?: string;
}

/** WAI-ARIA tabs: arrow keys / Home / End move between tabs, selection follows focus. */
export function Tabs({ items, value, onChange, label, idBase = "tabs", className = "" }: TabsProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = items.findIndex(item => item.id === value);
    let next = -1;
    if (event.key === "ArrowRight") next = (index + 1) % items.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    if (next < 0) return;
    event.preventDefault();
    onChange(items[next].id);
    refs.current[next]?.focus();
  }

  return (
    <div className={`tabs ${className}`.trim()} role="tablist" aria-label={label} onKeyDown={onKeyDown}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={element => {
              refs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={tabId(idBase, item.id)}
            aria-selected={selected}
            aria-controls={tabPanelId(idBase, item.id)}
            tabIndex={selected ? 0 : -1}
            className={`tabs__tab${selected ? " is-active" : ""}`}
            onClick={() => onChange(item.id)}
          >
            {item.label}
            {item.count != null && <span className="tabs__count num">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export interface TabPanelProps {
  id: string;
  idBase?: string;
  /** Rendered only when active. */
  active: boolean;
  children: ReactNode;
  className?: string;
}

export function TabPanel({ id, idBase = "tabs", active, children, className = "" }: TabPanelProps) {
  if (!active) return null;
  return (
    <div
      role="tabpanel"
      id={tabPanelId(idBase, id)}
      aria-labelledby={tabId(idBase, id)}
      tabIndex={0}
      className={`tab-panel ${className}`.trim()}
    >
      {children}
    </div>
  );
}
