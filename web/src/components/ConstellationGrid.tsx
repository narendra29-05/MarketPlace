/**
 * The constellation grid: a category's products on a dark plane, satisfaction up the side and
 * market presence along the foot. The lines cross at the category's middle values, so the four
 * quadrants are exactly the server's classification. Leaders burn brightest, in the top-right
 * where the light pollution gathers. SVG, so every light is a real, focusable link.
 */
import { useEffect, useId, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import type { GridPoint, Quadrant } from "../api";
import { median, splitScale, visibleLabels, type LabelBox } from "../lib/grid";

export interface ConstellationGridProps {
  points: GridPoint[];
  /** Category name for the accessible description, e.g. "CRM". */
  categoryName: string;
  /** Point to light up from outside (e.g. a list beside the grid). Controlled when given. */
  activeId?: number | null;
  onActiveChange?: (id: number | null) => void;
  className?: string;
}

/** Singular quadrant names, used in each light's accessible name and its tooltip. */
const QUADRANT_ONE: Record<Quadrant, string> = {
  leader: "Leader",
  "high-performer": "High performer",
  contender: "Contender",
  niche: "Niche",
};

/** Core radius, halo radius and label priority per quadrant. */
const LOOK: Record<Quadrant, { core: number; halo: number; priority: number }> = {
  leader: { core: 5.5, halo: 30, priority: 2 },
  "high-performer": { core: 4.5, halo: 20, priority: 0 },
  contender: { core: 4.5, halo: 18, priority: 0 },
  niche: { core: 3.5, halo: 13, priority: 0 },
};

const QUADRANTS: Quadrant[] = ["leader", "high-performer", "contender", "niche"];

/** Plot margins: room for the axis labels on the left and bottom. */
const M = { top: 14, right: 14, bottom: 40, left: 40 };
/** Points keep this far inside the plot so halos and labels are not cut. */
const INSET = 46;
const LABEL_H = 16;
/** Approximate width of a 12px Inter label; good enough to decide collisions. */
const labelWidth = (name: string) => name.length * 6.7 + 6;

const asPercent = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 100);

