(() => {
  "use strict";

  // Constants
  const PAGES = ["about", "menu", "custom", "contact", "cart", "track", "account"];
  const SERVINGS_BY_WEIGHT = {
    "250g": "1–2",
    "500g": "4–6",
    "1kg": "8–10",
    "2kg": "16–20",
  };
  const DEFAULT_ART = {
    Chocolate:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Black%20Forest%20gateau.jpg?width=700",
    "Red velvet":
      "https://commons.wikimedia.org/wiki/Special:FilePath/Red%20Velvet%20Cake%20Waldorf%20Astoria.jpg?width=700",
    Mango:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Mango%20Sponge%20Cake%20-%20Bread%20Top%20%281159076220%29.jpg?width=700",
    Walnut:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Amandine%20cake.jpg?width=700",
  };
  const SLIDE_COUNT = 6;
  const SLIDE_INTERVAL_MS = 4000;
  const TOAST_DURATION_MS = 6000;

  // Application state
  let config = null;
  let activeCategory = "";
  let cart = JSON.parse(localStorage.cart || "[]");
  let toastTimer = null;
  let currentSlide = 0;
  let sliderTimer = null;

  // Cached DOM references
  const $ = (selector) => document.querySelector(selector);
  const dom = {
    search: $("#q"),
    cats: $("#cats"),
    flavor: $("#fl"),
    occasion: $("#oc"),
    diet: $("#di"),
    maxPrice: $("#max"),
    grid: $("#grid"),
    cartLines: $("#lines"),
    checkoutForm: $("#checkout"),
    inquiryForm: $("#inq"),
    trackForm: $("#tf"),
    trackStatus: $("#status"),
    loginForm: $("#login"),
    profileSection: $("#me"),
    profileForm: $("#profile"),
    logoutBtn: $("#out"),
    orderHistory: $("#history"),
    productDialog: $("#pdp"),
    toast: $("#toast"),
    sliderTrack: $("#track6"),
    dotButtons: document.querySelectorAll("#dots button"),
    slides: document.querySelectorAll(".slide"),
    imgPopup: $("#img-popup"),
    imgPopupPhoto: $("#img-popup-photo"),
    imgPopupLabel: $("#img-popup-label"),
    homeSections: document.querySelectorAll(
      "header.hero, .slider, .feature, .cols, main section:not([id])"
    ),
  };

  // Helpers
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  }

  function renderFallbackArt(flavor) {
    const src = DEFAULT_ART[flavor] || DEFAULT_ART.Chocolate;
    return `<img src="${src}" alt="${escapeHtml(flavor || "Cake")} cake">`;
  }

  function renderProductPic(url, flavor) {
    const inner = url
      ? `<img loading="lazy" src="${escapeHtml(url)}" alt="">`
      : renderFallbackArt(flavor);
    return `<div class="pic">${inner}</div>`;
  }

  function buildOptions(values, placeholder = "") {
    const head = placeholder ? `<option value="">${escapeHtml(placeholder)}</option>` : "";
    return head + values.map((val) => `<option>${escapeHtml(val)}</option>`).join("");
  }

  function uniqueFieldValues(field) {
    return [...new Set(config.products.flatMap((product) => product[field]))];
  }

  function buildAuthJsonRequest(method, body) {
    return {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Token": localStorage.token || "",
      },
      body: body ? JSON.stringify(body) : undefined,
    };
  }

  async function apiRequest(url, options) {
    const response = await fetch(url, options);
    const data = await response.json();
    if (!response.ok) {
      const message =
        typeof data.detail === "string"
          ? data.detail
          : "Check the form details and try again.";
      throw new Error(message);
    }
    return data;
  }

  function showToast(title, message, isSuccess = true) {
    dom.toast.innerHTML = `
      <i>${isSuccess ? "✓" : "!"}</i>
      <div>
        <b>${escapeHtml(title)}</b>
        <p>${escapeHtml(message)}</p>
      </div>
      <button type="button" aria-label="Close">✕</button>
    `;
    dom.toast.className = isSuccess ? "show" : "show bad";
    dom.toast.querySelector("button").onclick = () => {
      dom.toast.className = "";
    };

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toast.className = "";
    }, TOAST_DURATION_MS);
  }

  // Menu & Product Modal
  function renderGrid() {
    const searchTerm = dom.search.value.toLowerCase();
    const filtered = config.products.filter((product) => {
      const minPrice = Math.min(...Object.values(product.prices));
      return (
        (!activeCategory || product.category === activeCategory) &&
        product.name.toLowerCase().includes(searchTerm) &&
        (!dom.flavor.value || product.flavor === dom.flavor.value) &&
        (!dom.occasion.value || product.occasion === dom.occasion.value) &&
        (!dom.diet.value || product.diet.includes(dom.diet.value)) &&
        (!dom.maxPrice.value || minPrice <= Number(dom.maxPrice.value))
      );
    });

    if (!filtered.length) {
      dom.grid.innerHTML = "<p>No cakes match. Try clearing a filter.</p>";
      return;
    }

    dom.grid.innerHTML = filtered
      .map((product) => {
        const minPrice = Math.min(...Object.values(product.prices));
        const actionBtn = product.in_stock
          ? `<button type="button" class="btn btn-k" data-product-id="${product.id}">Add to cart</button>`
          : `<button type="button" class="btn btn-k" disabled>Sold out</button>`;

        return `
          <article class="product-card">
            ${renderProductPic(product.image, product.flavor)}
            <h5>${escapeHtml(product.name)}</h5>
            <p>From ₹${minPrice}</p>
            ${actionBtn}
          </article>
        `;
      })
      .join("");
  }

  function openProductModal(productId) {
    const product = config.products.find((p) => p.id === productId);
    if (!product) return;

    const weightOptions = Object.entries(product.prices)
      .map(([weight, price]) => {
        const serves = SERVINGS_BY_WEIGHT[weight]
          ? `, serves ${SERVINGS_BY_WEIGHT[weight]}`
          : "";
        return `<option value="${escapeHtml(weight)}">${escapeHtml(weight)}, ₹${price}${serves}</option>`;
      })
      .join("");

    const dietOptions = product.diet
      .map((diet) => {
        const label = diet === "Egg" ? "🟤 Contains egg" : `🟢 ${escapeHtml(diet)}`;
        return `<option value="${escapeHtml(diet)}">${label}</option>`;
      })
      .join("");

    const addonCheckboxes = Object.entries(config.addons)
      .map(
        ([name, price]) =>
          `<label class="me-3"><input type="checkbox" name="addons" value="${escapeHtml(name)}"> ${escapeHtml(name)} +₹${price}</label>`
      )
      .join("");

    dom.productDialog.innerHTML = `
      <form method="dialog">
        <button class="btn-close float-end" aria-label="Close"></button>
      </form>
      <h3>${escapeHtml(product.name)}</h3>
      <div class="row">
        <div>${renderProductPic(product.image, product.flavor)}</div>
        ${product.slice_image ? `<div>${renderProductPic(product.slice_image, product.flavor)}</div>` : ""}
      </div>
      <form id="add">
        <select name="weight" class="form-select my-2">${weightOptions}</select>
        <select name="diet" class="form-select my-2">${dietOptions}</select>
        <input name="message" maxlength="30" class="form-control my-2" placeholder="Message on cake (30 characters)">
        ${addonCheckboxes}
        <p class="small">
          Allergens: ${escapeHtml(product.allergens)}<br>
          ${escapeHtml(product.storage)}
        </p>
        <button class="btn btn-k">Add to cart</button>
      </form>
    `;

    dom.productDialog.querySelector("#add").onsubmit = (event) => {
      event.preventDefault();
      const formData = new FormData(event.target);
      cart.push({
        product_id: productId,
        weight: formData.get("weight"),
        diet: formData.get("diet"),
        message: formData.get("message"),
        addons: formData.getAll("addons"),
        qty: 1,
      });
      saveAndRenderCart();
      dom.productDialog.close();
      location.hash = "cart";
      showToast("Added to cart", `${product.name} is in your cart.`);
    };

    dom.productDialog.showModal();
  }

  // Cart & Checkout
  function describeDeliveryFee(subtotal) {
    if (dom.checkoutForm.elements.method.value === "pickup") {
      return "";
    }
    if (subtotal >= 2000) {
      return ", free delivery";
    }
    const fee = config.pincodes[dom.checkoutForm.elements.pincode.value];
    return fee
      ? `, delivery ₹${fee}, total ₹${subtotal + fee}`
      : ", enter pincode for delivery fee";
  }

  function saveAndRenderCart() {
    localStorage.cart = JSON.stringify(cart);
    if (!config) return;

    let subtotal = 0;
    const rowsHtml = cart
      .map((item, index) => {
        const product = config.products.find((p) => p.id === item.product_id);
        const addonTotal = item.addons.reduce(
          (sum, name) => sum + (config.addons[name] || 0),
          0
        );
        const lineTotal = (product?.prices[item.weight] || 0) + addonTotal;
        subtotal += lineTotal;

        return `
          <div class="d-flex border-bottom">
            <span>${escapeHtml(product?.name || "Unavailable")}, ${escapeHtml(item.weight)}, ${escapeHtml(item.diet)}</span>
            <span>
              ₹${lineTotal}
              <button type="button" class="btn-link" data-remove-index="${index}">Remove</button>
            </span>
          </div>
        `;
      })
      .join("");

    const summaryHtml = cart.length
      ? `<b>Subtotal ₹${subtotal}${describeDeliveryFee(subtotal)}</b>`
      : "<p>Your cart is empty. Pick a cake from the menu.</p>";

    dom.cartLines.innerHTML = rowsHtml + summaryHtml;
  }

  // Account & Auth
  async function loadAccount() {
    dom.profileSection.hidden = true;
    dom.loginForm.hidden = Boolean(localStorage.token);
    if (!localStorage.token) return;

    try {
      const profile = await apiRequest("/api/me", buildAuthJsonRequest("GET"));
      dom.profileSection.hidden = false;

      for (const field of dom.profileForm.elements) {
        if (field.name) {
          field.value = profile[field.name] || "";
        }
      }

      for (const name of ["name", "phone", "address", "pincode"]) {
        if (!dom.checkoutForm.elements[name].value) {
          dom.checkoutForm.elements[name].value = profile[name] || "";
        }
      }

      dom.orderHistory.innerHTML =
        profile.orders
          .map(
            (order) =>
              `<p>Order #${order.id}, ${escapeHtml(order.date)}, ₹${order.total}: <b>${escapeHtml(order.status)}</b></p>`
          )
          .join("") || "<p>No orders yet.</p>";
    } catch {
      localStorage.removeItem("token");
      dom.loginForm.hidden = false;
    }
  }

  // Routing
  function updateRoute() {
    const hash = location.hash.slice(1);
    const activePage = PAGES.includes(hash) ? hash : "home";

    PAGES.forEach((pageId) => {
      document.getElementById(pageId).hidden = pageId !== activePage;
    });
    dom.homeSections.forEach((el) => {
      el.hidden = activePage !== "home";
    });

    if (activePage === "account") {
      loadAccount();
    }
    setTimeout(() => scrollTo(0, 0));
  }

  // Hero Slider
  function showSlide(index) {
    currentSlide = index % SLIDE_COUNT;
    dom.sliderTrack.style.transform = `translateX(-${currentSlide * 100}%)`;
    dom.dotButtons.forEach((btn, idx) => btn.classList.toggle("on", idx === currentSlide));
    dom.slides.forEach((slide, idx) => {
      slide.inert = idx !== currentSlide;
    });
  }

  function startSlider() {
    clearInterval(sliderTimer);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      sliderTimer = setInterval(() => showSlide(currentSlide + 1), SLIDE_INTERVAL_MS);
    }
  }

  // Event Wiring
  function bindEvents() {
    dom.grid.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-product-id]");
      if (btn) openProductModal(Number(btn.dataset.productId));
    });

    dom.cartLines.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-remove-index]");
      if (!btn) return;
      cart.splice(Number(btn.dataset.removeIndex), 1);
      saveAndRenderCart();
    });

    dom.cats.addEventListener("click", (event) => {
      if ("c" in event.target.dataset) {
        activeCategory = event.target.dataset.c;
        renderGrid();
      }
    });

    [dom.search, dom.flavor, dom.occasion, dom.diet, dom.maxPrice].forEach((input) => {
      input.addEventListener("input", renderGrid);
    });

    dom.search.addEventListener("input", () => {
      if (location.hash !== "#menu") {
        location.hash = "menu";
      }
    });

    dom.checkoutForm.elements.method.addEventListener("change", saveAndRenderCart);
    dom.checkoutForm.elements.pincode.addEventListener("input", saveAndRenderCart);

    dom.checkoutForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!cart.length) {
        showToast("Your cart is empty", "Add a cake first.", false);
        return;
      }

      const phone = dom.checkoutForm.elements.phone.value;
      const payload = {
        ...Object.fromEntries(new FormData(dom.checkoutForm)),
        items: cart,
      };

      try {
        const result = await apiRequest("/api/orders", buildAuthJsonRequest("POST", payload));
        cart = [];
        saveAndRenderCart();
        dom.trackForm.elements.id.value = result.id;
        dom.trackForm.elements.phone.value = phone;
        location.hash = "track";
        dom.trackForm.requestSubmit();
        showToast(
          "Order placed",
          `Order #${result.id} is saved. ₹${result.total} is due. We will contact you for payment.`
        );
      } catch (err) {
        showToast("Please check", err.message, false);
      }
    });

    dom.inquiryForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        const result = await apiRequest("/api/inquiries", {
          method: "POST",
          body: new FormData(dom.inquiryForm),
        });
        showToast("Request sent", result.message);
        dom.inquiryForm.reset();
      } catch (err) {
        showToast("Please check", err.message, false);
      }
    });

    dom.loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const mode = event.submitter.value;
      const credentials = Object.fromEntries(new FormData(dom.loginForm));

      try {
        const result = await apiRequest(
          `/api/auth/${mode}`,
          buildAuthJsonRequest("POST", credentials)
        );
        localStorage.token = result.token;
        dom.loginForm.reset();
        loadAccount();
      } catch (err) {
        showToast("Please check", err.message, false);
      }
    });

    dom.profileForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = Object.fromEntries(new FormData(dom.profileForm));

      try {
        await apiRequest("/api/me", buildAuthJsonRequest("PUT", data));
        showToast("Profile saved", "Your details are up to date.");
      } catch (err) {
        showToast("Please check", err.message, false);
      }
    });

    dom.logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("token");
      dom.profileForm.reset();
      dom.checkoutForm.reset();
      loadAccount();
    });

    dom.trackForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const query = new URLSearchParams({
        id: dom.trackForm.elements.id.value,
        phone: dom.trackForm.elements.phone.value.replace(/\D/g, "").slice(-10),
      });

      try {
        const order = await apiRequest(`/api/track?${query}`);
        const steps = [
          "Pending payment",
          "Confirmed",
          "Baking",
          ...(order.method === "delivery" ? ["Out for Delivery"] : []),
          "Delivered",
        ];
        const currentStep = steps.indexOf(order.status);
        const timeline =
          currentStep < 0
            ? ""
            : `<ol>${steps
                .map(
                  (label, idx) =>
                    `<li style="opacity:${idx > currentStep ? 0.35 : 1}">${label}${idx <= currentStep ? " ✓" : ""}</li>`
                )
                .join("")}</ol>`;

        dom.trackStatus.innerHTML = `
          <h3>Order #${order.id}: ${escapeHtml(order.status)}</h3>
          <p>${escapeHtml(order.date)}, ${escapeHtml(order.slot)}, ₹${order.total}</p>
          ${timeline}
        `;
      } catch (err) {
        dom.trackStatus.textContent = err.message;
      }
    });

    document.querySelectorAll("[data-go]").forEach((button) => {
      button.addEventListener("click", () => {
        activeCategory = button.dataset.go;
        if (button.textContent.trim() === "Custom") {
          location.hash = "custom";
          return;
        }
        if (config) renderGrid();
        location.hash = "menu";
      });
    });

    dom.dotButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        showSlide(idx);
        startSlider();
      });
    });

    addEventListener("hashchange", updateRoute);
  }

  // Smooth Hover Image Popup for Category Columns (.cols)
  function initCategoryImagePopup() {
    if (!dom.imgPopup || !dom.imgPopupPhoto || !dom.imgPopupLabel) return;

    const nav = document.querySelector("nav");
    const hidePopup = () => {
      dom.imgPopup.classList.remove("is-open", "is-gliding");
      dom.imgPopup.setAttribute("aria-hidden", "true");
    };

    const showPopupFor = (button) => {
      const img = button.querySelector("img");
      if (!img) return;

      const labelText =
        button.dataset.go ||
        (button.querySelector("span")?.textContent.trim() === "Custom"
          ? "Custom Cakes"
          : button.textContent.trim());

      dom.imgPopupPhoto.src = img.currentSrc || img.src;
      dom.imgPopupPhoto.alt = img.alt || labelText;
      dom.imgPopupLabel.textContent = labelText;

      const rect = button.getBoundingClientRect();
      const popupW = Math.min(320, window.innerWidth * 0.82);
      const popupH = popupW * 0.75 + 62;
      const halfW = popupW / 2;
      const halfH = popupH / 2;
      const margin = 16;
      const navBottom = nav ? nav.getBoundingClientRect().bottom : 0;

      const rawX = rect.left + rect.width / 2;
      const rawY = rect.top + rect.height / 2;
      const clampedX = Math.min(Math.max(rawX, halfW + margin), window.innerWidth - halfW - margin);
      const clampedY = Math.min(
        Math.max(rawY, navBottom + halfH + margin),
        window.innerHeight - halfH - margin
      );

      const wasOpen = dom.imgPopup.classList.contains("is-open");
      dom.imgPopup.classList.toggle("is-gliding", wasOpen);
      dom.imgPopup.style.left = `${clampedX.toFixed(1)}px`;
      dom.imgPopup.style.top = `${clampedY.toFixed(1)}px`;
      if (!wasOpen) {
        // Force a frame before adding .is-open so the pop-in animates from the button position
        void dom.imgPopup.offsetWidth;
      }
      dom.imgPopup.classList.add("is-open");
      dom.imgPopup.setAttribute("aria-hidden", "false");
    };

    document.querySelectorAll(".cols button").forEach((button) => {
      button.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        showPopupFor(button);
      });
      button.addEventListener("pointerleave", hidePopup);
      button.addEventListener("focus", () => showPopupFor(button));
      button.addEventListener("blur", hidePopup);
    });

    addEventListener("scroll", hidePopup, { passive: true });
    addEventListener("hashchange", hidePopup);
    addEventListener("resize", hidePopup);
  }

  // Initialization
  async function init() {
    document.querySelectorAll("[data-art]").forEach((el) => {
      el.outerHTML = renderFallbackArt(el.dataset.art);
    });

    bindEvents();
    initCategoryImagePopup();
    updateRoute();
    showSlide(0);
    startSlider();

    config = await apiRequest("/api/config");
    dom.flavor.innerHTML = buildOptions(uniqueFieldValues("flavor"), "All flavours");
    dom.occasion.innerHTML = buildOptions(uniqueFieldValues("occasion"), "All occasions");
    dom.diet.innerHTML = buildOptions(uniqueFieldValues("diet"), "Any diet");
    dom.checkoutForm.elements.slot.innerHTML = buildOptions(config.slots);
    dom.cats.innerHTML = ["", ...uniqueFieldValues("category")]
      .map(
        (category) =>
          `<button type="button" class="btn" data-c="${escapeHtml(category)}">${escapeHtml(category || "All")}</button>`
      )
      .join("");

    renderGrid();
    saveAndRenderCart();
  }

  init();
})();
