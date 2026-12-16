import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useParams } from "react-router-dom";
import { CompareTray } from "./components/layout/CompareTray";
import { Footer } from "./components/layout/Footer";
import { NavBar } from "./components/layout/NavBar";
import { useCompare } from "./compare";
import AdminPage from "./pages/Admin";
import HomePage from "./pages/Home";
import NotFoundPage from "./pages/NotFound";
import CategoriesPage from "./pages/Categories";
import CategoryPage from "./pages/Category";
import {
  ComparePlaceholder,
  ProductPlaceholder,
  SearchPlaceholder,
} from "./pages/placeholders";
import VendorPortalPage from "./pages/VendorPortal";

const UiGallery = import.meta.env.DEV ? lazy(() => import("./pages/UiGallery")) : null;

/** Old listing URLs (/l/:slug) moved to /p/:slug. */
function LegacyListingRedirect() {
  const { slug = "" } = useParams();
  return <Navigate to={`/p/${slug}`} replace />;
}

export default function App() {
  const { items } = useCompare();

  return (
    <div className={`shell${items.length > 0 ? " has-tray" : ""}`}>
      <NavBar />
      <main id="main" className="shell-main" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/c/:slug" element={<CategoryPage />} />
          <Route path="/search" element={<SearchPlaceholder />} />
          <Route path="/p/:slug" element={<ProductPlaceholder />} />
          <Route path="/l/:slug" element={<LegacyListingRedirect />} />
          <Route path="/compare" element={<ComparePlaceholder />} />
          <Route
            path="/vendor"
            element={
              <div className="container legacy">
                <VendorPortalPage />
              </div>
            }
          />
          <Route
            path="/admin"
            element={
              <div className="container legacy">
                <AdminPage />
              </div>
            }
          />
          {UiGallery && (
            <Route
              path="/__ui"
              element={
                <Suspense fallback={null}>
                  <UiGallery />
                </Suspense>
              }
            />
          )}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
      <CompareTray />
    </div>
  );
}
