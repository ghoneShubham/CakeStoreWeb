import { getFallbackArt } from "../constants";

const BANDS = [
  {
    text: "Freshly baked daily",
    image: getFallbackArt("Chocolate"),
    alt: "Chocolate cake",
    dark: false,
    imageSide: "right",
  },
  {
    text: "Baking love into every bite",
    image: getFallbackArt("Red velvet"),
    alt: "Red velvet cake",
    dark: true,
    imageSide: "left",
  },
  {
    text: "Where sweet moments begin",
    image: getFallbackArt("Mango"),
    alt: "Mango cake",
    dark: false,
    imageSide: "right",
  },
];

export default function StatementBands() {
  return (
    <div className="my-5 overflow-hidden border-y border-cream">
      {BANDS.map((band) => {
        const imageBlock = (
          <div className="hidden w-[16%] min-w-[96px] place-items-center bg-cream p-3 sm:grid">
            <img
              src={band.image}
              alt={band.alt}
              loading="lazy"
              className="aspect-square w-[84px] rounded-full object-cover shadow-md transition-transform duration-300 hover:scale-110"
            />
          </div>
        );

        return (
          <div
            key={band.text}
            className="flex items-stretch border-b border-cream last:border-b-0"
          >
            {band.imageSide === "left" && imageBlock}
            <div
              className={[
                "font-display-tight flex flex-1 items-center px-6 py-4 text-[clamp(2.4rem,7vw,5.4rem)] leading-[0.88]",
                band.dark
                  ? "justify-end bg-cocoa text-right text-ink-light"
                  : "justify-start bg-paper text-left text-cocoa",
              ].join(" ")}
            >
              {band.text}
            </div>
            {band.imageSide === "right" && imageBlock}
          </div>
        );
      })}
    </div>
  );
}
