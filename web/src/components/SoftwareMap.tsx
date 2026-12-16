/**
 * The software map: every product is a point of light, clustered by category group.
 * Brighter = better rated, bigger = more reviewed. Canvas for the lights, HTML for the
 * labels and tooltip, and a visually-hidden list of real links for keyboard and screen readers
 * (focusing a link lights up its point on the map).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { MapPoint } from "../api";
import { formatRating, pluralize } from "../lib/format";
import { layoutClusters, layoutMap, type Cluster, type PlacedPoint } from "../lib/mapLayout";
import { GlowScore } from "./GlowScore";

export interface SoftwareMapProps {
  points: MapPoint[];
  /** Group to spotlight; others dim. */
  spotlight?: string | null;
  className?: string;
}

type Rgb = [number, number, number];

interface Palette {
  gold: Rgb;
  amber: Rgb;
  ember: Rgb;
  text: Rgb;
}

/** Reads a colour custom property (hex or rgb[a]) as an RGB triple. */
function readRgb(style: CSSStyleDeclaration, name: string, fallback: Rgb): Rgb {
  const raw = style.getPropertyValue(name).trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(raw);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const rgb = /rgba?\(([^)]+)\)/i.exec(raw);
  if (rgb) {
    const [r, g, b] = rgb[1].split(",").map(s => parseFloat(s));
    if ([r, g, b].every(Number.isFinite)) return [r, g, b];
  }
  return fallback;
}

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement);
  const grey: Rgb = [200, 200, 200];
  return {
    gold: readRgb(style, "--gold", grey),
    amber: readRgb(style, "--amber", grey),
    ember: readRgb(style, "--ember", grey),
    text: readRgb(style, "--text", grey),
  };
}

