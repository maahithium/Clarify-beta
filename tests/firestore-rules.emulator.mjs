// Security-rules tests for firestore.rules. Run inside the Firestore emulator:
//   npm run test:rules
import { after, before, beforeEach, describe, test } from "node:test";
import { readFileSync } from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";

const ADMIN_EMAIL = "admin@example.com";
let env;

const anon = () => env.unauthenticatedContext().firestore();
const user = () => env.authenticatedContext("user-1", { email: "user@example.com", email_verified: true }).firestore();
const admin = (verified = true) =>
  env.authenticatedContext("admin-1", { email: ADMIN_EMAIL, email_verified: verified }).firestore();

const submission = (overrides = {}) => ({
  name: "Oat milk 1L",
  brand: "Example",
  category: "Food & Drink",
  barcode: "5012345678900",
  status: "pending",
  submittedAt: Timestamp.now(),
  ...overrides,
});

before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-clarify-rules",
    firestore: { rules: readFileSync("firestore.rules", "utf8") },
  });
});

after(async () => env?.cleanup());

beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, "admins", ADMIN_EMAIL), { role: "admin" });
    await setDoc(doc(db, "products", "p1"), { name: "Milk", nameLower: "milk" });
    await setDoc(doc(db, "materials", "pet-plastic"), { name: "PET Plastic" });
    await setDoc(doc(db, "product_submissions", "s1"), submission());
    await setDoc(doc(db, "flags", "f1"), { productId: "p1", reason: "Wrong lid", submittedAt: Timestamp.now() });
    await setDoc(doc(db, "serverAiQuota", "global-2026-12-16"), { count: 3 });
  });
});

describe("public catalogue", () => {
  test("anyone can read catalogue collections", async () => {
    await assertSucceeds(getDoc(doc(anon(), "products", "p1")));
    await assertSucceeds(getDoc(doc(anon(), "materials", "pet-plastic")));
    await assertSucceeds(getDocs(collection(anon(), "recycling_rules")));
    await assertSucceeds(getDocs(query(collection(anon(), "packaging_components"), where("productId", "==", "p1"))));
    await assertSucceeds(getDoc(doc(anon(), "barcodes", "5012345678900")));
  });

  test("only a verified admin can change the catalogue", async () => {
    await assertFails(setDoc(doc(anon(), "products", "p2"), { name: "x" }));
    await assertFails(setDoc(doc(user(), "products", "p2"), { name: "x" }));
    await assertFails(setDoc(doc(admin(false), "products", "p2"), { name: "x" }));
    await assertSucceeds(setDoc(doc(admin(), "products", "p2"), { name: "x" }));
    await assertFails(deleteDoc(doc(user(), "materials", "pet-plastic")));
    await assertSucceeds(addDoc(collection(admin(), "recycling_rules"), { materialSlug: "pet-plastic" }));
  });
});

describe("product submissions", () => {
  test("anyone can submit the exact shape the app sends", async () => {
    await assertSucceeds(addDoc(collection(anon(), "product_submissions"), submission()));
    await assertSucceeds(addDoc(collection(anon(), "product_submissions"), submission({ brand: "", barcode: "" })));
  });

  for (const [label, data] of [
    ["an extra field", submission({ admin: true })],
    ["a missing field", Object.fromEntries(Object.entries(submission()).filter(([key]) => key !== "brand"))],
    ["a pre-approved status", submission({ status: "approved" })],
    ["an empty name", submission({ name: "" })],
    ["a 201-character name", submission({ name: "x".repeat(201) })],
    ["a non-numeric barcode", submission({ barcode: "<script>" })],
    ["a backdated timestamp", submission({ submittedAt: Timestamp.fromMillis(Date.now() - 3_600_000) })],
    ["a string timestamp", submission({ submittedAt: "2026-12-16" })],
  ]) {
    test(`rejects a submission with ${label}`, async () => {
      await assertFails(addDoc(collection(anon(), "product_submissions"), data));
    });
  }

  test("only admins can read submissions", async () => {
    await assertFails(getDoc(doc(anon(), "product_submissions", "s1")));
    await assertFails(getDocs(collection(user(), "product_submissions")));
    await assertSucceeds(getDocs(query(collection(admin(), "product_submissions"), where("status", "==", "pending"))));
  });

  test("admins can approve or reject but not rewrite a submission", async () => {
    await assertFails(updateDoc(doc(user(), "product_submissions", "s1"), { status: "approved" }));
    await assertFails(updateDoc(doc(admin(), "product_submissions", "s1"), { name: "Changed" }));
    await assertFails(updateDoc(doc(admin(), "product_submissions", "s1"), { status: "deleted" }));
    await assertSucceeds(
      updateDoc(doc(admin(), "product_submissions", "s1"), { status: "approved", approvedAt: new Date() }),
    );
    // Once reviewed, it cannot be reviewed again.
    await assertFails(
      updateDoc(doc(admin(), "product_submissions", "s1"), { status: "rejected", rejectedAt: new Date() }),
    );
  });
});

describe("flags", () => {
  test("anyone can flag a product with a reason", async () => {
    await assertSucceeds(
      addDoc(collection(anon(), "flags"), { productId: "p1", reason: "Lid is not recyclable", submittedAt: Timestamp.now() }),
    );
    await assertFails(addDoc(collection(anon(), "flags"), { productId: "p1", reason: "", submittedAt: Timestamp.now() }));
    await assertFails(
      addDoc(collection(anon(), "flags"), { productId: "p1", reason: "x", submittedAt: Timestamp.now(), extra: 1 }),
    );
  });

  test("flags are private and immutable", async () => {
    await assertFails(getDoc(doc(user(), "flags", "f1")));
    await assertSucceeds(getDoc(doc(admin(), "flags", "f1")));
    await assertFails(updateDoc(doc(admin(), "flags", "f1"), { reason: "edited" }));
  });
});

describe("access control state", () => {
  test("users can only check their own admin status", async () => {
    await assertSucceeds(getDoc(doc(admin(), "admins", ADMIN_EMAIL)));
    await assertSucceeds(getDoc(doc(user(), "admins", "user@example.com"))); // exists() == false
    await assertFails(getDoc(doc(user(), "admins", ADMIN_EMAIL)));
    await assertFails(getDoc(doc(anon(), "admins", ADMIN_EMAIL)));
    await assertFails(getDocs(collection(admin(), "admins")));
  });

  test("nobody can grant admin rights from a client", async () => {
    await assertFails(setDoc(doc(user(), "admins", "user@example.com"), { role: "admin" }));
    await assertFails(setDoc(doc(admin(), "admins", "friend@example.com"), { role: "admin" }));
  });

  test("AI quota counters are server-only", async () => {
    await assertFails(getDoc(doc(admin(), "serverAiQuota", "global-2026-12-16")));
    await assertFails(setDoc(doc(user(), "serverAiQuota", "global-2026-12-16"), { count: 0 }));
  });

  test("unknown collections are denied", async () => {
    await assertFails(setDoc(doc(admin(), "anything", "x"), { a: 1 }));
    await assertFails(getDoc(doc(anon(), "users", "user-1")));
  });
});
