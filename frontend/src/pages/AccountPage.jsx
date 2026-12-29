import { useCallback, useEffect, useState } from "react";
import { apiRequest, authJsonOptions } from "../lib/api";

const fieldClass =
  "w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]";

export default function AccountPage({ onNotify, onProfileLoaded }) {
  const [token, setToken] = useState(localStorage.token || "");
  const [profile, setProfile] = useState({ name: "", phone: "", address: "", pincode: "" });
  const [orders, setOrders] = useState([]);
  const [authMode, setAuthMode] = useState("login");
  const [credentials, setCredentials] = useState({ email: "", password: "" });

  const loadAccount = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      try {
        const data = await apiRequest("/api/me", authJsonOptions("GET", undefined, activeToken));
        const profileData = {
          name: data.name || "",
          phone: data.phone || "",
          address: data.address || "",
          pincode: data.pincode || "",
        };
        setProfile(profileData);
        setOrders(data.orders || []);
        onProfileLoaded(profileData);
      } catch {
        localStorage.removeItem("token");
        setToken("");
      }
    },
    [onProfileLoaded]
  );

  useEffect(() => {
    loadAccount(token);
  }, [token, loadAccount]);

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    try {
      const result = await apiRequest(
        `/api/auth/${authMode}`,
        authJsonOptions("POST", credentials, token)
      );
      localStorage.token = result.token;
      setToken(result.token);
      setCredentials({ email: "", password: "" });
    } catch (error) {
      onNotify("Please check", error.message, false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    try {
      await apiRequest("/api/me", authJsonOptions("PUT", profile, token));
      onProfileLoaded(profile);
      onNotify("Profile saved", "Your details are up to date.");
    } catch (error) {
      onNotify("Please check", error.message, false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken("");
    setProfile({ name: "", phone: "", address: "", pincode: "" });
    setOrders([]);
    onProfileLoaded({ name: "", phone: "", address: "", pincode: "" });
  };

  return (
    <section className="px-[5vw] py-14">
      <h2 className="mt-0 mb-6">Your account</h2>

      {!token ? (
        <form
          onSubmit={handleAuthSubmit}
          className="grid max-w-[520px] grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4"
        >
          <input
            type="email"
            value={credentials.email}
            onChange={(e) => setCredentials((p) => ({ ...p, email: e.target.value }))}
            placeholder="Email"
            required
            className={fieldClass}
          />
          <input
            type="password"
            minLength={8}
            value={credentials.password}
            onChange={(e) => setCredentials((p) => ({ ...p, password: e.target.value }))}
            placeholder="Password (8 or more characters)"
            required
            className={fieldClass}
          />
          <button
            type="submit"
            onClick={() => setAuthMode("login")}
            className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
          >
            Log in
          </button>
          <button
            type="submit"
            onClick={() => setAuthMode("register")}
            className="cursor-pointer rounded-full border-2 border-cocoa bg-transparent px-6 py-2.5 font-bold text-cocoa transition-colors hover:bg-cream"
          >
            Create account
          </button>
        </form>
      ) : (
        <div>
          <form
            onSubmit={handleProfileSave}
            className="grid max-w-[520px] grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4"
          >
            <input
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
              placeholder="Name"
              className={fieldClass}
            />
            <input
              value={profile.phone}
              onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
              placeholder="Mobile"
              className={fieldClass}
            />
            <input
              value={profile.address}
              onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
              placeholder="Address"
              className={fieldClass}
            />
            <input
              value={profile.pincode}
              onChange={(e) => setProfile((p) => ({ ...p, pincode: e.target.value }))}
              placeholder="Pincode (400050, 400052, 400053)"
              className={fieldClass}
            />
            <button
              type="submit"
              className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
            >
              Save profile
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="cursor-pointer rounded-full border-2 border-cocoa bg-transparent px-6 py-2.5 font-bold text-cocoa transition-colors hover:bg-cream"
            >
              Log out
            </button>
          </form>

          <h3 className="mt-8 mb-3 text-4xl">Your orders</h3>
          {orders.length ? (
            <div className="space-y-2">
              {orders.map((order) => (
                <p key={order.id} className="m-0">
                  Order #{order.id}, {order.date}, ₹{order.total}: <b>{order.status}</b>
                </p>
              ))}
            </div>
          ) : (
            <p>No orders yet.</p>
          )}
        </div>
      )}
    </section>
  );
}
