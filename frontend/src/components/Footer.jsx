import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { PHOTO_CREDITS } from "../constants";

export default function Footer({ onNotify }) {
  const [email, setEmail] = useState("");

  const handleSubscribe = (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    if (onNotify) {
      onNotify("Subscribed", "Thanks for joining Crumb & Candle updates.");
    }
    setEmail("");
  };

  return (
    <footer className="hero-texture px-8 py-12 text-ink-light">
      <div className="mb-10 flex flex-wrap items-start justify-between gap-8">
        {/* Newsletter signup matching editorial footer */}
        <div className="max-w-sm">
          <p className="m-0 mb-3 text-sm leading-relaxed text-ink-light/95">
            Elevate your celebration with fresh bakes, seasonal drops, and sweet offers.
          </p>
          <form onSubmit={handleSubscribe} className="flex items-center gap-2">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              aria-label="Email for newsletter"
              className="min-w-0 flex-1 rounded-full border border-ink-light/70 bg-transparent px-4 py-2 text-sm text-ink-light placeholder:text-ink-light/65 focus:border-ink-light focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className="grid h-9 w-9 flex-none cursor-pointer place-items-center rounded-full border border-ink-light/80 bg-transparent text-ink-light transition-colors hover:bg-ink-light hover:text-cocoa"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </form>
        </div>

        <div className="md:text-right">
          <div className="font-display-tight text-[4.5rem] leading-[0.88]">Crumb &amp; Candle</div>
          <p className="mt-2 max-w-xs text-sm text-ink-light/90 md:ml-auto">
            Cakes crafted with care, creating smiles one slice at a time.
          </p>
        </div>
      </div>

      {/* 4-column footer links */}
      <div className="grid grid-cols-2 gap-6 border-t border-ink-light/20 pt-8 text-sm sm:grid-cols-4">
        <div className="space-y-1">
          <p className="mb-2 font-bold text-white">Contact</p>
          <p className="m-0">[store address], Mumbai</p>
          <a href="tel:+910000000000" className="block text-ink-light/90 no-underline hover:underline">
            +91 00000 00000
          </a>
          <p className="m-0 text-ink-light/85">Open 9 AM to 9 PM</p>
        </div>

        <div className="space-y-1">
          <p className="mb-2 font-bold text-white">Social Media</p>
          <a href="https://instagram.com/" className="block text-ink-light/90 no-underline hover:underline">
            Instagram
          </a>
          <a href="https://wa.me/910000000000" className="block text-ink-light/90 no-underline hover:underline">
            WhatsApp
          </a>
        </div>

        <div className="space-y-1">
          <p className="mb-2 font-bold text-white">Bakery</p>
          <Link to="/about" className="block text-ink-light/90 no-underline hover:underline">
            About us
          </Link>
          <Link to="/menu" className="block text-ink-light/90 no-underline hover:underline">
            Our menu
          </Link>
          <Link to="/custom" className="block text-ink-light/90 no-underline hover:underline">
            Custom cakes
          </Link>
        </div>

        <div className="space-y-1">
          <p className="mb-2 font-bold text-white">Policies</p>
          <Link to="/cart" className="block text-ink-light/90 no-underline hover:underline">
            Cancellation policy
          </Link>
          <Link to="/track" className="block text-ink-light/90 no-underline hover:underline">
            Track order
          </Link>
          <p className="m-0 text-ink-light/80">FSSAI Lic. No. [your number]</p>
        </div>
      </div>

      <small className="mt-8 block text-xs leading-relaxed text-ink-light/85">
        Photo credits and licences (Wikimedia Commons):{" "}
        {PHOTO_CREDITS.map(([label, href], index) => (
          <span key={href}>
            {index > 0 ? " · " : ""}
            <a href={href} className="text-white underline-offset-2 hover:underline">
              {label}
            </a>
          </span>
        ))}
      </small>
    </footer>
  );
}
