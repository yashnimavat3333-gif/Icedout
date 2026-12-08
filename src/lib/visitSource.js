const STORAGE_KEY = "iceyout_visit_v1";

function clip(value, max) {
  return String(value || "").trim().slice(0, max);
}

export function detectInAppBrowser(userAgent = "") {
  const ua = userAgent || (typeof navigator !== "undefined" ? navigator.userAgent : "");
  const isInstagram = /Instagram/i.test(ua);
  const isFacebook = /FBAN|FBAV|FB_IAB|FB4A|FBIOS|IABMV/i.test(ua);
  const isMessenger = /Messenger/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isApple = /iPhone|iPad|iPod/i.test(ua);
  let app = "browser";
  if (isInstagram) app = "instagram";
  else if (isMessenger) app = "messenger";
  else if (isFacebook) app = "facebook";
  return {
    isInApp: app !== "browser",
    app,
    isAndroid,
    isApple,
  };
}

function readStored() {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function readVisitSource() {
  if (typeof window === "undefined") return null;
  return readStored();
}

export function captureVisitSource() {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const incoming = {
    utm_source: clip(params.get("utm_source"), 80),
    utm_medium: clip(params.get("utm_medium"), 80),
    utm_campaign: clip(params.get("utm_campaign"), 80),
    fbclid: clip(params.get("fbclid"), 160),
    gclid: clip(params.get("gclid"), 160),
  };
  const hasSignal = Object.values(incoming).some(Boolean);
  const existing = readStored();
  if (existing && !hasSignal) return existing;

  const browser = detectInAppBrowser();
  let referrer = "";
  try {
    referrer = new URL(document.referrer || "").hostname;
  } catch {
    referrer = "";
  }
  const src = incoming.utm_source.toLowerCase();
  let channel = "direct";
  if (
    incoming.fbclid ||
    src === "fb" ||
    src === "ig" ||
    src.includes("facebook") ||
    src.includes("instagram") ||
    browser.app === "facebook" ||
    browser.app === "instagram" ||
    browser.app === "messenger"
  ) {
    channel = browser.app === "instagram" || src === "ig" || src.includes("instagram") ? "instagram" : "facebook";
  } else if (incoming.gclid || src.includes("google")) {
    channel = "google";
  } else if (src) {
    channel = clip(src, 40);
  } else if (/instagram\.com$/i.test(referrer)) {
    channel = "instagram";
  } else if (/facebook\.com$|fb\.com$/i.test(referrer)) {
    channel = "facebook";
  } else if (/google\./i.test(referrer)) {
    channel = "google";
  } else if (referrer) {
    channel = "referral";
  }

  const record = {
    channel,
    app: browser.app,
    ...incoming,
    referrer: clip(referrer, 80),
  };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch {
    // The order can still be placed if the browser blocks storage.
  }
  return record;
}

export function trafficSourceForOrder(record) {
  if (!record) return "";
  const parts = [
    record.channel,
    record.app && record.app !== "browser" ? record.app : "",
    record.utm_source ? `src:${record.utm_source}` : "",
    record.utm_medium ? `med:${record.utm_medium}` : "",
    record.utm_campaign ? `cmp:${record.utm_campaign}` : "",
    record.fbclid ? `fbclid:${record.fbclid}` : "",
    record.gclid ? `gclid:${record.gclid}` : "",
    record.referrer ? `ref:${record.referrer}` : "",
  ].filter(Boolean);
  return parts.join("|").slice(0, 480);
}

export function chromeIntentUrl(href) {
  const bare = String(href || "").replace(/^https?:\/\//i, "");
  if (!bare) return "";
  return `intent://${bare}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
}

function safariHref(url) {
  if (/^https:\/\//i.test(url)) return url.replace(/^https:\/\//i, "x-safari-https://");
  if (/^http:\/\//i.test(url)) return url.replace(/^http:\/\//i, "x-safari-http://");
  return url;
}

export function externalBrowserHref(href, browser) {
  const url = String(href || "");
  if (!url) return "";
  if (browser?.isAndroid) return chromeIntentUrl(url);
  if (browser?.app === "instagram") {
    return `instagram://extbrowser/?url=${encodeURIComponent(url)}`;
  }
  if (browser?.app === "facebook" || browser?.app === "messenger" || browser?.isApple) {
    return safariHref(url);
  }
  return url;
}
