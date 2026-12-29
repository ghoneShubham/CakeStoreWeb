import { TESTIMONIALS } from "../constants";

export default function Testimonials() {
  return (
    <section className="px-[5vw] py-14">
      <h2 className="mt-0 mb-8">Kind words</h2>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-6">
        {TESTIMONIALS.map((item) => (
          <article
            key={item.name}
            className="flex flex-col gap-4 rounded-[20px] border-2 border-cream bg-input-bg p-6 shadow-[0_10px_26px_#3b231412] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_#3b23141f]"
          >
            <div className="text-lg tracking-[0.14em] text-[#c27d21]" aria-label="5 out of 5 stars">
              ★★★★★
            </div>

            <blockquote className="m-0 flex-1 text-[1.08rem] leading-relaxed text-cocoa">
              “{item.quote}”
            </blockquote>

            <div className="mt-auto flex items-center gap-3.5 border-t border-cream pt-3.5">
              <span
                aria-hidden="true"
                className="grid h-[42px] w-[42px] flex-none place-items-center rounded-full bg-brand text-sm font-bold text-ink-light"
              >
                {item.initials}
              </span>
              <div>
                <strong className="block text-base leading-tight text-cocoa">{item.name}</strong>
                <time dateTime={item.isoDate} className="mt-0.5 block text-sm text-[#7b5842]">
                  {item.date}
                </time>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="mt-7">
        <a
          href="https://instagram.com/"
          className="inline-block rounded-full border-2 border-brand bg-brand px-6 py-2.5 font-bold text-btn-ink no-underline transition-colors hover:border-cocoa hover:bg-cocoa"
        >
          See us on Instagram
        </a>
      </p>
    </section>
  );
}