const rgba = ([r, g, b]: Rgb, a: number) => `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, a))})`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Each point joins the nearest point placed before it in its town: a faint road network. */
function buildRoads(placed: PlacedPoint[]): [PlacedPoint, PlacedPoint][] {
  const roads: [PlacedPoint, PlacedPoint][] = [];
  const seen = new Map<string, PlacedPoint[]>();
  for (const p of placed) {
    const town = seen.get(p.categoryGroup) ?? [];
    let best: PlacedPoint | null = null;
    let bestD = Infinity;
    for (const q of town) {
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
    if (best) roads.push([best, p]);
    town.push(p);
    seen.set(p.categoryGroup, town);
  }
  return roads;
}

/** Highways: each town to its nearest neighbouring town. */
function buildHighways(clusters: Cluster[]): [Cluster, Cluster][] {
  const pairs = new Set<string>();
  const out: [Cluster, Cluster][] = [];
  for (const a of clusters) {
    let best: Cluster | null = null;
    let bestD = Infinity;
    for (const b of clusters) {
      if (a === b) continue;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    if (!best) continue;
    const key = [a.name, best.name].sort().join("|");
    if (pairs.has(key)) continue;
    pairs.add(key);
    out.push([a, best]);
  }
  return out;
}

const INTRO_MS = 1400;

function usePrefersReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

export function SoftwareMap({ points, spotlight = null, className = "" }: SoftwareMapProps) {
  const navigate = useNavigate();
  const listId = useId();
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [activeId, setActiveId] = useState<number | null>(null);
  /** Touch: first tap reveals, second tap on the same light opens it. */
  const [pinned, setPinned] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const placed = useMemo(() => layoutMap(points, size.width, size.height), [points, size]);
  const clusters = useMemo(() => layoutClusters(points, size.width, size.height), [points, size]);
  const roads = useMemo(() => buildRoads(placed), [placed]);
  const highways = useMemo(() => buildHighways(clusters), [clusters]);
  const active = placed.find(p => p.id === activeId) ?? null;

  // Values the draw loop reads without restarting.
  const live = useRef({ activeId, spotlight });
  live.current = { activeId, spotlight };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const observer = new ResizeObserver(entries => {
      const box = entries[0].contentRect;
      setSize(prev =>
        Math.round(prev.width) === Math.round(box.width) && Math.round(prev.height) === Math.round(box.height)
          ? prev
          : { width: Math.round(box.width), height: Math.round(box.height) },
      );
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || size.width === 0 || size.height === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const palette = readPalette();
    const order = new Map<number, number>();
    placed.forEach((p, i) => order.set(p.id, i));
    const start = performance.now();

    const draw = (now: number) => {
      const elapsed = reducedMotion ? Infinity : now - start;
      const { activeId: hot, spotlight: lit } = live.current;
      const dimFor = (group: string) => (lit && lit !== group ? 0.22 : 1);

      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, size.width, size.height);
      ctx.globalCompositeOperation = "lighter";

      // Light pollution over each town.
      for (const c of clusters) {
        const boost = lit === c.name ? 1.8 : 1;
        const haze = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.spread * 1.7);
        haze.addColorStop(0, rgba(palette.amber, 0.075 * boost * dimFor(c.name)));
        haze.addColorStop(0.55, rgba(palette.ember, 0.025 * boost * dimFor(c.name)));
        haze.addColorStop(1, rgba(palette.ember, 0));
        ctx.fillStyle = haze;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.spread * 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Highways between towns, then roads inside them.
      const introT = Math.min(1, elapsed / INTRO_MS);
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 5]);
      for (const [a, b] of highways) {
        ctx.strokeStyle = rgba(palette.amber, 0.07 * introT * (lit ? 0.5 : 1));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 - Math.abs(a.x - b.x) * 0.06;
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      for (const [a, b] of roads) {
        ctx.strokeStyle = rgba(palette.amber, 0.1 * introT * dimFor(a.categoryGroup));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      for (const p of placed) {
        // Towns light up from the centre outwards on first paint.
        const delay = (order.get(p.id) ?? 0) * 14;
        const appear = Math.min(1, Math.max(0, (elapsed - delay) / 600));
        if (appear <= 0) continue;
        const twinkle = reducedMotion
          ? 1
          : 1 - 0.28 * (0.5 + 0.5 * Math.sin((now / (2600 + p.phase * 2400)) * Math.PI * 2 + p.phase * 40));
        const isHot = p.id === hot;
        const alpha = p.brightness * appear * twinkle * dimFor(p.categoryGroup) * (isHot ? 1.25 : 1);
        // Well-rated lights burn gold-white; poorly rated ones smoulder ember.
        const hue = mix(palette.ember, palette.gold, Math.max(0, (p.brightness - 0.25) / 0.75));
        const halo = p.radius * (3 + 3 * p.brightness) * (isHot ? 1.5 : 1);

        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, halo);
        glow.addColorStop(0, rgba(hue, 0.55 * alpha));
        glow.addColorStop(0.35, rgba(palette.amber, 0.16 * alpha));
        glow.addColorStop(1, rgba(palette.amber, 0));
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(p.x, p.y, halo, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rgba(mix(hue, palette.text, p.brightness * 0.6), Math.min(1, alpha * 1.1));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * (isHot ? 1.2 : 1), 0, Math.PI * 2);
        ctx.fill();
      }

      const target = placed.find(p => p.id === hot);
      if (target) {
        ctx.globalCompositeOperation = "source-over";
        ctx.strokeStyle = rgba(palette.gold, 0.9);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(target.x, target.y, target.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    if (reducedMotion) {
      draw(performance.now());
      // Repaint on hover / spotlight changes only.
      let last = JSON.stringify(live.current);
      const id = window.setInterval(() => {
        const next = JSON.stringify(live.current);
        if (next !== last) {
          last = next;
          draw(performance.now());
        }
      }, 50);
      return () => window.clearInterval(id);
    }

    let raf = 0;
    let visible = true;
    const loop = (now: number) => {
      draw(now);
      raf = visible ? requestAnimationFrame(loop) : 0;
    };
    const io = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [placed, clusters, roads, highways, size, reducedMotion]);

  const hitTest = useCallback(
    (clientX: number, clientY: number): PlacedPoint | null => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return null;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      let best: PlacedPoint | null = null;
      let bestD = Infinity;
      for (const p of placed) {
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < Math.max(p.radius + 8, 14) && d < bestD) {
          bestD = d;
          best = p;
        }
      }
      return best;
    },
    [placed],
  );

  const onPointerMove = (e: ReactPointerEvent) => {
    if (e.pointerType === "touch") return;
    const hit = hitTest(e.clientX, e.clientY);
    setActiveId(hit?.id ?? null);
    setPinned(false);
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    const hit = hitTest(e.clientX, e.clientY);
    if (e.pointerType === "touch") {
      if (hit && hit.id === activeId && pinned) navigate(`/p/${hit.slug}`);
      else {
        setActiveId(hit?.id ?? null);
        setPinned(!!hit);
      }
      return;
    }
    if (hit) navigate(`/p/${hit.slug}`);
  };

  const groupCount = clusters.length;
  const label = `Map of ${pluralize(points.length, "product")} across ${pluralize(groupCount, "category", "categories")}. Brighter lights are better rated; larger lights have more reviews.`;

  // Tooltip placement: right of the light, flipped left near the right edge, kept inside.
  const tip = active
    ? {
        left: active.x > size.width - 240 ? undefined : active.x + active.radius + 14,
        right: active.x > size.width - 240 ? size.width - active.x + active.radius + 14 : undefined,
        top: Math.min(Math.max(active.y - 34, 8), Math.max(8, size.height - 104)),
      }
    : null;

  return (
    <div className={`software-map ${className}`.trim()}>
      <div
        ref={frameRef}
        className={`software-map__frame${active ? " is-pointing" : ""}`}
        onPointerLeave={() => !pinned && setActiveId(null)}
      >
        <canvas
          ref={canvasRef}
          className="software-map__canvas"
          role="img"
          aria-label={label}
          style={{ width: size.width, height: size.height }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
        />
        <div className="software-map__labels" aria-hidden="true">
          {clusters.map(c => (
            <span
              key={c.name}
              className={`software-map__label${spotlight === c.name ? " is-lit" : ""}${spotlight && spotlight !== c.name ? " is-dim" : ""}`}
              style={{
                left: Math.min(Math.max(c.x, 64), size.width - 64),
                top: Math.min(c.y + c.spread * 0.82 + 14, size.height - 22),
              }}
            >
              {c.name}
            </span>
          ))}
        </div>
        {active && tip && (
          <div className="software-map__tip" style={tip} aria-hidden="true">
            <span className="software-map__tip-name">{active.name}</span>
            <span className="software-map__tip-group">{active.categoryGroup}</span>
            <GlowScore value={active.rating} count={active.reviewCount} size="sm" />
            {pinned && <span className="software-map__tip-hint">Tap again to open</span>}
          </div>
        )}
      </div>

      <div className="visually-hidden" id={listId}>
        <p>Products on the map, by category group</p>
        <ul>
          {[...points]
            .sort((a, b) => a.categoryGroup.localeCompare(b.categoryGroup, "en") || a.name.localeCompare(b.name, "en"))
            .map(p => (
              <li key={p.id}>
                <Link
                  to={`/p/${p.slug}`}
                  onFocus={() => {
                    setActiveId(p.id);
                    setPinned(false);
                  }}
                  onBlur={() => setActiveId(cur => (cur === p.id ? null : cur))}
                >
                  {p.name}, {p.categoryGroup},{" "}
                  {p.reviewCount > 0 ? `rated ${formatRating(p.rating)} from ${pluralize(p.reviewCount, "review")}` : "no ratings yet"}
                </Link>
              </li>
            ))}
        </ul>
      </div>
    </div>
  );
}