export function ConstellationGrid({
  points,
  categoryName,
  activeId: activeProp,
  onActiveChange,
  className = "",
}: ConstellationGridProps) {
  const navigate = useNavigate();
  const uid = useId().replace(/:/g, "");
  const frameRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [activeLocal, setActiveLocal] = useState<number | null>(null);
  const activeId = activeProp !== undefined ? activeProp : activeLocal;
  const setActive = (id: number | null) => {
    setActiveLocal(id);
    onActiveChange?.(id);
  };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(entries => {
      const w = Math.round(entries[0].contentRect.width);
      setWidth(prev => (prev === w ? prev : w));
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const height = Math.round(Math.min(460, Math.max(300, width * 0.56)));
  const plot = { x0: M.left, y0: M.top, x1: Math.max(M.left, width - M.right), y1: height - M.bottom };
  const midX = (plot.x0 + plot.x1) / 2;
  const midY = (plot.y0 + plot.y1) / 2;
  const compact = width < 520;

  const placed = useMemo(() => {
    if (width === 0) return [];
    const sx = splitScale(points.map(p => p.presence), M.left + INSET, width - M.right - INSET);
    const sy = splitScale(points.map(p => p.satisfaction), height - M.bottom - INSET, M.top + INSET);
    // Brightest first in the DOM order means leaders are reached first by Tab.
    return [...points]
      .sort((a, b) => QUADRANTS.indexOf(a.quadrant) - QUADRANTS.indexOf(b.quadrant) || b.satisfaction - a.satisfaction)
      .map((p, i) => ({ ...p, x: sx(p.presence), y: sy(p.satisfaction), order: i }));
  }, [points, width, height]);

  /** Labels sit right of the light, or left of it near the right edge. */
  const labels = useMemo(
    () =>
      placed.map(p => {
        const w = labelWidth(p.name);
        const right = p.x + w + 12 <= plot.x1;
        return {
          id: p.id,
          anchorRight: right,
          box: {
            id: p.id,
            x: right ? p.x + 10 : p.x - 10 - w,
            y: p.y - LABEL_H / 2,
            width: w,
            height: LABEL_H,
            priority: LOOK[p.quadrant].priority,
          } satisfies LabelBox,
        };
      }),
    [placed, plot.x1],
  );
  const shown = useMemo(() => visibleLabels(labels.map(l => l.box)), [labels]);

  const active = placed.find(p => p.id === activeId) ?? null;
  const tooFew = points.length < 2;
  const medians = {
    satisfaction: median(points.map(p => p.satisfaction)),
    presence: median(points.map(p => p.presence)),
  };

  const open = (e: ReactMouseEvent, slug: string) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(`/p/${slug}`);
  };

  const tip = active
    ? {
        left: active.x > width - 230 ? undefined : active.x + 16,
        right: active.x > width - 230 ? width - active.x + 16 : undefined,
        top: Math.min(Math.max(active.y - 30, 6), Math.max(6, height - 120)),
      }
    : null;

  const cornerPad = compact ? 10 : 14;
  const quadrantLabels: { q: Quadrant; text: string; x: number; y: number; anchor: "start" | "end" }[] = [
    { q: "high-performer", text: "High performers", x: plot.x0 + cornerPad, y: plot.y0 + cornerPad + 10, anchor: "start" },
    { q: "leader", text: "Leaders", x: plot.x1 - cornerPad, y: plot.y0 + cornerPad + 10, anchor: "end" },
    { q: "niche", text: "Niche", x: plot.x0 + cornerPad, y: plot.y1 - cornerPad, anchor: "start" },
    { q: "contender", text: "Contenders", x: plot.x1 - cornerPad, y: plot.y1 - cornerPad, anchor: "end" },
  ];

  const description =
    `${categoryName} products plotted by satisfaction and market presence. ` +
    (points.length === 0
      ? "No products are plotted yet."
      : `The lines cross at the category's middle values: satisfaction ${asPercent(medians.satisfaction)}, market presence ${asPercent(medians.presence)}, out of 100.`);

  return (
    <div className={`cgrid${compact ? " cgrid--compact" : ""} ${className}`.trim()}>
      <div ref={frameRef} className="cgrid__frame" style={{ height: width ? height : undefined }}>
        {width > 0 && (
          <svg
            className="cgrid__svg"
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            role="group"
            aria-label={`${categoryName} grid`}
            aria-describedby={`${uid}-desc`}
          >
            <desc id={`${uid}-desc`}>{description}</desc>
            <defs>
              <pattern id={`${uid}-dots`} width="22" height="22" patternUnits="userSpaceOnUse" x={plot.x0} y={plot.y0}>
                <circle cx="1" cy="1" r="0.8" className="cgrid__dot" />
              </pattern>
              <radialGradient id={`${uid}-downtown`} cx="100%" cy="0%" r="75%">
                <stop offset="0" className="cgrid__stop cgrid__stop--amber" stopOpacity="0.16" />
                <stop offset="0.5" className="cgrid__stop cgrid__stop--ember" stopOpacity="0.05" />
                <stop offset="1" className="cgrid__stop cgrid__stop--ember" stopOpacity="0" />
              </radialGradient>
              {QUADRANTS.map(q => (
                <radialGradient key={q} id={`${uid}-halo-${q}`}>
                  <stop offset="0" className={`cgrid__stop cgrid__stop--${q}`} stopOpacity="0.9" />
                  <stop offset="0.3" className="cgrid__stop cgrid__stop--amber" stopOpacity="0.28" />
                  <stop offset="1" className="cgrid__stop cgrid__stop--amber" stopOpacity="0" />
                </radialGradient>
              ))}
              <marker
                id={`${uid}-arrow`}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M0,0 L8,4 L0,8 Z" className="cgrid__arrowhead" />
              </marker>
            </defs>

            {/* the plane */}
            <rect
              className="cgrid__plane"
              x={plot.x0}
              y={plot.y0}
              width={plot.x1 - plot.x0}
              height={plot.y1 - plot.y0}
              rx="14"
            />
            <rect x={plot.x0} y={plot.y0} width={plot.x1 - plot.x0} height={plot.y1 - plot.y0} rx="14" fill={`url(#${uid}-dots)`} />
            <rect
              x={midX}
              y={plot.y0}
              width={plot.x1 - midX}
              height={midY - plot.y0}
              fill={`url(#${uid}-downtown)`}
              aria-hidden="true"
            />

            {/* midlines at the medians (the scale puts them at the centre) */}
            <line className="cgrid__midline" x1={midX} y1={plot.y0 + 6} x2={midX} y2={plot.y1 - 6} />
            <line className="cgrid__midline" x1={plot.x0 + 6} y1={midY} x2={plot.x1 - 6} y2={midY} />

            {quadrantLabels.map(l => (
              <text
                key={l.q}
                className={`cgrid__quadrant cgrid__quadrant--${l.q}${active?.quadrant === l.q ? " is-lit" : ""}`}
                x={l.x}
                y={l.y}
                textAnchor={l.anchor}
                aria-hidden="true"
              >
                {l.text}
              </text>
            ))}

            {/* axes */}
            <line
              className="cgrid__axis"
              x1={plot.x0}
              y1={plot.y1 + 14}
              x2={plot.x1}
              y2={plot.y1 + 14}
              markerEnd={`url(#${uid}-arrow)`}
            />
            <text className="cgrid__axis-label" x={plot.x0} y={plot.y1 + 32} aria-hidden="true">
              Market presence (reviews)
            </text>
            <line
              className="cgrid__axis"
              x1={plot.x0 - 14}
              y1={plot.y1}
              x2={plot.x0 - 14}
              y2={plot.y0}
              markerEnd={`url(#${uid}-arrow)`}
            />
            <text
              className="cgrid__axis-label"
              transform={`translate(${plot.x0 - 22} ${plot.y1}) rotate(-90)`}
              aria-hidden="true"
            >
              Satisfaction
            </text>

            {/* the lights */}
            {placed.map(p => {
              const look = LOOK[p.quadrant];
              const isActive = p.id === activeId;
              const label = labels.find(l => l.id === p.id);
              const showLabel = !isActive && shown.has(p.id) && label;
              return (
                <a
                  key={p.id}
                  href={`/p/${p.slug}`}
                  className={`cgrid__point cgrid__point--${p.quadrant}${isActive ? " is-active" : ""}`}
                  aria-label={`${p.name}, ${QUADRANT_ONE[p.quadrant]}`}
                  style={{ ["--i" as string]: p.order }}
                  onClick={e => open(e, p.slug)}
                  onPointerEnter={e => e.pointerType === "mouse" && setActive(p.id)}
                  onPointerLeave={e => e.pointerType === "mouse" && setActive(null)}
                  onFocus={() => setActive(p.id)}
                  onBlur={() => setActive(null)}
                >
                  <circle className="cgrid__halo" cx={p.x} cy={p.y} r={look.halo * (isActive ? 1.35 : 1)} fill={`url(#${uid}-halo-${p.quadrant})`} />
                  <circle className="cgrid__core" cx={p.x} cy={p.y} r={look.core} />
                  {isActive && <circle className="cgrid__ring" cx={p.x} cy={p.y} r={look.core + 6} />}
                  <circle className="cgrid__hit" cx={p.x} cy={p.y} r={16} />
                  {showLabel && (
                    <text
                      className="cgrid__name"
                      x={label.anchorRight ? p.x + 10 : p.x - 10}
                      y={p.y + 4}
                      textAnchor={label.anchorRight ? "start" : "end"}
                      aria-hidden="true"
                    >
                      {p.name}
                    </text>
                  )}
                </a>
              );
            })}
          </svg>
        )}

        {tooFew && width > 0 && (
          <p className="cgrid__few" style={{ top: M.top, left: M.left, right: M.right, bottom: M.bottom }}>
            <span>Not enough reviewed products to plot yet</span>
          </p>
        )}

        {active && tip && (
          <div className={`cgrid__tip cgrid__tip--${active.quadrant}`} style={tip} aria-hidden="true">
            <span className="cgrid__tip-name">{active.name}</span>
            <span className="cgrid__tip-quadrant">{QUADRANT_ONE[active.quadrant]}</span>
            <dl className="cgrid__tip-figures">
              <div>
                <dt>Satisfaction</dt>
                <dd className="num">{asPercent(active.satisfaction)}</dd>
              </div>
              <div>
                <dt>Presence</dt>
                <dd className="num">{asPercent(active.presence)}</dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
