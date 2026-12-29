import { useCallback, useEffect, useRef, useState } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProductModal from "./components/ProductModal";
import Toast from "./components/Toast";
import { apiRequest } from "./lib/api";
import AboutPage from "./pages/AboutPage";
import AccountPage from "./pages/AccountPage";
import AdminPage from "./pages/AdminPage";
import CartPage from "./pages/CartPage";
import ContactPage from "./pages/ContactPage";
import CustomPage from "./pages/CustomPage";
import HomePage from "./pages/HomePage";
import MenuPage from "./pages/MenuPage";
import TrackPage from "./pages/TrackPage";

const EMPTY_CONFIG = { products: [], addons: {}, slots: [], pincodes: {} };

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const [config, setConfig] = useState(EMPTY_CONFIG);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [cart, setCart] = useState(() => JSON.parse(localStorage.cart || "[]"));
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [checkoutDefaults, setCheckoutDefaults] = useState({
    name: "",
    phone: "",
    address: "",
    pincode: "",
  });
  const [lastOrder, setLastOrder] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const notify = useCallback((title, message, ok = true) => {
    setToast({ title, message, ok });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 6000);
  }, []);

  useEffect(() => {
    apiRequest("/api/config")
      .then(setConfig)
      .catch(() => notify("Load failed", "Could not fetch shop menu.", false));
  }, [notify]);

  useEffect(() => {
    localStorage.cart = JSON.stringify(cart);
  }, [cart]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const handleAddToCart = (item) => {
    const product = config.products.find((p) => p.id === item.product_id);
    setCart((prev) => [...prev, item]);
    setSelectedProduct(null);
    navigate("/cart");
    notify("Added to cart", `${product?.name || "Item"} is in your cart.`);
  };

  const handleRemoveCartItem = (index) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const isAdminRoute = location.pathname === "/admin";

  return (
    <div className="min-h-screen">
      {!isAdminRoute && (
        <Navbar search={search} onSearchChange={setSearch} cartCount={cart.length} />
      )}

      <main>
        <Routes>
          <Route path="/" element={<HomePage onSelectCategory={setCategory} />} />
          <Route
            path="/menu"
            element={
              <MenuPage
                config={config}
                search={search}
                category={category}
                onCategoryChange={setCategory}
                onViewProduct={setSelectedProduct}
              />
            }
          />
          <Route
            path="/cart"
            element={
              <CartPage
                config={config}
                cart={cart}
                checkoutDefaults={checkoutDefaults}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={() => setCart([])}
                onNotify={notify}
                onOrderPlaced={setLastOrder}
              />
            }
          />
          <Route path="/custom" element={<CustomPage onNotify={notify} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/track" element={<TrackPage lastOrder={lastOrder} />} />
          <Route
            path="/account"
            element={<AccountPage onNotify={notify} onProfileLoaded={setCheckoutDefaults} />}
          />
          <Route path="/admin" element={<AdminPage onNotify={notify} />} />
          <Route path="*" element={<HomePage onSelectCategory={setCategory} />} />
        </Routes>
      </main>

      {!isAdminRoute && <Footer onNotify={notify} />}

      <ProductModal
        product={selectedProduct}
        addons={config.addons}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
