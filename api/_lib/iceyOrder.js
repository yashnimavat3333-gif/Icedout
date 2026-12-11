import { Client, Databases, ID, Query } from "node-appwrite";
import { factsFromVerifiedOrder, matchIceyDocument, paymentDecision, storedMoney } from "./paypalCapture.js";

function getDb() {
  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;
  const databaseId = process.env.APPWRITE_DATABASE_ID;
  const collectionId = process.env.APPWRITE_COLLECTION_ID;
  if (!endpoint || !projectId || !apiKey || !databaseId || !collectionId) {
    throw new Error("Order storage is not configured");
  }
  const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
  return { databases: new Databases(client), databaseId, collectionId };
}

function parseItems(raw) {
  try {
    return JSON.parse(raw || "");
  } catch {
    return null;
  }
}

export async function nextIceyNumber() {
  const { databases, databaseId, collectionId } = getDb();
  const page = await databases.listDocuments(databaseId, collectionId, [
    Query.limit(100),
    Query.orderDesc("$createdAt"),
  ]);
  let max = 10000;
  for (const doc of page.documents || []) {
    const stored = parseItems(doc.items);
    const fromLabel = Number(String(stored?.orderNumber || "").replace(/^ICEY-/i, ""));
    const fromId = Number(doc.orderId);
    for (const n of [fromLabel, fromId]) {
      if (n >= 10000 && n < 1000000 && n > max) max = n;
    }
  }
  const sequence = max + 1;
  return { sequence, orderNumber: `ICEY-${sequence}` };
}

export function compactTrafficSource(raw) {
  const text = String(raw || "").replace(/[\r\n\t]+/g, " ").trim();
  if (!text) return "";
  return text.replace(/[^A-Za-z0-9.|:_@+-]/g, "").slice(0, 480);
}

export function isUnknownTrafficAttribute(err) {
  const msg = String(err?.message || err || "");
  return /trafficSource/i.test(msg) && /unknown attribute|not found|invalid document/i.test(msg);
}

export function orderSnapshot({ orderNumber, imageFileId, lineItems, customerEmail, trafficSource }) {
  const payload = {
    orderNumber,
    imageFileId: imageFileId || "",
    lines: (lineItems || []).map((line) => {
      const saved = {
        productId: line.productId,
        name: line.name,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        lineTotal: line.lineTotal,
        imageFileId: line.imageFileId || "",
      };
      const variationName = String(line.variationName || "").trim();
      if (variationName) saved.variationName = variationName;
      const size = String(line.size || "").trim().slice(0, 40);
      if (size) saved.size = size;
      if (line.promotionalGift) saved.gift = true;
      return saved;
    }),
  };
  const email = String(customerEmail || "").trim();
  if (email && email.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    payload.customerEmail = email;
  }
  const source = compactTrafficSource(trafficSource);
  if (source) {
    payload.src = source;
    if (JSON.stringify(payload).length > 999) payload.src = source.slice(0, 160);
    if (JSON.stringify(payload).length > 999) delete payload.src;
  }
  if (payload.customerEmail && JSON.stringify(payload).length > 999) {
    delete payload.customerEmail;
  }
  return JSON.stringify(payload);
}

function orderFields({
  sequence,
  orderNumber,
  imageFileId,
  lineItems,
  customerName,
  customerPhone,
  customerEmail,
  shippingAddress,
  amount,
  orderStatus,
  paypalStatus,
  paypalOrderId,
  paypalCaptureId,
  paidAt,
  trafficSource,
}) {
  const fields = {
    orderId: sequence,
    orderDate: paidAt || new Date().toISOString(),
    billingAddress: shippingAddress || customerName || "PayPal checkout",
    shippingAddress: shippingAddress || "",
    shippingphone: customerPhone || "",
    shipping_full_name: customerName || "",
    ...storedMoney(amount),
    currency: "USD",
    orderStatus,
    payment_method: "paypal",
    paypal_status: paypalStatus,
    paypal_order_id: paypalOrderId || "",
    paypal_capture_id: paypalCaptureId || "",
    customerId: sequence,
    items: orderSnapshot({ orderNumber, imageFileId, lineItems, customerEmail, trafficSource }),
  };
  const source = compactTrafficSource(trafficSource);
  if (source) fields.trafficSource = source;
  return fields;
}

async function putOrder(databases, databaseId, collectionId, existing, data) {
  try {
    if (existing) {
      await databases.updateDocument(databaseId, collectionId, existing.$id, data);
      return existing;
    }
    return await databases.createDocument(databaseId, collectionId, ID.unique(), data);
  } catch (err) {
    if (!data.trafficSource || !isUnknownTrafficAttribute(err)) throw err;
    const rest = { ...data };
    delete rest.trafficSource;
    if (existing) {
      await databases.updateDocument(databaseId, collectionId, existing.$id, rest);
      return existing;
    }
    return databases.createDocument(databaseId, collectionId, ID.unique(), rest);
  }
}

async function findOwnOrder(databases, databaseId, collectionId, sequence, orderNumber) {
  const page = await databases.listDocuments(databaseId, collectionId, [
    Query.limit(100),
    Query.orderDesc("$createdAt"),
  ]);
  return (page.documents || []).find((doc) => {
    const stored = parseItems(doc.items);
    return stored?.orderNumber === orderNumber || Number(doc.orderId) === sequence;
  });
}

