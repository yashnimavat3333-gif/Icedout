import { useLocation } from "react-router-dom";

const CSS = `
@keyframes xmas-fall {
  0% { transform: translate3d(0, -12vh, 0); opacity: 0; }
  12% { opacity: 0.9; }
  100% { transform: translate3d(var(--drift), 108vh, 0); opacity: 0.35; }
}
@keyframes xmas-sway {
  0%, 100% { transform: rotate(-7deg); }
  50% { transform: rotate(7deg); }
}
@keyframes xmas-twinkle {
  0%, 100% { opacity: 0.45; }
  50% { opacity: 1; }
}
.xmas-flake { animation: xmas-fall var(--dur) linear infinite; animation-delay: var(--delay); }
.xmas-sway { animation: xmas-sway 3.6s ease-in-out infinite; transform-origin: top center; }
.xmas-twinkle { animation: xmas-twinkle 2.6s ease-in-out infinite; }
@media (prefers-reduced-motion: reduce) {
  .xmas-flake, .xmas-sway, .xmas-twinkle { animation: none !important; }
  .xmas-snow { display: none; }
}
`;

const QUIET = /^\/(admin|login|signup|profile|add-|edit|all-posts|recover|restore|order\/)/;

const FLAKES = [
  { left: "6%", delay: "0s", dur: "18s", size: 16, drift: "24px", gold: true },
  { left: "14%", delay: "3s", dur: "22s", size: 10, drift: "-16px", gold: false },
  { left: "24%", delay: "7s", dur: "16s", size: 14, drift: "20px", gold: true },
  { left: "33%", delay: "1.5s", dur: "20s", size: 12, drift: "-22px", gold: false },
  { left: "44%", delay: "5s", dur: "19s", size: 18, drift: "14px", gold: true },
  { left: "53%", delay: "9s", dur: "17s", size: 11, drift: "-12px", gold: false },
  { left: "62%", delay: "2s", dur: "21s", size: 15, drift: "26px", gold: true },
  { left: "71%", delay: "6s", dur: "15s", size: 10, drift: "-18px", gold: false },
  { left: "80%", delay: "4s", dur: "23s", size: 16, drift: "12px", gold: true },
  { left: "88%", delay: "8s", dur: "18s", size: 12, drift: "-20px", gold: false },
  { left: "95%", delay: "11s", dur: "20s", size: 14, drift: "10px", gold: true },
  { left: "3%", delay: "12s", dur: "24s", size: 11, drift: "18px", gold: false },
];

const BAUBLES = ["#b4232a", "#c6a15b", "#1f6b45", "#f4efe4", "#8d1e28", "#e8d7a8", "#0e3d28", "#d4bc86"];

export function ChristmasStyles() {
  return <style>{CSS}</style>;
}

export function Snowflake({ className = "h-5 w-5", color = "#f6ead0" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round">
        <path d="M12 2v20M3.8 6.8l16.4 10.4M20.2 6.8L3.8 17.2" />
        <path d="M12 6.2 10 4M12 6.2 14 4M12 17.8 10 20M12 17.8 14 20M6.6 9.2 4.4 8.2M17.4 14.8 19.6 15.8M6.6 14.8 4.4 15.8M17.4 9.2 19.6 8.2" />
      </g>
    </svg>
  );
}

export function Star({ className = "h-4 w-4", color = "#c6a15b" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill={color} d="M12 1.2 13.7 8.4 21 10l-7.3 1.6L12 18.8 10.3 11.6 3 10l7.3-1.6L12 1.2z" />
    </svg>
  );
}

export function Holly({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M32 36C22 20 8 22 8 32c8 2 16 6 24 4z" fill="#1f6b45" />
      <path d="M32 36c10-16 24-14 24-4-8 2-16 6-24 4z" fill="#0c2418" />
      <path d="M32 38c-2 10-14 16-16 8 8-2 14-6 16-8z" fill="#145c38" />
      <circle cx="27" cy="42" r="4.2" fill="#b4232a" />
      <circle cx="36" cy="44" r="4.2" fill="#8d1e28" />
      <circle cx="31.5" cy="40.5" r="1.1" fill="#f6ead0" opacity="0.7" />
    </svg>
  );
}

