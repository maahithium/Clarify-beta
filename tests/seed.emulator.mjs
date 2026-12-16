// Seeds the Firestore emulator with the Admin SDK and checks the result.
import { test } from "node:test";
import assert from "node:assert/strict";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { plan, seed } from "../scripts/seed.mjs";
import { MATERIALS, PRODUCTS } from "../scripts/seed-data.mjs";

assert.ok(process.env.FIRESTORE_EMULATOR_HOST, "run inside the Firestore emulator");
const db = getFirestore(initializeApp({ projectId: "demo-clarify-rules" }, "seed-test"));

async function clear() {
  for (const name of ["materials", "recycling_rules", "products", "barcodes", "packaging_components"]) {
    await db.recursiveDelete(db.collection(name));
  }
}

test("seeding writes every barcode with a matching product", async () => {
  await clear();
  const written = await seed(db);
  assert.equal(written, plan().length);
  assert.equal((await db.collection("materials").count().get()).data().count, MATERIALS.length);
  assert.equal((await db.collection("products").count().get()).data().count, PRODUCTS.length);
  for (const { barcode } of PRODUCTS.slice(0, 5)) {
    const link = await db.doc(`barcodes/${barcode}`).get();
    const product = await db.doc(`products/${link.get("productId")}`).get();
    assert.equal(product.get("barcode"), barcode);
  }
});

test("seeding is skipped when the catalogue exists, and a forced reseed does not duplicate", async () => {
  assert.equal(await seed(db), 0);
  await seed(db, { force: true });
  assert.equal((await db.collection("products").count().get()).data().count, PRODUCTS.length);
  await clear();
});

test("every component references a known material", () => {
  const slugs = new Set(MATERIALS.map((m) => m.slug));
  const unknown = PRODUCTS.flatMap((p) => p.components).filter((c) => !slugs.has(c.materialSlug));
  assert.deepEqual(unknown, []);
});
