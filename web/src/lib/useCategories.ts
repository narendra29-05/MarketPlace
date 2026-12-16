import { useCallback, useEffect, useState } from "react";
import { catalog, type Category } from "../api";

/** Display order for category groups; groups not listed follow alphabetically. */
const GROUP_ORDER = ["Sales & Marketing", "Customer", "Finance", "People", "Operations", "IT & Security"];

export interface CategoryGroupView {
  name: string;
  categories: Category[];
  productCount: number;
}

/** Groups the flat `/catalog/categories` list by groupName, in display order, names sorted A–Z. */
export function groupCategories(categories: Category[]): CategoryGroupView[] {
  const groups = new Map<string, Category[]>();
  for (const category of categories) {
    if (!category.isActive) continue;
    const name = category.groupName ?? "More";
    groups.set(name, [...(groups.get(name) ?? []), category]);
  }
  const rank = (name: string) => {
    const index = GROUP_ORDER.indexOf(name);
    return index < 0 ? GROUP_ORDER.length : index;
  };
  return [...groups.entries()]
    .sort(([a], [b]) => rank(a) - rank(b) || a.localeCompare(b))
    .map(([name, list]) => ({
      name,
      categories: [...list].sort((a, b) => a.name.localeCompare(b.name)),
      productCount: list.reduce((sum, category) => sum + category.productCount, 0),
    }));
}

let cache: Category[] | null = null;
let inflight: Promise<Category[]> | null = null;

function load(force = false): Promise<Category[]> {
  if (cache && !force) return Promise.resolve(cache);
  if (!inflight || force) {
    inflight = catalog
      .categories()
      .then(result => {
        cache = result;
        return result;
      })
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export interface CategoriesState {
  categories: Category[];
  groups: CategoryGroupView[];
  loading: boolean;
  error: string | null;
  retry: () => void;
}

/** Categories for navigation, fetched once per page load and shared between NavBar and Footer. */
export function useCategories(): CategoriesState {
  const [categories, setCategories] = useState<Category[]>(cache ?? []);
  const [loading, setLoading] = useState(cache === null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    load(attempt > 0)
      .then(result => {
        if (!alive) return;
        setCategories(result);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (alive) setError(reason instanceof Error ? reason.message : "Categories could not be loaded.");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setAttempt(current => current + 1);
  }, []);

  return { categories, groups: groupCategories(categories), loading, error, retry };
}
