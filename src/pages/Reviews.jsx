import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import SEO from "../components/SEO";
import { whatsAppHref } from "../components/WhatsAppFloatingButton";
import { FestiveMark } from "../components/ChristmasGraphics";

const reviews = [
  {
    src: "/customer-trust/customer-cartier.webp?v=2",
    width: 473,
    height: 1024,
    alt: "Customer conversation with a red-dial watch in its box, saying it just arrived, the quality is great, and they will be doing business again.",
    kicker: "Just arrived",
    title: "Quality that speaks for itself",
    lines: [
      "Just received it thank you so much",
      "Quality is great",
      "Will definitely be doing business soon",
    ],
  },
  {
    src: "/customer-trust/customer-rose-gold.webp?v=2",
    width: 560,
    height: 1024,
    alt: "Customer conversation with a FedEx note and a photo of a rose gold watch opened in its box.",
    kicker: "Unboxed",
    title: "Rose gold, opened on arrival",
    lines: ["The watch, the box, and the FedEx note from the same chat."],
  },
  {
    src: "/customer-trust/customer-pink-dial.webp?v=2",
    width: 562,
    height: 1024,
    alt: "Customer conversation with a pink-dial watch, thanks for the box and papers, and a note that it is accurate.",
    kicker: "Box and papers",
    title: "A gift they were glad to open",
    lines: [
      "Thank you for the box and papers. This will be a special gift",
      "Yes accurate!! Thank you",
    ],
  },
  {
    src: "/customer-trust/customer-quality.webp?v=2",
    width: 498,
    height: 1024,
    alt: "Customer conversation with a FedEx shipment screen and a message that the watch arrived and the quality is good.",
    kicker: "In hand",
    title: "The watch got there",
    lines: ["I did get the watch and quality is good"],
  },
  {
    src: "/customer-trust/customer-crown.webp?v=2",
    width: 473,
    height: 1024,
    alt: "Customer conversation with a watch photo and messages saying perfect and you have my business for life.",
    kicker: "Still with us",
    title: "Business for life",
    lines: ["Perfect", "You have my business for life"],
  },
  {
    src: "/customer-trust/customer-delivered.webp?v=2",
    width: 712,
    height: 1024,
    alt: "FedEx delivery screen marked delivered, with the delivery photo.",
    kicker: "FedEx",
    title: "Delivered",
    lines: ["Marked delivered, with the photo from the doorstep."],
  },
];

export default function Reviews() {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (open == null) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  const active = open == null ? null : reviews[open];

  return (
    <div className="bg-[#f6f3ec] text-[#1a1206]">
      <SEO
        title="Customer Reviews | ICEYOUT"
        description="Real ICEYOUT customer messages, unboxing photos, and a FedEx delivery record. See what buyers sent after their watches arrived."
        canonical="https://www.iceyout.com/reviews"
        image="https://www.iceyout.com/customer-trust/customer-cartier.webp"
      />

      <section className="border-b border-[#c6a15b]/40">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
          <FestiveMark />
          <p className="mt-3 text-[11px] uppercase tracking-[0.32em] text-[#8d6b32]">Reviews</p>
          <h1
            className="mt-3 max-w-3xl text-4xl uppercase leading-[0.95] tracking-[0.04em] text-gray-950 sm:text-6xl"
            style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
          >
            Real customers. Real deliveries.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-700 sm:text-lg">
            These are WhatsApp conversations and a delivery record from people who already received their ICEYOUT order. The words below are theirs. Tap any photo to read it full size.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 sm:px-8" aria-label="Customer photos and messages">
        <ul className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review, index) => (
            <li key={review.src} className="border border-[#c6a15b]/45 bg-white">
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => setOpen(index)}
                aria-label={`Open photo: ${review.title}`}
              >
                <img
                  src={review.src}
                  alt={review.alt}
                  width={review.width}
                  height={review.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
              </button>
              <div className="border-t border-[#c6a15b]/30 px-4 py-4">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#8d6b32]">{review.kicker}</p>
                <h2
                  className="mt-2 text-xl leading-tight text-gray-950"
                  style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
                >
                  {review.title}
                </h2>
                <ul className="mt-3 space-y-2">
                  {review.lines.map((line) => (
                    <li key={line} className="text-sm leading-relaxed text-gray-700">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-[#c6a15b]/40">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-14 sm:px-8 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <p className="text-[11px] uppercase tracking-[0.32em] text-[#8d6b32]">Your turn</p>
            <h2
              className="mt-3 text-3xl uppercase leading-tight text-gray-950 sm:text-4xl"
              style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
            >
              Choose the piece. We ship it.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-700 sm:text-base">
              Free worldwide shipping, PayPal checkout, and 7-day returns. If you want to see more customer photos before you order, message us on WhatsApp.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/shop"
              className="inline-flex min-h-12 items-center justify-center bg-[linear-gradient(180deg,#f6ead0_0%,#c6a15b_48%,#8d6b32_100%)] px-6 text-sm font-medium uppercase tracking-[0.16em] text-[#1a1206]"
            >
              Shop the collection
            </Link>
            <a
              href={whatsAppHref("Hi Iceyout, I was looking at your customer reviews and want to see more before I order.")}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center border border-[#1a1206] px-6 text-sm font-medium uppercase tracking-[0.16em] text-[#1a1206]"
            >
              Message us
            </a>
          </div>
        </div>
      </section>

      {active && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setOpen(null)}
        >
          <button
            type="button"
            className="absolute right-4 top-4 min-h-11 min-w-11 bg-white px-3 text-sm uppercase tracking-[0.14em] text-[#1a1206]"
            onClick={() => setOpen(null)}
          >
            Close
          </button>
          <img
            src={active.src}
            alt={active.alt}
            className="max-h-[90vh] w-auto max-w-full"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
