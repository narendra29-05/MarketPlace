import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent,
} from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useCompare } from "../../compare";
import { pluralize } from "../../lib/format";
import { useCategories, type CategoriesState } from "../../lib/useCategories";
import { CategoryIcon } from "../CategoryIcon";
import { Brand } from "./Brand";

function SearchForm({ id, autoFocus, onDone }: { id: string; autoFocus?: boolean; onDone: () => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const current = location.pathname === "/search" ? new URLSearchParams(location.search).get("q") ?? "" : "";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("q") ?? "").trim();
    navigate(value ? `/search?q=${encodeURIComponent(value)}` : "/search");
    onDone();
  }

  return (
    <form className="nav-search" role="search" onSubmit={submit}>
      <label htmlFor={id} className="visually-hidden">
        Search software
      </label>
      <Search className="nav-search__icon" size={16} aria-hidden="true" />
      <input
        key={current}
        id={id}
        name="q"
        type="search"
        defaultValue={current}
        placeholder="Search software, categories, vendors"
        autoComplete="off"
        autoFocus={autoFocus}
      />
    </form>
  );
}

function CategoryLinks({ state, onNavigate }: { state: CategoriesState; onNavigate: () => void }) {
  if (state.loading && state.groups.length === 0) {
    return <p className="mega__status">Loading categories…</p>;
  }
  if (state.error && state.groups.length === 0) {
    return (
      <div className="mega__status">
        <p>Categories didn't load. Check your connection, then try again.</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={state.retry}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className="mega__groups">
      {state.groups.map(group => (
        <section className="mega__group" key={group.name} aria-label={group.name}>
          <h2 className="mega__group-name">{group.name}</h2>
          <ul className="mega__list">
            {group.categories.map(category => (
              <li key={category.id}>
                <Link
                  to={`/c/${category.slug}`}
                  className={`mega__link${category.productCount === 0 ? " is-dim" : ""}`}
                  onClick={onNavigate}
                >
                  <CategoryIcon icon={category.icon} size={16} />
                  <span className="mega__link-name">{category.name}</span>
                  <span className="mega__count num" aria-label={pluralize(category.productCount, "product")}>
                    {category.productCount}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Sticky top bar. Desktop: brand, Categories mega-menu, search, Compare, For vendors.
 * Below 900px the menu, search and links collapse into a drawer behind the menu button.
 */
export function NavBar() {
  const categories = useCategories();
  const { items } = useCompare();
  const location = useLocation();
  const [megaOpen, setMegaOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const megaButton = useRef<HTMLButtonElement>(null);
  const megaWrap = useRef<HTMLDivElement>(null);
  const drawerButton = useRef<HTMLButtonElement>(null);
  const megaId = useId();
  const drawerId = useId();
  const searchId = useId();

  // Close everything on navigation.
  const [lastPath, setLastPath] = useState(location.pathname + location.search);
  const path = location.pathname + location.search;
  if (path !== lastPath) {
    setLastPath(path);
    setMegaOpen(false);
    setDrawerOpen(false);
  }

  useEffect(() => {
    if (!megaOpen && !drawerOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (megaOpen) {
        setMegaOpen(false);
        megaButton.current?.focus();
      }
      if (drawerOpen) {
        setDrawerOpen(false);
        drawerButton.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      if (megaOpen && megaWrap.current && !megaWrap.current.contains(event.target as Node)) setMegaOpen(false);
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [megaOpen, drawerOpen]);

  function onMegaKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setMegaOpen(true);
      requestAnimationFrame(() => megaWrap.current?.querySelector<HTMLAnchorElement>(".mega a")?.focus());
    }
  }

  // Close the mega-menu when focus leaves it (Tab past the last link).
  function onMegaBlur(event: ReactFocusEvent<HTMLDivElement>) {
    if (megaOpen && !event.currentTarget.contains(event.relatedTarget as Node | null)) setMegaOpen(false);
  }

  const close = () => {
    setMegaOpen(false);
    setDrawerOpen(false);
  };
  const compareHref = items.length >= 2 ? `/compare?ids=${items.map(item => item.id).join(",")}` : "/compare";
  const totalCategories = categories.categories.length;

  function closeOnLink(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest("a")) close();
  }

  return (
    <header className={`nav${megaOpen || drawerOpen ? " is-open" : ""}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="container nav__inner">
        <Brand onNavigate={close} />

        <div className="nav__cats" ref={megaWrap} onBlur={onMegaBlur}>
          <button
            ref={megaButton}
            type="button"
            className="nav__cats-btn"
            aria-expanded={megaOpen}
            aria-controls={megaId}
            onClick={() => setMegaOpen(open => !open)}
            onKeyDown={onMegaKeyDown}
          >
            Categories
            <ChevronDown size={16} aria-hidden="true" className="nav__chevron" />
          </button>
          <div className="mega" id={megaId} hidden={!megaOpen}>
            <div className="container mega__inner">
              <CategoryLinks state={categories} onNavigate={close} />
              <div className="mega__foot">
                <p className="mega__note">Counts are live products in each category.</p>
                <Link to="/categories" className="btn btn--outline btn--sm" onClick={close}>
                  {totalCategories ? `Browse all ${totalCategories} categories` : "Browse all categories"}
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="nav__search-slot">
          <SearchForm id={`${searchId}-desktop`} onDone={close} />
        </div>

        <nav className="nav__links" aria-label="Main">
          <NavLink to={compareHref} className={({ isActive }) => `nav__link${isActive ? " is-active" : ""}`}>
            Compare
            {items.length > 0 && (
              <span className="nav__badge num" aria-label={`${items.length} selected`}>
                {items.length}
              </span>
            )}
          </NavLink>
          <NavLink to="/vendor" className="btn btn--outline btn--sm nav__vendors">
            For vendors
          </NavLink>
        </nav>

        <button
          ref={drawerButton}
          type="button"
          className="nav__menu-btn"
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          aria-label={drawerOpen ? "Close menu" : "Open menu"}
          onClick={() => {
            setMegaOpen(false);
            setDrawerOpen(open => !open);
          }}
        >
          {drawerOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>
      </div>

      <div className="drawer" id={drawerId} hidden={!drawerOpen} onClick={closeOnLink}>
        <div className="container drawer__inner">
          {drawerOpen && <SearchForm id={`${searchId}-mobile`} autoFocus onDone={close} />}
          <nav className="drawer__links" aria-label="Main">
            <Link to="/categories">All categories</Link>
            <Link to={compareHref}>
              Compare{items.length > 0 && <span className="nav__badge num">{items.length}</span>}
            </Link>
            <Link to="/vendor">For vendors</Link>
          </nav>
          <div className="drawer__groups">
            {categories.groups.map(group => (
              <details className="drawer__group" key={group.name}>
                <summary>
                  <span>{group.name}</span>
                  <span className="num muted">{group.categories.length}</span>
                </summary>
                <ul>
                  {group.categories.map(category => (
                    <li key={category.id}>
                      <Link to={`/c/${category.slug}`}>
                        <CategoryIcon icon={category.icon} size={16} />
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            ))}
            {categories.error && categories.groups.length === 0 && (
              <button type="button" className="btn btn--outline btn--sm" onClick={categories.retry}>
                Load categories again
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
