// src/lib/analytics.js
const MEASUREMENT_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || "";

function canTrack() {
    return typeof window !== "undefined" && typeof window.gtag === "function";
}

export function loadGtag(measurementId = MEASUREMENT_ID) {
    if (!measurementId) return;
    if (typeof window === "undefined") return;
    if (window.gtag) return;
    if (document.querySelector('script[src*="googletagmanager.com/gtag/js"]')) return;

    const s = document.createElement("script");
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(s);

    window.dataLayer = window.dataLayer || [];
    function gtag() { window.dataLayer.push(arguments); }
    window.gtag = gtag;
    window.gtag('js', new Date());
    window.gtag('config', measurementId, { send_page_view: false, currency: 'USD' });
}

export function pageview(path, title) {
    if (!canTrack()) return;
    window.gtag('event', 'page_view', {
        page_path: path,
        page_title: title || document.title,
        page_location: window.location.href,
    });
}

export function event(name, params = {}) {
    if (!canTrack()) return;
    window.gtag('event', name, params);
}

export function trackViewItem({ id, name, price = 0, category }) {
    event('view_item', {
        currency: 'USD',
        value: Number(price) || 0,
        items: [{ item_id: id, item_name: name, price: Number(price) || 0, quantity: 1, item_category: category }]
    });
}

export function trackAddToCart({ id, name, price = 0, quantity = 1, category }) {
    event('add_to_cart', {
        currency: 'USD',
        value: (Number(price) || 0) * (Number(quantity) || 1),
        items: [{ item_id: id, item_name: name, price: Number(price) || 0, quantity: Number(quantity) || 1, item_category: category }]
    });
}

export function trackBeginCheckout({ value = 0, items = [] }) {
    event('begin_checkout', {
        currency: 'USD',
        value: Number(value) || 0,
        items: items.map((it) => ({
            item_id: it.id,
            item_name: it.name,
            price: Number(it.price) || 0,
            quantity: Number(it.quantity || 1),
        })),
    });
}

export function trackPurchase({ id, value = 0, currency = 'USD', items = [] }) {
    event('purchase', {
        transaction_id: id,
        value: Number(value),
        currency,
        items: items.map(it => ({ item_id: it.id, item_name: it.name, price: Number(it.price), quantity: Number(it.quantity || 1), item_category: it.category }))
    });
}

export function trackReviewSubmitted({ productId, rating, verified = false }) {
    event('submit_review', { product_id: productId, rating: Number(rating), verified: verified ? 1 : 0 });
}
