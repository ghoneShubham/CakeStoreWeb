import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SLIDES } from "../constants";

const SLIDE_INTERVAL_MS = 4000;

export default function HeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [resetTick, setResetTick] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SLIDES.length);
    }, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [resetTick]);

  const selectSlide = (index) => {
    setActiveIndex(index);
    setResetTick((tick) => tick + 1);
  };

  return (
    <div className="relative z-0 my-3 overflow-hidden bg-velvet">
      <div
        className="flex transition-transform duration-500 ease-out"
        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
      >
        {SLIDES.map((slide, index) => (
          <Link
            key={slide.title}
            to={slide.to}
            inert={index !== activeIndex ? true : undefined}
            className="grid h-[clamp(260px,38vw,440px)] flex-[0_0_100%] grid-cols-2 text-white no-underline"
          >
            <span className="font-display-tight self-center px-[6vw] text-[clamp(2rem,5vw,4.5rem)]">
              {slide.title}
            </span>
            <img
              src={slide.image}
              alt={slide.title}
              className="h-full min-h-0 w-full object-cover"
            />
          </Link>
        ))}
      </div>

      <div className="absolute bottom-2.5 flex w-full justify-center gap-2">
        {SLIDES.map((slide, index) => (
          <button
            key={slide.title}
            type="button"
            aria-label={`Slide ${index + 1}`}
            onClick={() => selectSlide(index)}
            className={[
              "h-[13px] w-[13px] cursor-pointer rounded-full border-2 border-white p-0 transition-colors",
              index === activeIndex ? "bg-white" : "bg-transparent",
            ].join(" ")}
          />
        ))}
      </div>
    </div>
  );
}
