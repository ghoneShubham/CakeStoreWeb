import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../lib/api";

const fieldClass =
  "w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]";

export default function TrackPage({ lastOrder }) {
  const [orderId, setOrderId] = useState(lastOrder?.id ? String(lastOrder.id) : "");
  const [phone, setPhone] = useState(lastOrder?.phone || "");
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const lookup = useCallback(async (idValue, phoneValue) => {
    setError("");
    const query = new URLSearchParams({
      id: idValue,
      phone: phoneValue.replace(/\D/g, "").slice(-10),
    });

    try {
      const data = await apiRequest(`/api/track?${query}`);
      setOrder(data);
    } catch (err) {
      setOrder(null);
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    if (lastOrder?.id && lastOrder?.phone) {
      setOrderId(String(lastOrder.id));
      setPhone(lastOrder.phone);
      lookup(String(lastOrder.id), lastOrder.phone);
    }
  }, [lastOrder, lookup]);

  const handleSubmit = (event) => {
    event.preventDefault();
    lookup(orderId, phone);
  };

  const steps = order
    ? [
        "Pending payment",
        "Confirmed",
        "Baking",
        ...(order.method === "delivery" ? ["Out for Delivery"] : []),
        "Delivered",
      ]
    : [];
  const currentStep = order ? steps.indexOf(order.status) : -1;

  return (
    <section className="px-[5vw] py-14">
      <h2 className="mt-0 mb-6">Track your order</h2>

      <form
        onSubmit={handleSubmit}
        className="grid max-w-[520px] grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4"
      >
        <input
          type="number"
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          placeholder="Order number"
          required
          className={fieldClass}
        />
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Mobile used on the order"
          required
          className={fieldClass}
        />
        <div>
          <button
            type="submit"
            className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
          >
            Track order
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-6">
        {error && <p className="font-medium text-danger">{error}</p>}
        {order && (
          <div className="max-w-[520px] rounded-2xl border-2 border-cream bg-input-bg p-5">
            <h3 className="m-0 text-3xl">
              Order #{order.id}: {order.status}
            </h3>
            <p className="mt-1">
              {order.date}, {order.slot}, ₹{order.total}
            </p>
            {currentStep >= 0 && (
              <ol className="mt-3 list-decimal space-y-1 pl-5">
                {steps.map((label, idx) => (
                  <li key={label} className={idx > currentStep ? "opacity-35" : "font-medium"}>
                    {label}
                    {idx <= currentStep ? " ✓" : ""}
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
