import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { SERVINGS_BY_WEIGHT, getFallbackArt } from "../constants";

export default function ProductModal({ product, addons, onClose, onAddToCart }) {
  const weights = product ? Object.keys(product.prices) : [];
  const [weight, setWeight] = useState(weights[0] || "");
  const [diet, setDiet] = useState(product?.diet[0] || "");
  const [message, setMessage] = useState("");
  const [selectedAddons, setSelectedAddons] = useState([]);

  useEffect(() => {
    if (!product) return;
    setWeight(Object.keys(product.prices)[0] || "");
    setDiet(product.diet[0] || "");
    setMessage("");
    setSelectedAddons([]);
  }, [product]);

  if (!product) return null;

  const toggleAddon = (name) => {
    setSelectedAddons((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onAddToCart({
      product_id: product.id,
      weight,
      diet,
      message,
      addons: selectedAddons,
      qty: 1,
    });
  };

  return (
    <div
      className="fixed inset-0 z-40 grid place-items-center bg-[#2a0f2ecc] p-4"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <div
        className="w-[min(480px,94vw)] rounded-2xl bg-white p-6 text-cocoa shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-4">
          <h3 className="m-0 text-4xl">{product.name}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="cursor-pointer rounded-full border-0 bg-transparent p-1 text-cocoa hover:bg-cream"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="mx-auto aspect-square w-full max-w-[180px] overflow-hidden rounded-xl bg-cream">
            <img
              src={product.image || getFallbackArt(product.flavor)}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {product.slice_image && (
            <div className="mx-auto aspect-square w-full max-w-[180px] overflow-hidden rounded-xl bg-cream">
              <img
                src={product.slice_image}
                alt={`${product.name} slice`}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5">
          <select
            value={weight}
            onChange={(event) => setWeight(event.target.value)}
            className="w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]"
          >
            {Object.entries(product.prices).map(([w, price]) => (
              <option key={w} value={w}>
                {w}, ₹{price}
                {SERVINGS_BY_WEIGHT[w] ? `, serves ${SERVINGS_BY_WEIGHT[w]}` : ""}
              </option>
            ))}
          </select>

          <select
            value={diet}
            onChange={(event) => setDiet(event.target.value)}
            className="w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]"
          >
            {product.diet.map((option) => (
              <option key={option} value={option}>
                {option === "Egg" ? "Contains egg" : `Eggless: ${option}`}
              </option>
            ))}
          </select>

          <input
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={30}
            placeholder="Message on cake (30 characters)"
            className="w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]"
          />

          <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
            {Object.entries(addons).map(([name, price]) => (
              <label key={name} className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={selectedAddons.includes(name)}
                  onChange={() => toggleAddon(name)}
                />
                {name} +₹{price}
              </label>
            ))}
          </div>

          <p className="pt-1 text-xs leading-relaxed text-cocoa/80">
            Allergens: {product.allergens}
            <br />
            {product.storage}
          </p>

          <button
            type="submit"
            className="mt-2 inline-block cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
          >
            Add to cart
          </button>
        </form>
      </div>
    </div>
  );
}
