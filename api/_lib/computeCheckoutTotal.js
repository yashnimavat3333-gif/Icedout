import { Client, Databases, Query } from "node-appwrite";
import { paidRequestLines, payableTotal, withPromoGift } from "./promoGift.js";

function getAppwrite() {
  const endpoint = process.env.APPWRITE_ENDPOINT;
  const projectId = process.env.APPWRITE_PROJECT_ID;
  const apiKey = process.env.APPWRITE_API_KEY;
  const databaseId = process.env.APPWRITE_DATABASE_ID;
  const productsCollectionId =
    process.env.APPWRITE_PRODUCTS_COLLECTION_ID ||
    process.env.VITE_APPWRITE_COLLECTION_ID;
  const couponsCollectionId =
    process.env.APPWRITE_COUPONS_COLLECTION_ID ||
    process.env.VITE_APPWRITE_COUPONS_COLLECTION_ID ||
    "coupons";

  if (!endpoint || !projectId || !apiKey || !databaseId || !productsCollectionId) {
    throw new Error("Missing Appwrite configuration for checkout total");
  }

  const client = new Client()
    .setEndpoint(endpoint)
    .setProject(projectId)
    .setKey(apiKey);
  const databases = new Databases(client);

  return { databases, databaseId, productsCollectionId, couponsCollectionId };
}

function parseVariationEntry(entry) {
  if (entry && typeof entry === "object") return entry;
  if (typeof entry === "string") {
    try {
      const o = JSON.parse(entry);
      return o && typeof o === "object" ? o : null;
    } catch {
      return null;
    }
  }
  return null;
}

/** Appwrite stores each variation as a JSON string in the array (see ProductForm). */
function parseVariations(raw) {
  let list = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  } else {
    return [];
  }
  return list.map(parseVariationEntry).filter(Boolean);
}

function matchedVariation(doc, variationName) {
  const variations = parseVariations(doc?.variations);
  if (!variationName || !variations.length) return null;
  const key = String(variationName).trim().toLowerCase();
  return (
    variations.find((entry) => {
      const name = String(entry.name || entry.title || "").trim().toLowerCase();
      return name && name === key;
    }) || null
  );
}

function unitPriceFromProduct(doc, variationName) {
  const v = matchedVariation(doc, variationName);
  if (v && v.price !== undefined && v.price !== null && v.price !== "") {
    const varPrice = Number(v.price) || 0;
    const varDiscountPct = Number(v.discount) || 0;
    if (varDiscountPct > 0 && varDiscountPct < 100) {
      return roundMoney(Math.max(0, varPrice * (1 - varDiscountPct / 100)));
    }
    return roundMoney(varPrice);
  }
  return Number(doc?.price) || 0;
}

export function buildCatalogLine(doc, line) {
  const productId = String(line?.productId || "").trim();
  const quantity = Math.max(1, Math.floor(Number(line?.quantity) || 1));
  const requested = line?.variationName || null;
  const unit = unitPriceFromProduct(doc, requested);
  const matched = matchedVariation(doc, requested);
  const images = Array.isArray(doc?.images) ? doc.images : [];
  const item = {
    productId,
    name: doc?.name || "Item",
    quantity,
    unitPrice: unit,
    lineTotal: roundMoney(unit * quantity),
    imageFileId: images[0] ? String(images[0]) : "",
  };
  const variationName = matched ? String(matched.name || matched.title || "").trim() : "";
  if (variationName) item.variationName = variationName;
  const size = chosenSize(doc, line?.size);
  if (size) item.size = size;
  return item;
}

function chosenSize(doc, raw) {
  const wanted = String(raw || "").trim();
  if (!wanted) return "";
  const sizes = Array.isArray(doc?.size) ? doc.size : [];
  const match = sizes.find((size) => String(size).trim().toLowerCase() === wanted.toLowerCase());
  return match ? String(match).trim().slice(0, 40) : "";
}

function roundMoney(n) {
  return Math.round(Number(n) * 100) / 100;
}

/**
 * Server-authoritative checkout total (matches checkout: subtotal − coupon, free shipping).
 * @param {{ items: { productId: string, quantity: number, variationName?: string|null }[], couponCode?: string|null }} input
 */
export async function computeCheckoutTotal({ items, couponCode }) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Cart is empty");
  }

  const { databases, databaseId, productsCollectionId, couponsCollectionId } =
    getAppwrite();

  const requested = paidRequestLines(items);
  if (requested.length === 0) {
    throw new Error("Cart is empty");
  }

  const priced = [];

  for (const line of requested) {
    const productId = String(line?.productId || "").trim();
    const quantity = Math.max(1, Math.floor(Number(line?.quantity) || 1));
    if (!productId) throw new Error("Invalid cart line");

    const doc = await databases.getDocument(
      databaseId,
      productsCollectionId,
      productId
    );
    priced.push(buildCatalogLine(doc, {
      productId,
      quantity,
      variationName: line.variationName || null,
      size: line.size || null,
    }));
  }

  const lineItems = withPromoGift(priced);
  let subtotal = payableTotal(lineItems);
  subtotal = roundMoney(subtotal);

  let discountAmount = 0;
  let discountPercent = 0;
  const code = (couponCode || "").trim().toUpperCase();

  if (code) {
    const response = await databases.listDocuments(
      databaseId,
      couponsCollectionId,
      [Query.equal("code", code), Query.equal("active", true)]
    );
    const coupons = response?.documents || [];
    if (coupons.length === 0) throw new Error("Invalid coupon code");
    const coupon = coupons[0];
    const dp = Number(coupon.discount_percent);
    if (!Number.isFinite(dp) || dp < 0 || dp > 100) {
      throw new Error("Invalid discount configuration");
    }
    discountPercent = dp;
    discountAmount = roundMoney((subtotal * dp) / 100);
    if (discountAmount > subtotal) discountAmount = subtotal;
  }

  const totalUsd = roundMoney(Math.max(0, subtotal - discountAmount));

  return {
    subtotal,
    discountAmount,
    discountPercent,
    totalUsd,
    currency: "USD",
    lineItems,
  };
}
