// Write the starter catalogue to Firestore with the Admin SDK.
//
//   # local emulator
//   FIRESTORE_EMULATOR_HOST=127.0.0.1:9180 node scripts/seed.mjs --project demo-clarify
//   # real project (uses Application Default Credentials)
//   GOOGLE_APPLICATION_CREDENTIALS=key.json node scripts/seed.mjs --project my-project
//
// The browser used to do this on every page load, which required public write
// access to the catalogue. Firestore rules now deny those writes.
import { pathToFileURL } from "node:url";
import { MATERIALS, PRODUCTS, RECYCLING_RULES } from "./seed-data.mjs";

/** Deterministic document ids, so a forced reseed overwrites instead of duplicating. */
export function plan() {
  const writes = [];
  for (const m of MATERIALS) writes.push(["materials", m.slug, { ...m }]);
  const ruleIds = new Set();
  for (const r of RECYCLING_RULES) {
    const id = `${r.materialSlug}-${r.regionCode}`;
    if (ruleIds.has(id)) throw new Error(`Duplicate recycling rule ${id}`);
    ruleIds.add(id);
    writes.push(["recycling_rules", id, { ...r }]);
  }
  const barcodes = new Set();
  for (const { components, barcode, ...product } of PRODUCTS) {
    if (barcodes.has(barcode)) throw new Error(`Duplicate barcode ${barcode}`);
    barcodes.add(barcode);
    const productId = `seed-${barcode}`;
    writes.push(["products", productId, { ...product, barcode, nameLower: product.name.toLowerCase() }]);
    writes.push(["barcodes", barcode, { productId, barcode }]);
    components.forEach((c, i) => writes.push(["packaging_components", `${productId}-${i + 1}`, { productId, ...c }]));
  }
  return writes;
}

/** Seed unless the catalogue already has materials. Returns the number of documents written. */
export async function seed(db, { force = false } = {}) {
  if (!force) {
    const existing = await db.collection("materials").limit(1).get();
    if (!existing.empty) return 0;
  }
  const writes = plan();
  // Firestore batches hold at most 500 writes.
  for (let i = 0; i < writes.length; i += 400) {
    const batch = db.batch();
    for (const [collection, id, data] of writes.slice(i, i + 400)) {
      batch.set(db.collection(collection).doc(id), { ...data, seededAt: new Date() });
    }
    await batch.commit();
  }
  return writes.length;
}

async function main(argv) {
  const project = argv[argv.indexOf("--project") + 1];
  if (!argv.includes("--project") || !project) {
    console.error("Usage: node scripts/seed.mjs --project <id> [--force]");
    process.exit(2);
  }
  const { initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const db = getFirestore(initializeApp({ projectId: project }));
  const target = process.env.FIRESTORE_EMULATOR_HOST ? `emulator ${process.env.FIRESTORE_EMULATOR_HOST}` : project;
  const written = await seed(db, { force: argv.includes("--force") });
  console.log(written ? `Wrote ${written} documents to ${target}.` : `Catalogue already present in ${target}; nothing written.`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(process.argv.slice(2));
}
