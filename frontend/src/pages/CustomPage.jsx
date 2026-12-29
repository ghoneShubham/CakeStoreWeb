import { CUSTOM_GALLERY } from "../constants";
import { apiRequest } from "../lib/api";

const fieldClass =
  "w-full rounded-full border-2 border-cocoa bg-input-bg p-3 text-[#222]";

export default function CustomPage({ onNotify }) {
  const handleSubmit = async (event) => {
    event.preventDefault();
    const formEl = event.currentTarget;
    try {
      const result = await apiRequest("/api/inquiries", {
        method: "POST",
        body: new FormData(formEl),
      });
      onNotify("Request sent", result.message);
      formEl.reset();
    } catch (error) {
      onNotify("Please check", error.message, false);
    }
  };

  return (
    <section className="bg-cream px-[5vw] py-14 text-cocoa">
      <h2 className="mt-0 mb-3">Design a custom cake</h2>
      <p className="mb-6">
        For birthdays, weddings, anniversaries and baby showers. Allow at least 72 hours.
      </p>

      <div className="my-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
        {CUSTOM_GALLERY.map((item) => (
          <figure
            key={item.title}
            className="group relative z-0 m-0 cursor-pointer rounded-[18px] bg-transparent p-1.5 transition-[transform,background-color,box-shadow] duration-[420ms] ease-[cubic-bezier(0.34,1.4,0.64,1)] will-change-transform hover:z-[5] hover:-translate-y-1 hover:scale-[1.16] hover:bg-input-bg hover:shadow-[0_22px_44px_#3b231444]"
          >
            <img
              loading="lazy"
              src={item.image}
              alt={item.title}
              className="block aspect-square w-full rounded-[14px] object-cover"
            />
            <figcaption className="mt-2 text-center transition-all group-hover:font-bold">
              {item.title}
            </figcaption>
          </figure>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-4">
        <input name="name" placeholder="Name" required className={fieldClass} />
        <input name="phone" placeholder="WhatsApp number" required className={fieldClass} />
        <input name="event_date" type="date" required className={fieldClass} />
        <input name="guests" placeholder="Guests or weight" required className={fieldClass} />
        <input name="flavor" placeholder="Flavour" required className={fieldClass} />
        <select name="method" className={fieldClass}>
          <option>Delivery</option>
          <option>Pickup</option>
        </select>
        <input
          name="image"
          type="file"
          accept="image/png,image/jpeg"
          className={`${fieldClass} col-span-full`}
        />
        <textarea
          name="theme"
          placeholder="Describe your theme"
          required
          rows={3}
          className="col-span-full w-full rounded-[20px] border-2 border-cocoa bg-input-bg p-3 text-[#222]"
        />
        <div>
          <button
            type="submit"
            className="cursor-pointer rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink transition-colors hover:border-cocoa hover:bg-cocoa"
          >
            Request a quote
          </button>
        </div>
      </form>
    </section>
  );
}
