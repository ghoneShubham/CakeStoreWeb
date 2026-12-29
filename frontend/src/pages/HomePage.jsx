import { Heart, MessageCircle, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import CategoryColumns from "../components/CategoryColumns";
import FeatureRing from "../components/FeatureRing";
import HeroCookie3D from "../components/HeroCookie3D";
import HeroSlider from "../components/HeroSlider";
import StatementBands from "../components/StatementBands";
import Testimonials from "../components/Testimonials";
import { getFallbackArt } from "../constants";

const HERO_PREVIEWS = [
  { label: "Chocolate", image: getFallbackArt("Chocolate") },
  { label: "Red velvet", image: getFallbackArt("Red velvet") },
  { label: "Mango", image: getFallbackArt("Mango") },
];

export default function HomePage({ onSelectCategory }) {
  return (
    <>
      <header className="hero-texture relative z-[5] overflow-x-clip overflow-y-visible pt-4 text-center text-ink-light">
        <div className="relative flex flex-wrap items-start justify-between gap-4 px-[5vw] text-left">
          {/* Left tagline + heart badge + compact social pills */}
          <div className="flex flex-col gap-3">
            <p className="m-0 max-w-[14rem] text-sm leading-snug text-ink-light/95">
              From our ovens to your table, baked the day you need it.
            </p>
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full border border-ink-light/60 text-ink-light"
            >
              <Heart className="h-4 w-4 fill-ink-light" />
            </span>
            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://instagram.com/"
                aria-label="Instagram"
                className="grid h-7 w-7 place-items-center rounded-full bg-ink-light text-cocoa transition-transform hover:scale-110"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-3.5 w-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://wa.me/910000000000"
                aria-label="WhatsApp"
                className="grid h-7 w-7 place-items-center rounded-full bg-ink-light text-cocoa transition-transform hover:scale-110"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </a>
              <a
                href="tel:+910000000000"
                aria-label="Call us"
                className="grid h-7 w-7 place-items-center rounded-full bg-ink-light text-cocoa transition-transform hover:scale-110"
              >
                <Phone className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right mini circular cake previews + tagline */}
          <div className="flex flex-col items-end gap-2.5 text-right">
            <div className="flex items-center gap-2">
              {HERO_PREVIEWS.map((preview) => (
                <Link
                  key={preview.label}
                  to="/menu"
                  aria-label={`View ${preview.label} cakes`}
                  className="block h-10 w-10 overflow-hidden rounded-full border-2 border-ink-light/80 shadow-md transition-transform hover:scale-110"
                >
                  <img
                    src={preview.image}
                    alt={preview.label}
                    className="h-full w-full object-cover"
                  />
                </Link>
              ))}
            </div>
            <p className="m-0 max-w-[14rem] text-sm leading-snug text-ink-light/95">
              Eggless or classic, delivered fresh in select Mumbai pincodes.
            </p>
          </div>

          {/* Playful curved hand-drawn arrows pointing gently to the 3D cookie */}
          <svg
            aria-hidden="true"
            viewBox="0 0 110 70"
            className="pointer-events-none absolute top-14 left-[20%] hidden h-14 w-24 text-ink-light/70 md:block"
            fill="none"
          >
            <path
              d="M6 48 C 28 58, 36 16, 56 26 C 72 34, 78 24, 98 20"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M90 14 L100 20 L92 28"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 110 70"
            className="pointer-events-none absolute top-16 right-[20%] hidden h-14 w-24 text-ink-light/70 md:block"
            fill="none"
          >
            <path
              d="M102 12 C 74 4, 76 48, 46 38 C 28 32, 22 44, 10 50"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M18 42 L8 50 L19 56"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <HeroCookie3D />

        <h1 className="relative z-[1] m-0 origin-bottom scale-y-[1.45] text-[min(12vw,9rem)]">
          Cake the day
        </h1>
      </header>

      <HeroSlider />
      <FeatureRing />
      <StatementBands />
      <CategoryColumns onSelectCategory={onSelectCategory} />
      <Testimonials />
    </>
  );
}
