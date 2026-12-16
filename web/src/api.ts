import { startingPriceLabel } from "./lib/format";

const API: string = import.meta.env.VITE_API_URL ?? "http://localhost:5250/api/v1";

/** A non-2xx response; `status` lets pages tell "not found" from "could not load". */
export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      if (body.errors) message = Object.values<string[]>(body.errors).flat().join(" ");
      else message = body.detail || body.title || message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json();
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

/* ---------- types (mirror of Findly.Contracts; JSON is camelCase, enums are numbers) ---------- */

export interface Paged<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** CategoryResponse — `/catalog/categories` returns a flat array of these. */
export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  iconUrl: string | null;
  isActive: boolean;
  groupName: string | null;
  /** Lucide icon key, e.g. "calculator". */
  icon: string | null;
  productCount: number;
}

/** CategoryWithCount record — used by home groups and the category page. */
export interface CategoryWithCount {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  groupName: string | null;
  icon: string | null;
  sortOrder: number;
  productCount: number;
}

export interface ListingSummary {
  id: number;
  name: string;
  slug: string;
  tagline: string | null;
  shortDescription: string;
  logoUrl: string | null;
  pricingType: number;
  startingPrice: number | null;
  pricePerUser: number | null;
  hasFreeTrial: boolean;
  freeTrialDays: number | null;
  averageRating: number;
  featuresRating: number;
  valueForMoneyRating: number;
  customerSupportRating: number;
  reviewCount: number;
  /** Lowest monthly-equivalent plan price in INR; 0 = a free plan exists; null = no priced plan. */
  startingPriceInr: number | null;
  isFeatured: boolean;
  categories: Category[];
}

/** Deployment and companySizes are bit flags — see DEPLOYMENT / COMPANY_SIZE. */
export interface ListingAttributes {
  deployment: number;
  companySizes: number;
  languages: string | null;
  supportOptions: string | null;
  isFeatured: boolean;
  headquartersCountry: string | null;
}

export interface MediaItem {
  /** 1 = screenshot, 2 = video */
  kind: number;
  url: string;
  caption: string | null;
}

export interface FeatureItem {
  groupName: string;
  name: string;
  included: boolean;
}

export interface PlanItem {
  id: number;
  name: string;
  /** null = contact vendor, 0 = free */
  priceInr: number | null;
  /** 1 = month, 2 = year, 3 = one-time */
  billingPeriod: number;
  perUser: boolean;
  highlights: string[];
  isPopular: boolean;
}

export interface ListingDetail extends ListingSummary {
  description: string | null;
  websiteUrl: string;
  demoUrl: string | null;
  foundedYear: number | null;
  vendorId: number;
  vendorCompanyName: string | null;
  attributes: ListingAttributes | null;
  media: MediaItem[];
  features: FeatureItem[];
  plans: PlanItem[];
  integrations: string[];
  /** Counts of 1..5 star reviews, index 0 = 1 star. */
  ratingDistribution: number[];
}

/** Vendor-portal / admin listing shape (ListingResponse). */
export interface ListingResponse extends ListingSummary {
  websiteUrl: string;
  description: string | null;
  status: number;
  rejectionReason: string | null;
  vendorId: number;
}

export interface Review {
  id: number;
  listingId: number;
  reviewerName: string;
  overallRating: number;
  featuresRating: number;
  valueForMoneyRating: number;
  customerSupportRating: number;
  title: string;
  body: string;
  pros: string | null;
  cons: string | null;
  status: number;
  rejectionReason?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface HomeStats {
  products: number;
  reviews: number;
  categories: number;
  vendors: number;
}

export interface MapPoint {
  id: number;
  slug: string;
  name: string;
  categoryGroup: string;
  rating: number;
  reviewCount: number;
}

export interface CategoryGroup {
  name: string;
  categories: CategoryWithCount[];
}

export interface CatalogHome {
  stats: HomeStats;
  featured: ListingSummary[];
  topRated: ListingSummary[];
  categoryGroups: CategoryGroup[];
  mapPoints: MapPoint[];
}

export type Quadrant = "leader" | "high-performer" | "contender" | "niche";

export interface GridPoint {
  id: number;
  slug: string;
  name: string;
  /** 0..1 */
  satisfaction: number;
  /** 0..1 */
  presence: number;
  quadrant: Quadrant;
}

export interface CategoryPage {
  category: CategoryWithCount;
  stats: { products: number; reviews: number; averageRating: number };
  grid: GridPoint[];
  leaders: ListingSummary[];
}

export interface FacetCount {
  key: string;
  label: string;
  count: number;
}

export interface SearchFacets {
  categories: FacetCount[];
  pricing: FacetCount[];
  deployment: FacetCount[];
  companySize: FacetCount[];
}

export interface CatalogSearch extends Paged<ListingSummary> {
  facets: SearchFacets;
}

export interface CompareItem {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
  websiteUrl: string;
  pricingType: number;
  startingPrice: number | null;
  pricePerUser: number | null;
  hasFreeTrial: boolean;
  freeTrialDays: number | null;
  averageRating: number;
  featuresRating: number;
  valueForMoneyRating: number;
  customerSupportRating: number;
  reviewCount: number;
  startingPriceInr: number | null;
  isFeatured: boolean;
  attributes: ListingAttributes | null;
  plans: PlanItem[];
  features: FeatureItem[];
  categories: Category[];
}

export interface CompareResult {
  listings: CompareItem[];
}

export interface SearchParams {
  search?: string;
  categorySlugs?: string[];
  pricingType?: number;
  minRating?: number;
  hasFreeTrial?: boolean;
  minPrice?: number;
  maxPrice?: number;
  deployment?: number;
  companySize?: number;
  featured?: boolean;
  sortBy?: number;
  page?: number;
  pageSize?: number;
}

/** Query string for `/catalog/listings`; categorySlugs repeats, empty values are dropped. */
export function searchQuery(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) value.forEach(item => query.append(key, String(item)));
    else query.set(key, String(value));
  }
  return query.toString();
}

