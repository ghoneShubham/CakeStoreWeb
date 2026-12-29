import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, authJsonOptions } from "../lib/api";

const fieldClass =
  "w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]";

export default function CartPage({
  config,
  cart,
  checkoutDefaults,
  onRemoveItem,
  onClearCart,
  onNotify,
  onOrderPlaced,
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    phone: "",
    method: "delivery",
    date: "",
    slot: config.slots[0] || "",
    address: "",
    pincode: "",
  });

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      slot: prev.slot || config.slots[0] || "",
      name: prev.name || checkoutDefaults.name || "",
      phone: prev.phone || checkoutDefaults.phone || "",
      address: prev.address || checkoutDefaults.address || "",
      pincode: prev.pincode || checkoutDefaults.pincode || "",
    }));
  }, [config.slots, checkoutDefaults]);

  const subtotal = cart.reduce((sum, item) => {
    const product = config.products.find((p) => p.id === item.product_id);
    const addonTotal = item.addons.reduce((aSum, name) => aSum + (config.addons[name] || 0), 0);
    return sum + (product?.prices[item.weight] || 0) + addonTotal;
  }, 0);

  let feeLabel = "";
  if (form.method === "delivery") {
    if (subtotal >= 2000) {
      feeLabel = ", free delivery";
    } else if (config.pincodes[form.pincode]) {
      const fee = config.pincodes[form.pincode];
      feeLabel = `, delivery ₹${fee}, total ₹${subtotal + fee}`;
    } else {
      feeLabel = ", enter pincode for delivery fee";
    }
  }

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!cart.length) {
      onNotify("Your cart is empty", "Add a cake first.", false);
      return;
    }

    try {
      const result = await apiRequest(
        "/api/orders",
        authJsonOptions("POST", { ...form, items: cart })
      );
      onClearCart();
      onOrderPlaced({ id: result.id, phone: form.phone });
      navigate("/track");
      onNotify(
        "Order placed",
        `Order #${result.id} is saved. ₹${result.total} is due. We will contact you for payment.`
      );
    } catch (error) {
      onNotify("Please check", error.message, false);
    }
  };

  return (
    <section className="px-[5vw] py-14">
      <h2 className="mt-0 mb-6">Your cart</h2>

      <div className="mb-8 space-y-2">
        {cart.length ? (
          <>
            {cart.map((item, index) => {
              const product = config.products.find((p) => p.id === item.product_id);
              const addonTotal = item.addons.reduce(
                (aSum, name) => aSum + (config.addons[name] || 0),
                0
              );
              const lineTotal = (product?.prices[item.weight] || 0) + addonTotal;

              return (
                <div
                  key={`${item.product_id}-${index}`}
                  className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ccc] py-2.5"
                >
                  <span>
                    {product?.name || "Unavailable"}, {item.weight}, {item.diet}
                  </span>
                  <span className="flex items-center gap-3">
                    ₹{lineTotal}
                    <button
                      type="button"
                      onClick={() => onRemoveItem(index)}
                      className="cursor-pointer border-0 bg-transparent text-brand underline"
                    >
                      Remove
                    </button>
                  </span>
                </div>
              );
            })}
            <p className="pt-2 font-bold">
              Subtotal ₹{subtotal}
              {feeLabel}
            </p>
          </>
        ) : (
          <p>Your cart is empty. Pick a cake from the menu.</p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        <input
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          placeholder="Name"
          required
          className={fieldClass}
        />
        <input
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
          placeholder="10-digit mobile"
          required
          className={fieldClass}
        />
        <select
          value={form.method}
          onChange={(e) => updateField("method", e.target.value)}
          className={fieldClass}
        >
          <option value="delivery">Delivery</option>
          <option value="pickup">Store pickup</option>
        </select>
        <input
          type="date"
          value={form.date}
          onChange={(e) => updateField("date", e.target.value)}
          required
          className={fieldClass}
        />
        <select
          value={form.slot}
          onChange={(e) => updateField("slot", e.target.value)}
          className={fieldClass}
        >
          {config.slots.map((slot) => (
            <option key={slot}>{slot}</option>
          ))}
        </select>
        <input
          value={form.address}
          onChange={(e) => updateField("address", e.target.value)}
          placeholder="Delivery address"
          className={`${fieldClass} col-span-full`}
        />
        <input
          value={form.pincode}
          onChange={(e) => updateField("pincode", e.target.value)}
          placeholder="Pincode (400050, 400052, 400053)"
          className={fieldClass}
        />
        <p className="col-span-full text-sm">
          Cancel or reschedule free up to 24 hours before your slot. Later changes are not
          refunded. Delivery is free above ₹2000.
        </p>
        <div>
          <button
            type="submit"
            className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
          >
            Place order
          </button>
        </div>
      </form>
    </section>
  );
}