export function GiftBox({ className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="26" width="48" height="30" rx="2" fill="#0c2418" stroke="#c6a15b" strokeWidth="1.5" />
      <rect x="6" y="18" width="52" height="12" rx="2" fill="#145c38" stroke="#c6a15b" strokeWidth="1.5" />
      <rect x="29" y="18" width="6" height="38" fill="#c6a15b" />
      <path d="M32 18C26 8 16 10 16 16c6 1 12 3 16 2z" fill="#b4232a" />
      <path d="M32 18c6-10 16-8 16-2-6 1-12 3-16 2z" fill="#8d1e28" />
    </svg>
  );
}

export function Bauble({ color = "#b4232a", className = "h-11 w-8" }) {
  return (
    <svg viewBox="0 0 36 52" className={className} aria-hidden="true">
      <path d="M18 0v9" stroke="#c6a15b" strokeWidth="1.2" />
      <rect x="13" y="8" width="10" height="5" rx="1" fill="#c6a15b" />
      <circle cx="18" cy="31" r="14" fill={color} />
      <path d="M10 26c2-6 8-9 14-6" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.4" />
      <circle cx="13" cy="24" r="2.2" fill="#fff" opacity="0.45" />
    </svg>
  );
}

export function OrnamentGarland({ tone = "light" }) {
  const dark = tone === "dark";
  return (
    <div aria-hidden="true" className={`relative h-12 overflow-hidden ${dark ? "bg-black" : "bg-white"}`}>
      <div className="absolute inset-x-0 top-0 h-px bg-[#c6a15b]" />
      <div className="flex h-full items-start justify-between">
        {BAUBLES.concat(BAUBLES).map((color, index) => (
          <span
            key={`${color}-${index}`}
            className="xmas-sway inline-flex origin-top"
            style={{ animationDelay: `${(index % 6) * 0.28}s` }}
          >
            <Bauble color={color} />
          </span>
        ))}
      </div>
    </div>
  );
}

export function FestiveMark({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`} aria-hidden="true">
      <Star className="xmas-twinkle h-3.5 w-3.5" />
      <Holly className="h-7 w-7" />
      <Star className="xmas-twinkle h-3 w-3" color="#8d6b32" />
    </span>
  );
}

export function Snowfall() {
  const { pathname } = useLocation();
  if (QUIET.test(pathname)) return null;

  return (
    <div className="xmas-snow pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {FLAKES.map((flake) => (
        <span
          key={flake.left}
          className="xmas-flake absolute top-0 block"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            filter: flake.gold ? "none" : "drop-shadow(0 0 1px rgba(12,36,24,0.55))",
            ["--drift"]: flake.drift,
            ["--dur"]: flake.dur,
            ["--delay"]: flake.delay,
          }}
        >
          <Snowflake className="h-full w-full" color={flake.gold ? "#c6a15b" : "#f7f4ee"} />
        </span>
      ))}
    </div>
  );
}

export function HolidayBanner() {
  const { pathname } = useLocation();
  if (pathname === "/" || QUIET.test(pathname)) return null;

  return (
    <div className="border-b border-[#c6a15b]/40 bg-[#f7f1e4]">
      <div className="mx-auto flex max-w-5xl items-center justify-center gap-3 px-4 py-2.5">
        <Holly className="h-7 w-7 shrink-0" />
        <p className="text-center text-[11px] font-medium uppercase tracking-[0.14em] text-[#0c2418] sm:text-xs">
          Happy holidays. Choose their piece, and the earrings come with the order.
        </p>
        <GiftBox className="h-7 w-7 shrink-0" />
      </div>
    </div>
  );
}