const slugPart = (slug: string) => encodeURIComponent(slug);

/** Typed calls for the public catalog (`/catalog/*`). */
export const catalog = {
  home: () => api.get<CatalogHome>("/catalog/home"),
  categories: () => api.get<Category[]>("/catalog/categories"),
  category: (slug: string) => api.get<CategoryPage>(`/catalog/categories/${slugPart(slug)}`),
  search: (params: SearchParams) => api.get<CatalogSearch>(`/catalog/listings?${searchQuery(params)}`),
  listing: (slug: string) => api.get<ListingDetail>(`/catalog/listings/${slugPart(slug)}`),
  reviews: (slug: string, page = 1, pageSize = 10) =>
    api.get<Paged<Review>>(`/catalog/listings/${slugPart(slug)}/reviews?page=${page}&pageSize=${pageSize}`),
  alternatives: (slug: string, take = 6) =>
    api.get<ListingSummary[]>(`/catalog/listings/${slugPart(slug)}/alternatives?take=${take}`),
  compare: (ids: number[]) => api.get<CompareResult>(`/catalog/compare?ids=${ids.join(",")}`),
};

export interface Lead {
  id: number;
  listingId: number;
  listingName: string | null;
  vendorId: number;
  leadType: number;
  fullName: string;
  businessEmail: string;
  phone: string | null;
  company: string | null;
  companySize: number | null;
  message: string | null;
  status: number;
  createdAt: string;
}

export interface Vendor {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  companyName: string;
  companySize: number | null;
  industry: number | null;
  websiteUrl: string | null;
  status: number;
  rejectionReason: string | null;
  city: string | null;
  country: string | null;
}

/* ---------- enum labels (values mirror Findly.Domain.Enums) ---------- */

export const PRICING: Record<number, string> = {
  1: "Free",
  2: "Freemium",
  3: "Paid",
  4: "Contact vendor",
};

export const LEAD_TYPE: Record<number, string> = {
  1: "Contact vendor",
  2: "Request a demo",
  3: "Get a quote",
  4: "Get pricing",
};

export const LEAD_STATUS: Record<number, string> = {
  1: "New",
  2: "Contacted",
  3: "Qualified",
  4: "Converted",
  5: "Lost",
};

/** Allowed next states, mirroring Lead.TransitionTo. */
export const LEAD_NEXT: Record<number, number[]> = {
  1: [2, 5],
  2: [3, 5],
  3: [4, 5],
  4: [],
  5: [],
};

export const LISTING_STATUS: Record<number, string> = {
  1: "Pending",
  2: "Published",
  3: "Rejected",
  4: "Archived",
};

export const VENDOR_STATUS: Record<number, string> = {
  1: "Pending",
  2: "Verified",
  3: "Rejected",
};

export const INDUSTRIES: Record<number, string> = {
  1: "Manufacturing",
  2: "IT & software services",
  3: "Financial services",
  4: "Healthcare & pharma",
  5: "Retail & e-commerce",
  6: "Professional services",
  7: "Real estate & construction",
  8: "Transport & logistics",
  9: "Education",
  10: "Hospitality & travel",
  11: "Media & entertainment",
  12: "Agriculture",
  13: "Energy & utilities",
  14: "Telecommunications",
  15: "Non-profit / NGO",
  16: "Other",
};

/** Listing price line in INR (delegates to lib/format). */
export function priceLine(l: Pick<ListingSummary, "startingPriceInr" | "pricingType">): string {
  return startingPriceLabel(l);
}

export const DEPLOYMENT: Record<number, string> = { 1: "Cloud", 2: "On-premise", 4: "Mobile" };
export const COMPANY_SIZE: Record<number, string> = {
  1: "Small business (up to 50)",
  2: "Mid-market (51–1,000)",
  4: "Enterprise (1,000+)",
};
export const SORT_BY: Record<number, string> = { 1: "Highest rated", 2: "Most reviewed", 3: "Newest", 4: "Name" };
export const QUADRANT: Record<Quadrant, string> = {
  leader: "Leaders",
  "high-performer": "High performers",
  contender: "Contenders",
  niche: "Niche",
};

/** Labels of the bits set in a flags value, e.g. flagLabels(5, DEPLOYMENT) → ["Cloud", "Mobile"]. */
export function flagLabels(value: number, labels: Record<number, string>): string[] {
  return Object.entries(labels)
    .filter(([bit]) => (value & Number(bit)) !== 0)
    .map(([, label]) => label);
}
