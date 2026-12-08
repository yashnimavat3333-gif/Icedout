import { useState } from "react";
import { useLocation } from "react-router-dom";
import { detectInAppBrowser, externalBrowserHref } from "../lib/visitSource";

const HIDE = /^\/(admin|login|signup|add-|edit|all-posts)/;
const DISMISS_KEY = "iceyout_external_browser_dismissed";

export default function ExternalBrowserPrompt() {
  const { pathname } = useLocation();
  const browser = typeof navigator !== "undefined" ? detectInAppBrowser() : { isInApp: false };
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      return false;
    }
  });

  if (!browser.isInApp || HIDE.test(pathname) || dismissed) return null;

  const place = browser.isAndroid ? "Chrome" : "Safari";
  const href = externalBrowserHref(window.location.href, browser);

  const dismiss = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // The prompt can still close for this view.
    }
    setDismissed(true);
  };

  return (
    <section className="border-b border-[#c6a15b] bg-[#111] px-4 py-3 text-white" aria-label="Open in your browser">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-snug text-[#f6ead0]">
          The pieces look lovelier in {place}. One tap, and this page opens there for an easier checkout.
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <a
            href={href}
            className="rounded-full bg-[#c6a15b] px-4 py-2 text-sm font-semibold text-black"
          >
            Open in {place}
          </a>
          <button type="button" onClick={dismiss} className="px-1 py-2 text-xs text-[#d4bc86] underline">
            Continue here
          </button>
        </div>
      </div>
    </section>
  );
}
