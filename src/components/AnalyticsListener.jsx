import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { loadGtag, pageview } from "../lib/analytics";
import { captureVisitSource } from "../lib/visitSource";

const SKIP_PAGEVIEW = /^\/(admin|login|signup|add-|edit|all-posts)/;

export default function AnalyticsListener() {
  const location = useLocation();

  useEffect(() => {
    captureVisitSource();
    if (SKIP_PAGEVIEW.test(location.pathname)) return undefined;
    loadGtag();
    const path = `${location.pathname}${location.search || ""}`;
    let attempts = 0;
    const send = () => {
      if (typeof window.gtag !== "function") return false;
      pageview(path);
      return true;
    };
    if (send()) return undefined;
    const timer = window.setInterval(() => {
      attempts += 1;
      if (send() || attempts > 40) window.clearInterval(timer);
    }, 200);
    return () => window.clearInterval(timer);
  }, [location.pathname, location.search]);

  return null;
}
