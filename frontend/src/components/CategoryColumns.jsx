import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CATEGORY_CARDS } from "../constants";

export default function CategoryColumns({ onSelectCategory }) {
  const navigate = useNavigate();
  const [popup, setPopup] = useState({
    open: false,
    gliding: false,
    x: 0,
    y: 0,
    image: "",
    alt: "",
    label: "",
  });
  const popupRef = useRef(null);
  const openRef = useRef(false);

  const hidePopup = () => {
    openRef.current = false;
    setPopup((prev) => (prev.open ? { ...prev, open: false, gliding: false } : prev));
  };

  useEffect(() => {
    window.addEventListener("scroll", hidePopup, { passive: true });
    window.addEventListener("resize", hidePopup);
    return () => {
      window.removeEventListener("scroll", hidePopup);
      window.removeEventListener("resize", hidePopup);
    };
  }, []);

  const showPopupFor = (card, buttonEl) => {
    if (!buttonEl) return;
    const rect = buttonEl.getBoundingClientRect();
    const nav = document.querySelector("nav");
    const navBottom = nav ? nav.getBoundingClientRect().bottom : 0;

    const popupW = Math.min(320, window.innerWidth * 0.82);
    const popupH = popupW * 0.75 + 62;
    const halfW = popupW / 2;
    const halfH = popupH / 2;
    const margin = 16;

    const x = Math.min(
      Math.max(rect.left + rect.width / 2, halfW + margin),
      window.innerWidth - halfW - margin
    );
    const y = Math.min(
      Math.max(rect.top + rect.height / 2, navBottom + halfH + margin),
      window.innerHeight - halfH - margin
    );

    const wasOpen = openRef.current;
    openRef.current = true;

    if (wasOpen) {
      setPopup({
        open: true,
        gliding: true,
        x,
        y,
        image: card.image,
        alt: card.alt,
        label: card.popupLabel,
      });
      return;
    }

    // Position first, then flip open on next frame so the spring pop-in animates cleanly
    setPopup({
      open: false,
      gliding: false,
      x,
      y,
      image: card.image,
      alt: card.alt,
      label: card.popupLabel,
    });
    requestAnimationFrame(() => {
      if (openRef.current) {
        setPopup((prev) => ({ ...prev, open: true }));
      }
    });
  };

  const handleClick = (card) => {
    hidePopup();
    if (card.isCustom) {
      navigate("/custom");
      return;
    }
    onSelectCategory(card.category);
    navigate("/menu");
  };

  return (
    <>
      <div className="relative grid grid-cols-2 md:grid-cols-4">
        {CATEGORY_CARDS.map((card, index) => (
          <button
            key={card.shortLabel}
            type="button"
            onClick={() => handleClick(card)}
            onPointerEnter={(event) => {
              if (event.pointerType === "touch") return;
              showPopupFor(card, event.currentTarget);
            }}
            onPointerLeave={hidePopup}
            onFocus={(event) => showPopupFor(card, event.currentTarget)}
            onBlur={hidePopup}
            className={[
              "group relative z-0 flex cursor-pointer flex-col items-center justify-end gap-4 border-0 border-x border-cream px-2 py-8 text-cocoa",
              "transition-[background-color,transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
              "hover:z-[4] hover:-translate-y-1 hover:bg-cream hover:shadow-[0_14px_28px_#3b231424]",
              "focus-visible:z-[4] focus-visible:-translate-y-1 focus-visible:bg-cream focus-visible:shadow-[0_14px_28px_#3b231424]",
              index % 2 === 1 ? "bg-cream" : "bg-paper",
            ].join(" ")}
          >
            <span className="font-display-tight text-[clamp(2rem,4vw,3rem)] [writing-mode:vertical-rl]">
              {card.shortLabel}
            </span>
            <img
              src={card.image}
              alt={card.alt}
              className="aspect-square h-[130px] w-[130px] rounded-full object-cover transition-[transform,box-shadow] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:-translate-y-1.5 group-hover:scale-[1.08] group-hover:shadow-[0_14px_26px_#3b231438]"
            />
          </button>
        ))}
      </div>

      {/* Smooth floating spring Image Popup */}
      <div
        ref={popupRef}
        aria-hidden={!popup.open}
        style={{
          left: `${popup.x.toFixed(1)}px`,
          top: `${popup.y.toFixed(1)}px`,
          transitionTimingFunction: "cubic-bezier(0.34, 1.42, 0.64, 1)",
          transitionProperty: popup.gliding ? "opacity, transform, left, top" : "opacity, transform",
          transitionDuration: popup.gliding ? "320ms" : "420ms",
        }}
        className={[
          "pointer-events-none fixed z-30 w-[min(320px,82vw)] rounded-[22px] border-2 border-cream bg-input-bg p-2.5 text-center shadow-[0_28px_60px_#2b150866] will-change-[transform,opacity,left,top]",
          popup.open
            ? "scale-100 -translate-x-1/2 -translate-y-1/2 opacity-100"
            : "scale-[0.72] -translate-x-1/2 -translate-y-[44%] opacity-0",
        ].join(" ")}
      >
        {popup.image && (
          <img
            src={popup.image}
            alt={popup.alt}
            className={[
              "block aspect-[4/3] w-full rounded-[14px] object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
              popup.open ? "scale-100" : "scale-[1.06]",
            ].join(" ")}
          />
        )}
        <span className="font-display-tight mt-2.5 block text-[1.9rem] tracking-[0.02em] text-cocoa">
          {popup.label}
        </span>
      </div>
    </>
  );
}
