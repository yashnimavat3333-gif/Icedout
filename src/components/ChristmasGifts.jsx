import { Link } from "react-router-dom";
import { Bauble, GiftBox, Holly, Star } from "./ChristmasGraphics";

const gifts = [
  {
    to: "/category/luxury%20watch",
    kicker: "The main gift",
    title: "A watch",
    detail: "The piece they put on Christmas morning and keep wearing.",
  },
  {
    to: "/category/chains",
    kicker: "Close to the collar",
    title: "A chain",
    detail: "Weight, shine, and a look that works with anything they already own.",
  },
  {
    to: "/category/bracelet",
    kicker: "Easy to give",
    title: "A bracelet",
    detail: "A smaller gift with the same iced-out finish.",
  },
];

export default function ChristmasGifts() {
  return (
    <section className="relative overflow-hidden bg-[#0c2418] text-[#f6ead0]" aria-labelledby="christmas-gifts-heading">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Star className="xmas-twinkle absolute left-6 top-8 h-4 w-4" color="#f6ead0" />
        <Holly className="absolute right-4 top-6 h-12 w-12 opacity-90" />
        <Bauble className="absolute bottom-6 left-4 hidden h-14 w-10 sm:block" color="#b4232a" />
        <Bauble className="absolute bottom-10 right-8 hidden h-14 w-10 md:block" color="#c6a15b" />
      </div>
      <div className="relative mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <p className="text-[11px] uppercase tracking-[0.32em] text-[#c6a15b]">For someone else</p>
        <h2
          id="christmas-gifts-heading"
          className="mt-3 max-w-2xl text-3xl uppercase leading-tight tracking-[0.04em] text-white sm:text-5xl"
          style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
        >
          Give a piece. The earrings come too.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#d9d0c3] sm:text-base">
          Pick the gift they will see first. Every order also includes a free pair of VVS moissanite earrings, so one purchase opens as two.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-3">
          {gifts.map((gift) => (
            <li key={gift.to}>
              <Link
                to={gift.to}
                className="flex h-full flex-col border border-[#c6a15b]/45 bg-[#07160f] p-5 transition-colors hover:border-[#f6ead0]"
              >
                <GiftBox className="h-11 w-11" />
                <p className="mt-4 text-[11px] uppercase tracking-[0.2em] text-[#c6a15b]">{gift.kicker}</p>
                <p
                  className="mt-3 text-2xl text-white"
                  style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
                >
                  {gift.title}
                </p>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-[#d9d0c3]">{gift.detail}</p>
                <p className="mt-5 text-[11px] uppercase tracking-[0.16em] text-[#f6ead0]">Shop this gift</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
