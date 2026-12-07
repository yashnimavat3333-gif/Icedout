import { useState } from "react";
import { useLocation } from "react-router-dom";
import { chromeIntentUrl, detectInAppBrowser } from "../lib/visitSource";

const HIDE = /^\/(admin|login|signup|add-|edit|all-posts)/;
const DISMISS_KEY = "iceyout_external_browser_dismissed";

function appLabel(app) {
  if (app === "instagram") return "Instagram";
  if (app === "messenger") return "Messenger";
  return "Facebook";
}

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
  const [copied, setCopied] = useState(false);

  if (!browser.isInApp || HIDE.test(pathname) || dismissed) return null;

  const name = appLabel(browser.app);
  const chromeHref = browser.isAndroid ? chromeIntentUrl(window.location.href) : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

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
      <div className="mx-auto flex max-w-3xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-snug text-[#f6ead0]">
          You opened Iceyout inside {name}. Tap the <span className="font-semibold text-white">···</span> menu, then <span className="font-semibold text-white">Open in browser</span>. Checkout opens in Safari or Chrome.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {chromeHref && (
            <a
              href={chromeHref}
              className="rounded-full bg-[#c6a15b] px-4 py-2 text-sm font-semibold text-black"
            >
              Open in Chrome
            </a>
          )}
          {browser.isApple && (
            <button
              type="button"
              onClick={copyLink}
              className="rounded-full border border-[#c6a15b] px-4 py-2 text-sm font-semibold text-[#f6ead0]"
            >
              {copied ? "Link copied" : "Copy link"}
            </button>
          )}
          <button type="button" onClick={dismiss} className="px-2 py-2 text-xs text-[#d4bc86] underline">
            Continue here
          </button>
        </div>
      </div>
    </section>
  );
}
