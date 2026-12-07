/** Complimentary gift. This is not a catalogue document and must never be priced from the browser. */
export const PROMO_GIFT_ID = "iceyout-promo-vvs-earrings";

export const PROMO_GIFT_NAME = "FREE PROMOTIONAL GIFT";

export const PROMO_GIFT_DETAIL = "VVS Moissanite Earrings";

export const SALE_GIFT_ID = "iceyout-sale-clover-bracelet";

export const SALE_GIFT_NAME = "Surprise Van Cleef clover bracelet";

export const SALE_GIFT_DETAIL = "Colour chosen for you";

/** Extended by 2 days. Ends 9 December 2026, 7:13 PM India time. */
export const SALE_ENDS_AT = "2026-12-09T13:43:00.000Z";

export function saleIsLive(now = Date.now()) {
  const end = Date.parse(SALE_ENDS_AT);
  const time = now instanceof Date ? now.getTime() : typeof now === "string" ? Date.parse(now) : Number(now);
  return Number.isFinite(time) && Number.isFinite(end) && time < end;
}

export function isPromoGiftId(id) {
  const value = String(id || "").trim();
  return value === PROMO_GIFT_ID || value === SALE_GIFT_ID;
}

export function promoGiftLine() {
  return {
    productId: PROMO_GIFT_ID,
    name: PROMO_GIFT_NAME,
    quantity: 1,
    unitPrice: 0,
    lineTotal: 0,
    imageFileId: "",
    promotionalGift: true,
    giftDetail: PROMO_GIFT_DETAIL,
  };
}

/** Drop any client-supplied gift lines before catalogue lookup. */
export function paidRequestLines(items) {
  if (!Array.isArray(items)) return [];
  return items.filter((line) => !isPromoGiftId(line?.productId));
}

export function saleGiftLine() {
  return {
    productId: SALE_GIFT_ID,
    name: SALE_GIFT_NAME,
    quantity: 1,
    unitPrice: 0,
    lineTotal: 0,
    imageFileId: "",
    promotionalGift: true,
    giftDetail: SALE_GIFT_DETAIL,
  };
}

/** Paid catalogue units, ignoring gift rows and zero-priced lines. */
export function paidPieceCount(items) {
  return (Array.isArray(items) ? items : []).reduce((sum, item) => {
    if (isPromoGiftId(item?.productId ?? item?.$id ?? item?.id)) return sum;
    const quantity = Math.floor(Number(item?.quantity) || 0);
    if (quantity <= 0) return sum;
    if (item?.lineTotal != null) {
      return Number(item.lineTotal) > 0 ? sum + quantity : sum;
    }
    const price = Number(item?.price ?? item?.unitPrice);
    return price > 0 ? sum + quantity : sum;
  }, 0);
}

export function cartQualifiesForBracelet(items, now = Date.now()) {
  return saleIsLive(now) && paidPieceCount(items) >= 2;
}

/**
 * One complimentary earring pair when at least one priced catalogue line is in the order.
 * During the 48-hour sale, one clover bracelet is added only when the order has 2 paid pieces.
 * Gift quantity and price are fixed here. Extra client gift rows are ignored.
 */
export function withPromoGift(pricedLines, now = Date.now()) {
  const lines = (Array.isArray(pricedLines) ? pricedLines : []).filter(
    (line) => !isPromoGiftId(line?.productId)
  );
  const paidPieces = paidPieceCount(lines);
  if (paidPieces < 1) return lines;
  const gifts = [promoGiftLine()];
  if (cartQualifiesForBracelet(lines, now)) gifts.push(saleGiftLine());
  return [...lines, ...gifts];
}

export function payableTotal(lineItems) {
  const total = (Array.isArray(lineItems) ? lineItems : []).reduce((sum, line) => {
    if (line?.promotionalGift || isPromoGiftId(line?.productId)) return sum;
    const amount = Number(line?.lineTotal);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);
  return Math.round(total * 100) / 100;
}

export function cartQualifiesForGift(cart) {
  return (Array.isArray(cart) ? cart : []).some((item) => {
    if (isPromoGiftId(item?.$id ?? item?.id ?? item?.productId)) return false;
    const price = Number(item?.price ?? item?.unitPrice);
    const qty = Number(item?.quantity) || 0;
    return price > 0 && qty > 0;
  });
}
