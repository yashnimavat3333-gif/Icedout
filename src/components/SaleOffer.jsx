import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { SALE_ENDS_AT, SALE_GIFT_NAME, saleIsLive } from "../../api/_lib/promoGift.js";

export const SALE_BRACELET_SRC = "/sale-clover-bracelet.png";

const QUIET = /^\/(admin|login|signup|profile|add-|edit|all-posts|recover|restore|order\/)/;

function splitRemaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

function pad(value) {
  return String(value).padStart(2, "0");
}

export function useSaleClock() {
  const [now, setNow] = useState(() => Date.now());
  const live = saleIsLive(now);

  useEffect(() => {
    if (!live) return undefined;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  return { live, ms: Math.max(0, Date.parse(SALE_ENDS_AT) - now) };
}

export function SaleCountdown({ ms, dark = true }) {
  const time = splitRemaining(ms);
  const units = [
    ["Days", time.days],
    ["Hrs", time.hours],
    ["Min", time.minutes],
    ["Sec", time.seconds],
  ];

  return (
    <div
      className="flex gap-1"
      role="timer"
      aria-label={`${time.days} days, ${time.hours} hours, ${time.minutes} minutes, ${time.seconds} seconds left in the bracelet sale`}
    >
      {units.map(([label, value]) => (
        <span
          key={label}
          className={`min-w-[2.4rem] px-1 py-1 text-center ${dark ? "bg-[#1a0709] text-white" : "bg-white text-[#3a0d12]"}`}
        >
          <span className="block text-sm font-semibold leading-none tabular-nums">{pad(value)}</span>
          <span className={`mt-1 block text-[8px] uppercase tracking-[0.14em] ${dark ? "text-[#e8d7a8]" : "text-[#8d6b32]"}`}>
            {label}
          </span>
        </span>
      ))}
    </div>
  );
}

function BraceletPhoto({ className = "h-14 w-14" }) {
  return (
    <img
      src={SALE_BRACELET_SRC}
      alt="Gold clover bracelets in black, red, pink, green, and white"
      className={`object-cover ${className}`}
      width="640"
      height="960"
    />
  );
}

export function SaleOfferBar() {
  const { pathname } = useLocation();
  const { live, ms } = useSaleClock();
  if (!live || QUIET.test(pathname)) return null;

  return (
    <div className="border-b border-[#e8d7a8]/30 bg-[#3a0d12] text-[#f6ead0]">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2 sm:px-5">
        <BraceletPhoto className="h-12 w-12 shrink-0" />
        <Link to="/shop" className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#e8d7a8]">48-hour Christmas sale</p>
          <p className="text-sm leading-tight text-white">Buy any 2, bracelet included</p>
        </Link>
        <SaleCountdown ms={ms} />
        <Link
          to="/shop"
          className="hidden shrink-0 bg-[#f6ead0] px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-[#3a0d12] sm:inline-flex"
        >
          Shop
        </Link>
      </div>
    </div>
  );
}

export function SaleFeature() {
  const { live, ms } = useSaleClock();
  if (!live) return null;

  return (
    <section className="bg-[#3a0d12] text-[#f6ead0]" aria-labelledby="sale-bracelet-heading">
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-5 py-10 sm:px-8 md:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-[#e8d7a8]">Ends when the clock does</p>
          <h2
            id="sale-bracelet-heading"
            className="mt-3 text-3xl leading-tight text-white sm:text-5xl"
            style={{ fontFamily: 'Palatino, "Palatino Linotype", Georgia, serif' }}
          >
            Add any 2 pieces. The bracelet comes too.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#f3e6d4] sm:text-base">
            For the next 48 hours, any 2 pieces include one Surprise Van Cleef clover bracelet. The colour is the surprise. It is added when the second piece is in the order, and it is not added to the price. The earrings still come with the first piece.
          </p>
          <div className="mt-5">
            <SaleCountdown ms={ms} />
          </div>
          <Link
            to="/shop"
            className="mt-6 inline-flex min-h-12 items-center bg-[#f6ead0] px-6 text-sm font-medium text-[#3a0d12]"
          >
            Shop before it ends
          </Link>
        </div>
        <BraceletPhoto className="h-72 w-full sm:h-96" />
      </div>
    </section>
  );
}

export function SaleGiftNote() {
  const { live, ms } = useSaleClock();
  if (!live) return null;

  return (
    <div className="flex gap-3 border border-[#e8d7a8]/50 bg-[#3a0d12] p-3 text-white">
      <BraceletPhoto className="h-16 w-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#e8d7a8]">Buy any 2 pieces</p>
        <p className="mt-1 text-sm leading-relaxed text-[#f6ead0]">
          Add any 2 pieces and the {SALE_GIFT_NAME} is added to the order. We choose the colour. It is not added to the price.
        </p>
        <div className="mt-2">
          <SaleCountdown ms={ms} />
        </div>
      </div>
    </div>
  );
}

export function BraceletCartOffer({ pieceCount = 0 }) {
  const { live, ms } = useSaleClock();
  if (!live || pieceCount < 1) return null;

  if (pieceCount >= 2) {
    return (
      <div className="mt-4 flex items-center gap-4 border border-[#e8d7a8]/50 bg-[#3a0d12] p-4 text-white">
        <BraceletPhoto className="h-16 w-16 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.18em] text-[#e8d7a8]">{SALE_GIFT_NAME}</p>
          <p className="mt-1 text-sm">Added with these 2 pieces.</p>
          <p className="text-xs text-[#f3e6d4]">We choose the colour. Quantity and price cannot be changed.</p>
        </div>
        <p className="text-sm font-medium">$0.00</p>
      </div>
    );
  }

  return (
    <div className="mt-4 flex gap-3 border border-[#e8d7a8]/50 bg-[#3a0d12] p-3 text-white">
      <BraceletPhoto className="h-16 w-16 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-[0.18em] text-[#e8d7a8]">One more piece</p>
        <p className="mt-1 text-sm leading-relaxed text-[#f6ead0]">
          Add 1 more piece and the {SALE_GIFT_NAME} is added to this order.
        </p>
        <div className="mt-2">
          <SaleCountdown ms={ms} />
        </div>
      </div>
    </div>
  );
}
