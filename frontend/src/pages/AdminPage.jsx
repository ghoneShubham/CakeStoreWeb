import { useState } from "react";
import { adminRequest } from "../lib/api";

export default function AdminPage({ onNotify }) {
  const [adminKey, setAdminKey] = useState("");
  const [day, setDay] = useState("");
  const [filter, setFilter] = useState("");
  const [data, setData] = useState(null);

  const loadDashboard = async () => {
    try {
      const result = await adminRequest(`?day=${encodeURIComponent(day)}`, adminKey);
      setData(result);
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const blockDate = async () => {
    if (!day) return;
    try {
      await adminRequest("/blackouts", adminKey, "POST", { date: day });
      await loadDashboard();
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const addProduct = async () => {
    const name = prompt("Product name");
    const price = Number(prompt("Price for 500g in ₹"));
    if (!name || !(price > 0)) return;
    try {
      await adminRequest("/products", adminKey, "POST", {
        name,
        category: "Signature Cakes",
        flavor: "Other",
        occasion: "Birthday",
        prices: { "500g": price },
        diet: ["Eggless"],
        lead_hours: 4,
        in_stock: true,
        image: "",
        slice_image: "",
        allergens: "Dairy, gluten, soy, nuts",
        storage: "Refrigerate.",
      });
      await loadDashboard();
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const editProduct = async (product) => {
    const raw = prompt(
      "Prices and lead hours",
      JSON.stringify({ prices: product.prices, lead_hours: product.lead_hours })
    );
    if (!raw) return;
    try {
      await adminRequest(`/products/${product.id}`, adminKey, "PUT", JSON.parse(raw));
      await loadDashboard();
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const toggleStock = async (product) => {
    try {
      await adminRequest(`/products/${product.id}`, adminKey, "PUT", {
        in_stock: !product.in_stock,
      });
      await loadDashboard();
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const updateOrderStatus = async (orderId, status) => {
    try {
      await adminRequest(`/orders/${orderId}`, adminKey, "PUT", { status });
      await loadDashboard();
    } catch (error) {
      onNotify("Admin error", error.message, false);
    }
  };

  const visibleOrders = data
    ? data.orders.filter((order) => `${order.method} ${order.status}`.includes(filter))
    : [];

  return (
    <section className="mx-auto max-w-4xl px-4 py-10">
      <h2 className="mt-0 mb-4 text-5xl">Bakery admin</h2>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <input
          type="password"
          value={adminKey}
          onChange={(e) => setAdminKey(e.target.value)}
          placeholder="Admin key"
          className="rounded-lg border-2 border-cocoa bg-input-bg px-3 py-2"
        />
        <input
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="rounded-lg border-2 border-cocoa bg-input-bg px-3 py-2"
        />
        <button
          type="button"
          onClick={loadDashboard}
          className="cursor-pointer rounded-full bg-brand px-4 py-2 font-bold text-btn-ink hover:bg-cocoa"
        >
          Load
        </button>
        <button
          type="button"
          onClick={blockDate}
          className="cursor-pointer rounded-full border-2 border-cocoa px-4 py-2 font-bold text-cocoa hover:bg-cream"
        >
          Block this date
        </button>
        <button
          type="button"
          onClick={addProduct}
          className="cursor-pointer rounded-full border-2 border-cocoa px-4 py-2 font-bold text-cocoa hover:bg-cream"
        >
          Add product
        </button>
      </div>

      {data && (
        <div className="space-y-8">
          <div>
            <h3 className="mb-2 text-3xl">Production sheet</h3>
            {Object.keys(data.sheet).length ? (
              <ul className="list-disc pl-5">
                {Object.entries(data.sheet).map(([label, qty]) => (
                  <li key={label}>
                    {qty} × {label}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-cocoa/70">No confirmed or baking orders yet.</p>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-3xl">Orders</h3>
            <label className="mb-3 inline-flex items-center gap-2 text-sm">
              Show
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="rounded-lg border border-cocoa bg-input-bg px-2 py-1"
              >
                <option value="">All</option>
                <option value="delivery">delivery</option>
                <option value="pickup">pickup</option>
                {data.statuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>

            <div className="divide-y divide-cream rounded-2xl border-2 border-cream bg-input-bg p-4">
              {visibleOrders.length ? (
                visibleOrders.map((order) => (
                  <div key={order.id} className="space-y-1 py-3">
                    <p className="m-0 font-medium">
                      #{order.id} {order.date} {order.slot}, {order.name} ({order.phone}),{" "}
                      {order.method} {order.address}, ₹{order.total}
                    </p>
                    <p className="m-0 text-sm text-cocoa/80">
                      {order.items
                        .map(
                          (item) =>
                            `${item.qty}× ${item.name} ${item.weight} ${item.diet} ${item.message} ${item.addons.join(", ")}`
                        )
                        .join("; ")}
                    </p>
                    <select
                      value={order.status}
                      onChange={(e) => updateOrderStatus(order.id, e.target.value)}
                      className="mt-1 rounded-lg border border-cocoa bg-white px-2 py-1 text-sm"
                    >
                      {data.statuses.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                ))
              ) : (
                <p className="py-2 text-sm text-cocoa/70">No orders match this filter.</p>
              )}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-3xl">Products</h3>
            <div className="space-y-2">
              {data.products.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center gap-2 rounded-xl bg-input-bg p-3"
                >
                  <strong className="mr-auto">{product.name}</strong>
                  <button
                    type="button"
                    onClick={() => toggleStock(product)}
                    className="cursor-pointer rounded-full border border-cocoa px-3 py-1 text-sm hover:bg-cream"
                  >
                    {product.in_stock ? "Mark out of stock" : "Mark in stock"}
                  </button>
                  <button
                    type="button"
                    onClick={() => editProduct(product)}
                    className="cursor-pointer rounded-full border border-cocoa px-3 py-1 text-sm hover:bg-cream"
                  >
                    Edit price and lead time
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-3xl">Custom inquiries</h3>
            {data.inquiries.length ? (
              <div className="space-y-2">
                {data.inquiries.map((inq) => (
                  <p key={inq.id} className="m-0 rounded-xl bg-input-bg p-3 text-sm">
                    {[
                      inq.name,
                      inq.phone,
                      inq.event_date,
                      inq.guests,
                      inq.flavor,
                      inq.method,
                      inq.theme,
                    ].join(" | ")}
                    {inq.image && (
                      <>
                        {" "}
                        <a
                          href={`/uploads/${inq.image}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-brand underline"
                        >
                          Reference image
                        </a>
                      </>
                    )}
                  </p>
                ))}
              </div>
            ) : (
              <p className="text-sm text-cocoa/70">No inquiries yet.</p>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-3xl">Blocked dates</h3>
            <p className="m-0 text-sm">
              {data.blackouts.length
                ? data.blackouts.map((entry) => entry.date).join(", ")
                : "None"}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