export async function markIceyOrderPaid({
  paypalOrderId,
  orderNumber,
  captureId,
  amount,
  paidAt,
}) {
  const { databases, databaseId, collectionId } = getDb();
  const sequence = Number(String(orderNumber || "").replace(/^ICEY-/i, ""));
  const existing = await findOwnOrder(
    databases,
    databaseId,
    collectionId,
    sequence,
    orderNumber
  );
  if (!existing || Number(existing.orderId) > 1000000) {
    throw new Error("ICEY order record was not found");
  }
  const paidAmount = Number(amount);
  const money = Number.isFinite(paidAmount) ? storedMoney(paidAmount) : null;
  await databases.updateDocument(databaseId, collectionId, existing.$id, {
    orderStatus: "paid",
    paypal_status: "COMPLETED",
    paypal_order_id: paypalOrderId || existing.paypal_order_id || "",
    paypal_capture_id: captureId || "",
    ...(money ? money : {}),
    orderDate: paidAt || new Date().toISOString(),
  });
  return existing;
}

export function shouldPreservePaidOrder(existing) {
  return Boolean(
    existing &&
      Number(existing.orderId) <= 1000000 &&
      existing.orderStatus === "paid" &&
      existing.paypal_status === "COMPLETED"
  );
}

export async function saveIceyOrder(input) {
  const { databases, databaseId, collectionId } = getDb();
  const sequence = Number(String(input.orderNumber || "").replace(/^ICEY-/i, ""));
  const data = orderFields({ ...input, sequence });
  const existing = await findOwnOrder(
    databases,
    databaseId,
    collectionId,
    sequence,
    input.orderNumber
  );
  if (existing) {
    if (Number(existing.orderId) > 1000000) return existing;
    if (shouldPreservePaidOrder(existing)) return existing;
  }
  return putOrder(databases, databaseId, collectionId, existing, data);
}

async function findByPayPalField(databases, databaseId, collectionId, field, value, facts) {
  if (!value) return null;
  try {
    const page = await databases.listDocuments(databaseId, collectionId, [
      Query.equal(field, value),
      Query.limit(5),
    ]);
    return matchIceyDocument(page.documents, facts);
  } catch {
    return null;
  }
}

export async function persistVerifiedCapture(db, facts, paidAt) {
  const { databases, databaseId, collectionId } = db;
  const byCapture = await findByPayPalField(
    databases,
    databaseId,
    collectionId,
    "paypal_capture_id",
    facts.captureId,
    facts
  );
  const byOrder =
    byCapture ||
    (await findByPayPalField(
      databases,
      databaseId,
      collectionId,
      "paypal_order_id",
      facts.paypalOrderId,
      facts
    ));
  let existing = byOrder;
  if (!existing) {
    const page = await databases.listDocuments(databaseId, collectionId, [
      Query.limit(100),
      Query.orderDesc("$createdAt"),
    ]);
    existing = matchIceyDocument(page.documents, facts);
  }

  const decision = paymentDecision(existing, facts);
  if (decision.action !== "markPaid") {
    return { action: decision.action, orderNumber: facts.orderNumber };
  }

  const when = paidAt || new Date().toISOString();
  const money = storedMoney(facts.amount);
  await databases.updateDocument(databaseId, collectionId, existing.$id, {
    orderStatus: "paid",
    paypal_status: "COMPLETED",
    paypal_order_id: facts.paypalOrderId || existing.paypal_order_id || "",
    paypal_capture_id: facts.captureId || "",
    amount: money.amount,
    totalAmount: money.totalAmount,
    orderDate: when,
  });
  return {
    action: "updated",
    orderNumber: facts.orderNumber,
    order: {
      ...existing,
      orderStatus: "paid",
      paypal_status: "COMPLETED",
      paypal_capture_id: facts.captureId || existing.paypal_capture_id || "",
      totalAmount: money.totalAmount,
      amount: money.amount,
    },
  };
}

export async function applyVerifiedPayPalPayment(paypalOrder, options = {}) {
  const facts = factsFromVerifiedOrder(paypalOrder, options.captureId || "");
  if (!facts) {
    logOrderRecovery("capture-unusable", {
      paypalOrderId: paypalOrder?.id || "",
      message: "Verified PayPal order did not include an ICEY reference and completed USD capture",
    });
    return { action: "ignore" };
  }
  try {
    return await persistVerifiedCapture(getDb(), facts, options.paidAt);
  } catch (err) {
    logOrderRecovery("paid-save", {
      orderNumber: facts.orderNumber,
      paypalOrderId: facts.paypalOrderId,
      paypalCaptureId: facts.captureId,
      amount: facts.amount,
      message: err?.message || "save failed",
    });
    throw err;
  }
}

export async function findPaidOrderByNumber(orderNumber) {
  const wanted = String(orderNumber || "").trim();
  if (!wanted) return null;
  const { databases, databaseId, collectionId } = getDb();
  const page = await databases.listDocuments(databaseId, collectionId, [
    Query.limit(100),
    Query.orderDesc("$createdAt"),
  ]);
  return (
    (page.documents || []).find((doc) => {
      if (doc.orderStatus !== "paid" || doc.paypal_status !== "COMPLETED") return false;
      if (Number(doc.orderId) > 1000000) return false;
      const stored = parseItems(doc.items);
      return stored?.orderNumber === wanted;
    }) || null
  );
}

export function logOrderRecovery(reason, details) {
  console.error("[ICEY_ORDER_RECOVERY]", reason, JSON.stringify(details));
}
