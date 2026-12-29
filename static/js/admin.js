(() => {
  "use strict";

  let dashboardData = null;

  const dom = {
    key: document.getElementById("key"),
    day: document.getElementById("day"),
    loadBtn: document.getElementById("load-btn"),
    blockBtn: document.getElementById("block-btn"),
    addBtn: document.getElementById("add-btn"),
    output: document.getElementById("out"),
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  }

  async function adminApi(path, method = "GET", body) {
    const response = await fetch(`/api/admin${path}`, {
      method,
      headers: {
        "X-Admin-Key": dom.key.value,
        "Content-Type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const error = await response.json();
      alert(error.detail || "Request failed.");
      throw new Error(error.detail || "Request failed");
    }

    return response.json();
  }

  function renderProductionSheet(sheet) {
    const items = Object.entries(sheet)
      .map(([label, qty]) => `<li>${qty} × ${escapeHtml(label)}</li>`)
      .join("");
    return `<h4>Production sheet</h4><ul>${items}</ul>`;
  }

  function renderOrders(orders, statuses) {
    const filterOptions = [
      '<option value="">All</option>',
      "<option>delivery</option>",
      "<option>pickup</option>",
      ...statuses.map((status) => `<option>${escapeHtml(status)}</option>`),
    ].join("");

    const orderRows = orders
      .map((order) => {
        const itemsText = order.items
          .map((item) =>
            escapeHtml(
              `${item.qty}× ${item.name} ${item.weight} ${item.diet} ${item.message} ${item.addons.join(", ")}`
            )
          )
          .join("; ");

        const statusOptions = statuses
          .map(
            (status) =>
              `<option ${status === order.status ? "selected" : ""}>${escapeHtml(status)}</option>`
          )
          .join("");

        return `
          <div class="border-bottom" data-filter="${escapeHtml(order.method)} ${escapeHtml(order.status)}">
            #${order.id} ${escapeHtml(order.date)} ${escapeHtml(order.slot)},
            ${escapeHtml(order.name)} ${escapeHtml(order.phone)},
            ${escapeHtml(order.method)} ${escapeHtml(order.address)},
            ₹${order.total}<br>
            ${itemsText}<br>
            <select data-order-status="${order.id}">${statusOptions}</select>
          </div>
        `;
      })
      .join("");

    return `
      <h4>Orders</h4>
      <label>Show <select id="order-filter">${filterOptions}</select></label>
      ${orderRows}
    `;
  }

  function renderProducts(products) {
    const rows = products
      .map(
        (product) => `
          <div class="product-row">
            ${escapeHtml(product.name)}
            <button type="button" data-toggle-stock="${product.id}" data-next-stock="${!product.in_stock}">
              ${product.in_stock ? "Mark out of stock" : "Mark in stock"}
            </button>
            <button type="button" data-edit-product="${product.id}">
              Edit price and lead time
            </button>
          </div>
        `
      )
      .join("");

    return `<h4>Products</h4>${rows}`;
  }

  function renderInquiries(inquiries) {
    const rows = inquiries
      .map((inquiry) => {
        const summary = [
          inquiry.name,
          inquiry.phone,
          inquiry.event_date,
          inquiry.guests,
          inquiry.flavor,
          inquiry.method,
          inquiry.theme,
        ].join(" | ");
        const imageLink = inquiry.image
          ? ` <a href="/uploads/${escapeHtml(inquiry.image)}" target="_blank">Reference image</a>`
          : "";
        return `<p>${escapeHtml(summary)}${imageLink}</p>`;
      })
      .join("");

    return `<h4>Custom inquiries</h4>${rows}`;
  }

  function renderBlackouts(blackouts) {
    const dates = blackouts.map((entry) => escapeHtml(entry.date)).join(", ");
    return `<h4>Blocked dates</h4>${dates}`;
  }

  async function loadDashboard() {
    dashboardData = await adminApi(`?day=${encodeURIComponent(dom.day.value)}`);
    dom.output.innerHTML = [
      renderProductionSheet(dashboardData.sheet),
      renderOrders(dashboardData.orders, dashboardData.statuses),
      renderProducts(dashboardData.products),
      renderInquiries(dashboardData.inquiries),
      renderBlackouts(dashboardData.blackouts),
    ].join("");
  }

  async function blockSelectedDate() {
    if (!dom.day.value) return;
    await adminApi("/blackouts", "POST", { date: dom.day.value });
    await loadDashboard();
  }

  async function editProduct(productId) {
    const product = dashboardData.products.find((p) => p.id === productId);
    if (!product) return;

    const raw = prompt(
      "Prices and lead hours",
      JSON.stringify({ prices: product.prices, lead_hours: product.lead_hours })
    );
    if (!raw) return;

    await adminApi(`/products/${productId}`, "PUT", JSON.parse(raw));
    await loadDashboard();
  }

  async function addProduct() {
    const name = prompt("Product name");
    const price = Number(prompt("Price for 500g in ₹"));
    if (!name || !(price > 0)) return;

    await adminApi("/products", "POST", {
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
  }

  function bindEvents() {
    dom.loadBtn.addEventListener("click", loadDashboard);
    dom.blockBtn.addEventListener("click", blockSelectedDate);
    dom.addBtn.addEventListener("click", addProduct);

    dom.output.addEventListener("change", async (event) => {
      if (event.target.id === "order-filter") {
        const value = event.target.value;
        dom.output.querySelectorAll("[data-filter]").forEach((row) => {
          row.hidden = !row.dataset.filter.includes(value);
        });
        return;
      }

      if (event.target.dataset.orderStatus) {
        const orderId = event.target.dataset.orderStatus;
        await adminApi(`/orders/${orderId}`, "PUT", { status: event.target.value });
        await loadDashboard();
      }
    });

    dom.output.addEventListener("click", async (event) => {
      const toggleBtn = event.target.closest("[data-toggle-stock]");
      if (toggleBtn) {
        const productId = toggleBtn.dataset.toggleStock;
        const inStock = toggleBtn.dataset.nextStock === "true";
        await adminApi(`/products/${productId}`, "PUT", { in_stock: inStock });
        await loadDashboard();
        return;
      }

      const editBtn = event.target.closest("[data-edit-product]");
      if (editBtn) {
        await editProduct(Number(editBtn.dataset.editProduct));
      }
    });
  }

  bindEvents();
})();
