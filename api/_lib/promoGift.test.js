import test from "node:test";
import assert from "node:assert/strict";
import {
  PROMO_GIFT_ID,
  PROMO_GIFT_NAME,
  SALE_ENDS_AT,
  SALE_GIFT_ID,
  cartQualifiesForGift,
  paidRequestLines,
  payableTotal,
  promoGiftLine,
  cartQualifiesForBracelet,
  paidPieceCount,
  saleGiftLine,
  saleIsLive,
  withPromoGift,
} from "./promoGift.js";
import { orderSnapshot } from "./iceyOrder.js";
import { paymentDecision } from "./paypalCapture.js";
import { clientCheckoutEvent } from "./checkoutPaymentState.js";
import { buildCatalogLine } from "./computeCheckoutTotal.js";

const watch = { productId: "watch-1", name: "Watch", quantity: 1, unitPrice: 540, lineTotal: 540 };
const chain = { productId: "chain-1", name: "Chain", quantity: 2, unitPrice: 200, lineTotal: 400 };
const afterSale = Date.parse("2026-12-08T00:00:00.000Z");
const duringSale = Date.parse("2026-12-04T12:00:00.000Z");

test("empty cart includes no gift", () => {
  assert.deepEqual(withPromoGift([]), []);
  assert.equal(cartQualifiesForGift([]), false);
  assert.equal(payableTotal([]), 0);
});

test("one eligible paid item adds exactly one free gift", () => {
  const lines = withPromoGift([watch], afterSale);
  assert.equal(lines.length, 2);
  assert.equal(lines[1].productId, PROMO_GIFT_ID);
  assert.equal(lines[1].name, PROMO_GIFT_NAME);
  assert.equal(lines[1].quantity, 1);
  assert.equal(lines[1].unitPrice, 0);
  assert.equal(lines[1].lineTotal, 0);
  assert.equal(payableTotal(lines), 540);
});

test("multiple eligible paid items still include only one free gift", () => {
  const lines = withPromoGift([watch, chain, promoGiftLine(), { ...promoGiftLine(), quantity: 4, unitPrice: 25, lineTotal: 100 }], afterSale);
  const gifts = lines.filter((line) => line.productId === PROMO_GIFT_ID);
  assert.equal(gifts.length, 1);
  assert.equal(gifts[0].quantity, 1);
  assert.equal(gifts[0].unitPrice, 0);
  assert.equal(payableTotal(lines), 940);
});

test("removing all eligible products removes the gift", () => {
  assert.deepEqual(withPromoGift([{ productId: "free-sample", name: "Sample", quantity: 1, unitPrice: 0, lineTotal: 0 }]), [
    { productId: "free-sample", name: "Sample", quantity: 1, unitPrice: 0, lineTotal: 0 },
  ]);
  assert.equal(cartQualifiesForGift([{ id: "watch-1", price: 0, quantity: 1 }]), false);
});

test("a browser-supplied gift price or quantity cannot make the gift payable", () => {
  const requested = paidRequestLines([
    { productId: PROMO_GIFT_ID, quantity: 9, unitPrice: 0, price: 0 },
    { productId: SALE_GIFT_ID, quantity: 4, unitPrice: 120, price: 120 },
    { productId: "watch-1", quantity: 1 },
  ]);
  assert.deepEqual(requested, [{ productId: "watch-1", quantity: 1 }]);
  const forced = promoGiftLine();
  forced.unitPrice = 80;
  forced.lineTotal = 80;
  forced.quantity = 3;
  const lines = withPromoGift([watch, forced], afterSale);
  assert.equal(lines.filter((line) => line.promotionalGift).length, 1);
  assert.equal(lines.at(-1).unitPrice, 0);
  assert.equal(lines.at(-1).quantity, 1);
  assert.equal(payableTotal(lines), 540);
});

test("PayPal payable total excludes the gift", () => {
  const lines = withPromoGift([watch], afterSale);
  assert.equal(payableTotal(lines), watch.lineTotal);
  assert.notEqual(payableTotal(lines), watch.lineTotal + 1);
});

