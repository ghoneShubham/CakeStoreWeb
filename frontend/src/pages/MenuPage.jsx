import { useMemo, useState } from "react";
import { getFallbackArt } from "../constants";

const inputClass =
  "w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]";

export default function MenuPage({
  config,
  search,
  category,
  onCategoryChange,
  onViewProduct,
}) {
  const [flavor, setFlavor] = useState("");
  const [occasion, setOccasion] = useState("");
  const [diet, setDiet] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const options = useMemo(() => {
    const uniq = (field) => [...new Set(config.products.flatMap((p) => p[field]))];
    return {
      categories: ["", ...uniq("category")],
      flavors: uniq("flavor"),
      occasions: uniq("occasion"),
      diets: uniq("diet"),
    };
  }, [config.products]);

  const filteredProducts = useMemo(() => {
    const query = search.toLowerCase();
    return config.products.filter((product) => {
      const minPrice = Math.min(...Object.values(product.prices));
      return (
        (!category || product.category === category) &&
        product.name.toLowerCase().includes(query) &&
        (!flavor || product.flavor === flavor) &&
        (!occasion || product.occasion === occasion) &&
        (!diet || product.diet.includes(diet)) &&
        (!maxPrice || minPrice <= Number(maxPrice))
      );
    });
  }, [config.products, category, search, flavor, occasion, diet, maxPrice]);

  return (
    <section className="px-[5vw] py-14">
      <h2 className="mt-0 mb-6">Our menu</h2>

      <div className="mb-4 flex flex-wrap gap-2">
        {options.categories.map((cat) => (
          <button
            key={cat || "all"}
            type="button"
            onClick={() => onCategoryChange(cat)}
            className={[
              "cursor-pointer rounded-full border-2 px-5 py-2 font-bold transition-colors",
              category === cat
                ? "border-brand bg-brand text-btn-ink"
                : "border-cocoa bg-transparent text-cocoa hover:bg-cream",
            ].join(" ")}
          >
            {cat || "All"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        <select value={flavor} onChange={(e) => setFlavor(e.target.value)} className={inputClass}>
          <option value="">All flavours</option>
          {options.flavors.map((val) => (
            <option key={val}>{val}</option>
          ))}
        </select>

        <select value={occasion} onChange={(e) => setOccasion(e.target.value)} className={inputClass}>
          <option value="">All occasions</option>
          {options.occasions.map((val) => (
            <option key={val}>{val}</option>
          ))}
        </select>

        <select value={diet} onChange={(e) => setDiet(e.target.value)} className={inputClass}>
          <option value="">Any diet</option>
          {options.diets.map((val) => (
            <option key={val}>{val}</option>
          ))}
        </select>

        <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} className={inputClass}>
          <option value="">Any price</option>
          <option value="500">Up to ₹500</option>
          <option value="1000">Up to ₹1000</option>
        </select>
      </div>

      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(180px,220px))] justify-center gap-8">
        {filteredProducts.length ? (
          filteredProducts.map((product) => {
            const minPrice = Math.min(...Object.values(product.prices));
            return (
              <article key={product.id} className="text-center">
                <div className="mx-auto aspect-square max-w-[220px] overflow-hidden rounded-xl bg-cream">
                  <img
                    loading="lazy"
                    src={product.image || getFallbackArt(product.flavor)}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <h5 className="font-display-tight mt-2.5 mb-1 text-[1.8rem] font-black">
                  {product.name}
                </h5>
                <p className="mb-3">From ₹{minPrice}</p>
                <button
                  type="button"
                  disabled={!product.in_stock}
                  onClick={() => onViewProduct(product)}
                  className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {product.in_stock ? "Add to cart" : "Sold out"}
                </button>
              </article>
            );
          })
        ) : (
          <p className="col-span-full text-center">No cakes match. Try clearing a filter.</p>
        )}
      </div>
    </section>
  );
}
