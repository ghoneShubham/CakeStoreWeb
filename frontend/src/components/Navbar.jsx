import { Link, useLocation, useNavigate } from "react-router-dom";

export default function Navbar({ search, onSearchChange, cartCount }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleSearch = (event) => {
    onSearchChange(event.target.value);
    if (location.pathname !== "/menu") {
      navigate("/menu");
    }
  };

  return (
    <nav className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 bg-cocoa px-8 py-4 text-ink-light">
      <Link to="/" className="font-display-tight text-[2.2rem] text-ink-light no-underline">
        Crumb &amp; Candle
      </Link>
      <Link to="/" className="text-ink-light no-underline hover:underline">
        Home
      </Link>
      <Link to="/about" className="text-ink-light no-underline hover:underline">
        About
      </Link>
      <Link to="/menu" className="text-ink-light no-underline hover:underline">
        Explore Products
      </Link>
      <Link to="/custom" className="text-ink-light no-underline hover:underline">
        Customize Order
      </Link>
      <Link to="/contact" className="text-ink-light no-underline hover:underline">
        Contact Us
      </Link>
      <input
        type="search"
        value={search}
        onChange={handleSearch}
        aria-label="Search cakes"
        placeholder="Search cakes"
        className="rounded-full border-0 bg-white px-4 py-2 text-sm text-[#222] placeholder:text-neutral-500"
      />
      <Link to="/track" className="text-ink-light no-underline hover:underline">
        Track Order
      </Link>
      <Link to="/cart" className="text-ink-light no-underline hover:underline">
        Cart{cartCount > 0 ? ` (${cartCount})` : ""}
      </Link>
      <Link to="/account" className="text-ink-light no-underline hover:underline">
        Account
      </Link>
    </nav>
  );
}
