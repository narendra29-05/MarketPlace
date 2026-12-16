/**
 * Themed stand-ins for routes whose real screens arrive in later tasks.
 * They fetch nothing; each states the route it holds.
 */
import type { ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";

function Placeholder({ title, route, children }: { title: string; route: string; children?: ReactNode }) {
  return (
    <div className="container placeholder">
      <span className="placeholder__point" aria-hidden="true" />
      <h1>{title}</h1>
      <p className="lede">
        This screen is being built. Route <code>{route}</code>
      </p>
      {children}
      <p className="placeholder__links">
        <Link to="/categories">All categories</Link>
        <Link to="/search">Search</Link>
        <Link to="/compare">Compare</Link>
      </p>
    </div>
  );
}

export function HomePlaceholder() {
  return <Placeholder title="Find software on evidence" route="/" />;
}

export function CategoriesPlaceholder() {
  return <Placeholder title="All categories" route="/categories" />;
}

export function CategoryPlaceholder() {
  const { slug = "" } = useParams();
  return <Placeholder title="Category" route={`/c/${slug}`} />;
}

export function SearchPlaceholder() {
  const [params] = useSearchParams();
  const q = params.get("q");
  return (
    <Placeholder title="Search" route={`/search${q ? `?q=${q}` : ""}`}>
      {q && <p className="muted">You searched for “{q}”.</p>}
    </Placeholder>
  );
}

export function ProductPlaceholder() {
  const { slug = "" } = useParams();
  return <Placeholder title="Product" route={`/p/${slug}`} />;
}

export function ComparePlaceholder() {
  const [params] = useSearchParams();
  const ids = params.get("ids");
  return <Placeholder title="Compare" route={`/compare${ids ? `?ids=${ids}` : ""}`} />;
}
