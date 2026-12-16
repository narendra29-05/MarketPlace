import { Link } from "react-router-dom";
import { useCategories } from "../../lib/useCategories";
import { Brand } from "./Brand";

export function Footer() {
  const { categories } = useCategories();
  const popular = [...categories].sort((a, b) => b.productCount - a.productCount).slice(0, 6);

  return (
    <footer className="footer">
      <div className="container footer__grid">
        <div className="footer__about">
          <Brand />
          <p>
            Findly ranks business software on what buyers report. Every score is the average of approved
            reviews, so the brighter a product glows, the better its customers rate it.
          </p>
        </div>

        <nav aria-label="Discover" className="footer__col">
          <h2 className="footer__heading">Discover</h2>
          <Link to="/categories">All categories</Link>
          <Link to="/search">Search software</Link>
          <Link to="/compare">Compare products</Link>
        </nav>

        {popular.length > 0 && (
          <nav aria-label="Popular categories" className="footer__col">
            <h2 className="footer__heading">Popular categories</h2>
            {popular.map(category => (
              <Link key={category.id} to={`/c/${category.slug}`}>
                {category.name}
              </Link>
            ))}
          </nav>
        )}

        <nav aria-label="For vendors" className="footer__col">
          <h2 className="footer__heading">For vendors</h2>
          <Link to="/vendor">List your product</Link>
          <Link to="/vendor">Vendor portal</Link>
          <Link to="/admin">Moderation</Link>
        </nav>
      </div>
      <div className="container footer__base">
        <span>© 2026 Findly</span>
        <span>Prices are shown in Indian rupees.</span>
      </div>
    </footer>
  );
}
