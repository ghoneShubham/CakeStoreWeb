import { Link } from "react-router-dom";
import { getFallbackArt } from "../constants";

export default function FeatureRing() {
  return (
    <div className="feature-section relative my-5 grid place-items-center bg-cream px-[5vw] py-14">
      <p className="m-0 hidden max-w-[13rem] text-right text-sm leading-snug text-cocoa/85 md:absolute md:top-8 md:right-[5vw] md:block">
        Cakes that spark joy, creating smiles, one slice at a time.
      </p>

      <div className="relative grid w-[min(260px,70vw)] place-items-center">
        <svg viewBox="0 0 300 300" aria-hidden="true" className="animate-ring-spin text-[17px]">
          <path id="order-ring-path" fill="none" d="M150 20a130 130 0 1 1-.1 0" />
          <text fill="#1f0d02">
            <textPath href="#order-ring-path" textLength="810">
              order now · order now · order now · order now ·
            </textPath>
          </text>
        </svg>
        <Link to="/menu" aria-label="Order now" className="absolute w-[55%]">
          <img
            src={getFallbackArt("Red velvet")}
            alt="Red velvet cake"
            className="aspect-square w-full rounded-full object-cover shadow-lg transition-transform duration-300 hover:scale-105"
          />
        </Link>
      </div>

      <p className="m-0 hidden max-w-[13rem] text-left text-sm leading-snug text-cocoa/85 md:absolute md:bottom-8 md:left-[5vw] md:block">
        Sweetness in every moment, elevate your cake experience.
      </p>
    </div>
  );
}
