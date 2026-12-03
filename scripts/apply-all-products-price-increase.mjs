/**
 * Add $50 to the customer-facing price of every product.
 * Discount percents stay the same. The stored base is recalculated
 * so the sale price is exactly $50 higher.
 * Usage: node --env-file=.env scripts/apply-all-products-price-increase.mjs [--dry-run]
 */
import { readFileSync } from "fs";
import { Client, Databases, Query } from "node-appwrite";

const DRY_RUN = process.argv.includes("--dry-run");
const INCREASE = 50;
const TAG = "all-products-final-plus-50-2026-12-03";

function loadEnvFile() {
  try {
    const text = readFileSync(".env", "utf8");
    for (const line of text.split("\n")) {
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (!match) continue;
      const key = match[1].trim();
      let val = match[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    }
  } catch {
    /* node --env-file may have loaded vars */
  }
}

loadEnvFile();

const endpoint =
  process.env.VITE_APPWRITE_URL ||
  process.env.VITE_APPWRITE_ENDPOINT ||
  process.env.APPWRITE_ENDPOINT;
const projectId =
  process.env.VITE_APPWRITE_PROJECT_ID || process.env.APPWRITE_PROJECT_ID;
const apiKey =
  process.env.VITE_APPWRITE_API_KEY ||
  process.env.VITE_APPWRITE_KEY ||
  process.env.APPWRITE_API_KEY;
const databaseId =
  process.env.VITE_APPWRITE_DATABASE_ID || process.env.APPWRITE_DATABASE_ID;
const collectionId =
  process.env.VITE_APPWRITE_COLLECTION_ID || process.env.APPWRITE_COLLECTION_ID;

if (!endpoint || !projectId || !databaseId || !collectionId || !apiKey) {
  console.error("Missing Appwrite configuration in environment.");
  process.exit(1);
}

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const db = new Databases(client);

function parseVar(value) {
  if (typeof value === "object" && value) return { ...value };
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function finalPrice(variation) {
  const price = Number(variation.price);
  if (!Number.isFinite(price)) return null;
  const discount = Number(variation.discount) || 0;
  if (discount > 0 && discount < 100) return price * (1 - discount / 100);
  return price;
}

function baseFromFinal(targetFinal, discountPct) {
  const discount = Number(discountPct) || 0;
  if (discount > 0 && discount < 100) return targetFinal / (1 - discount / 100);
  return targetFinal;
}

function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

function hasTag(tags) {
  return Array.isArray(tags) && tags.includes(TAG);
}

async function listAllProducts() {
  const docs = [];
  let offset = 0;
  const limit = 100;
  while (true) {
    const res = await db.listDocuments(databaseId, collectionId, [
      Query.limit(limit),
      Query.offset(offset),
    ]);
    docs.push(...res.documents);
    offset += res.documents.length;
    if (offset >= res.total || res.documents.length === 0) break;
  }
  return docs;
}

const report = {
  dryRun: DRY_RUN,
  increase: INCREASE,
  productsFound: 0,
  productsUpdated: 0,
  productsSkippedAlreadyApplied: 0,
  variantsUpdated: 0,
  productLevelPricesUpdated: 0,
  examples: [],
  flagged: [],
  errors: [],
};

try {
  const products = await listAllProducts();
  report.productsFound = products.length;

  for (const doc of products) {
    const tags = Array.isArray(doc.tags) ? [...doc.tags] : [];
    if (hasTag(tags)) {
      report.productsSkippedAlreadyApplied++;
      continue;
    }

    const rawVars = Array.isArray(doc.variations) ? doc.variations : [];
    const usingVars = rawVars.length > 0 && doc.useVariations !== false;
    const parsed = rawVars.map(parseVar);

    if (usingVars && parsed.some((variation) => !variation)) {
      report.errors.push({ id: doc.$id, name: doc.name, reason: "Invalid variations" });
      continue;
    }

    let blocked = false;
    const example = {
      id: doc.$id,
      name: doc.name,
      category: doc.categories || "",
      variants: [],
    };

    if (usingVars) {
      for (const variation of parsed) {
        const currentFinal = finalPrice(variation);
        if (currentFinal === null) {
          report.errors.push({
            id: doc.$id,
            name: doc.name,
            variant: variation.name,
            reason: "Invalid price",
          });
          blocked = true;
          break;
        }

        const discountPct = Number(variation.discount) || 0;
        const targetFinal = roundMoney(currentFinal + INCREASE);
        const newBase = roundMoney(baseFromFinal(targetFinal, discountPct));
        example.variants.push({
          name: variation.name,
          before: {
            base: Number(variation.price),
            discount: discountPct,
            final: roundMoney(currentFinal),
          },
          after: {
            base: newBase,
            discount: discountPct,
            final: targetFinal,
          },
        });
        variation.price = newBase;
      }
    } else {
      const current = Number(doc.price);
      if (!Number.isFinite(current)) {
        report.errors.push({
          id: doc.$id,
          name: doc.name,
          reason: "No variations and no product price",
        });
        continue;
      }
      example.productPrice = { before: current, after: roundMoney(current + INCREASE) };
    }

    if (blocked) continue;
    if (usingVars && example.variants.length === 0) continue;

    if (report.examples.length < 8) report.examples.push(example);

    const payload = { tags: [...tags, TAG] };
    if (usingVars) payload.variations = parsed.map((variation) => JSON.stringify(variation));
    else payload.price = example.productPrice.after;

    if (DRY_RUN) {
      report.productsUpdated++;
      if (usingVars) report.variantsUpdated += example.variants.length;
      else report.productLevelPricesUpdated++;
      continue;
    }

    let saved = false;
    let lastError = null;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      try {
        await db.updateDocument(databaseId, collectionId, doc.$id, payload);
        saved = true;
        break;
      } catch (err) {
        lastError = err;
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }

    if (saved) {
      report.productsUpdated++;
      if (usingVars) report.variantsUpdated += example.variants.length;
      else report.productLevelPricesUpdated++;
    } else {
      report.errors.push({
        id: doc.$id,
        name: doc.name,
        reason: lastError?.message || String(lastError),
      });
    }
  }
} catch (err) {
  console.error("Fatal:", err.message || err);
  process.exit(1);
}

console.log(JSON.stringify(report, null, 2));