test("one paid piece during the sale does not include the bracelet", () => {
  const forced = saleGiftLine();
  forced.unitPrice = 90;
  forced.lineTotal = 450;
  forced.quantity = 5;
  const lines = withPromoGift([watch, forced], duringSale);
  assert.equal(lines.some((line) => line.productId === SALE_GIFT_ID), false);
  assert.equal(lines.filter((line) => line.productId === PROMO_GIFT_ID).length, 1);
  assert.equal(payableTotal(lines), 540);
  assert.equal(cartQualifiesForBracelet([{ id: "watch-1", price: 349.25, quantity: 1 }], duringSale), false);
});

test("two paid pieces add one clover bracelet at zero without changing the payable total", () => {
  const second = { productId: "chain-2", name: "Chain", quantity: 1, unitPrice: 200, lineTotal: 200 };
  const pair = { ...watch, quantity: 2, lineTotal: 1080 };
  const fromTwoLines = withPromoGift([watch, second, saleGiftLine()], duringSale);
  const fromQuantity = withPromoGift([pair], duringSale);
  for (const lines of [fromTwoLines, fromQuantity]) {
    const bracelets = lines.filter((line) => line.productId === SALE_GIFT_ID);
    assert.equal(bracelets.length, 1);
    assert.equal(bracelets[0].name, "Surprise Van Cleef clover bracelet");
    assert.equal(bracelets[0].quantity, 1);
    assert.equal(bracelets[0].unitPrice, 0);
    assert.equal(bracelets[0].lineTotal, 0);
    assert.equal(lines.filter((line) => line.productId === PROMO_GIFT_ID).length, 1);
  }
  assert.equal(payableTotal(fromTwoLines), 740);
  assert.equal(payableTotal(fromQuantity), 1080);
  assert.equal(paidPieceCount([watch, second]), 2);
  assert.equal(
    cartQualifiesForBracelet(
      [
        { id: "watch-1", price: 349.25, quantity: 1 },
        { id: "chain-1", price: 200, quantity: 1 },
      ],
      duringSale
    ),
    true
  );
});

test("the bracelet is not added once the 48-hour sale has ended", () => {
  const end = Date.parse(SALE_ENDS_AT);
  const lines = withPromoGift([watch, chain], end);
  assert.equal(lines.some((line) => line.productId === SALE_GIFT_ID), false);
  assert.equal(saleIsLive(end), false);
  assert.equal(saleIsLive(end - 1), true);
  assert.equal(cartQualifiesForBracelet([{ id: "watch-1", price: 349.25, quantity: 2 }], end), false);
  assert.equal(payableTotal(withPromoGift([watch], duringSale)), 540);
});

test("a repeated PayPal capture stays a duplicate when the order includes the gift", () => {
  const items = orderSnapshot({
    orderNumber: "ICEY-10050",
    lineItems: withPromoGift([watch], afterSale),
  });
  const saved = JSON.parse(items);
  assert.equal(saved.lines[1].name, PROMO_GIFT_NAME);
  assert.equal(saved.lines[1].gift, true);
  assert.equal(saved.lines[1].unitPrice, 0);
  const paid = {
    orderId: 10050,
    orderStatus: "paid",
    paypal_status: "COMPLETED",
    paypal_capture_id: "CAP1",
    paypal_order_id: "PAYPALORDER1",
    items,
    totalAmount: 540,
    amount: 540,
  };
  assert.equal(
    paymentDecision(paid, {
      orderNumber: "ICEY-10050",
      captureId: "CAP1",
      paypalOrderId: "PAYPALORDER1",
      amount: 540,
    }).action,
    "duplicate"
  );
});

test("catalogue prices are unchanged by the promotion helper", () => {
  const line = buildCatalogLine(
    { name: "Watch", price: 100, variations: [{ name: "Gold", price: 80, discount: 0 }] },
    { productId: "watch-1", quantity: 1, variationName: "Gold" }
  );
  assert.equal(line.unitPrice, 80);
  assert.equal(line.lineTotal, 80);
});

test("WhatsApp remains the fallback when PayPal checkout closes", () => {
  assert.match(clientCheckoutEvent("popup-closed").message, /WhatsApp/);
});
