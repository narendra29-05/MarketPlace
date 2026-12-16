import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";

export default function NotFoundPage() {
  return (
    <div className="container not-found">
      <EmptyState
        title="There's no page at this address"
        body="The link may be old or mistyped. Start from the categories, or search for the product by name."
        action={
          <>
            <Link to="/categories" className="btn btn--primary">
              Browse categories
            </Link>
            <Link to="/search" className="btn btn--outline">
              Search software
            </Link>
          </>
        }
      />
    </div>
  );
}
