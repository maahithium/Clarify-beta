import test from "node:test";
import assert from "node:assert/strict";
import { buildTip, createAdvice } from "./advice.mjs";

const input = { type: "tip", product: "Example bottle", components: [{ name: "Bottle", material: "PET", status: "RECYCLABLE" }] };
const mock = async () => ({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "Check your council's guidance." }] } }] }) });

test("validates structured input and rejects arbitrary prompts", () => {
  assert.match(buildTip(input), /Example bottle/);
  assert.equal(buildTip({ prompt: "arbitrary" }), null);
  assert.equal(buildTip({ ...input, components: Array(13).fill(input.components[0]) }), null);
  assert.equal(buildTip({ ...input, components: [{ ...input.components[0], status: "invalid" }] }), null);
});
test("fails closed without server configuration", async () => {
  assert.equal((await createAdvice({})(input)).status, 503);
});
test("enforces call budget and never guesses barcode identity", async () => {
  const advise = createAdvice({ key: "test-placeholder", model: "gemini-test", fetchImpl: mock, maxCalls: 1 });
  assert.deepEqual(await advise({ type: "barcode", barcode: "12345678" }), { status: 200, text: '{"name":null}' });
  assert.equal((await advise(input)).status, 200);
  assert.equal((await advise(input)).status, 429);
});
test("provider errors do not expose provider details", async () => {
  const advise = createAdvice({ key: "test-placeholder", model: "gemini-test", fetchImpl: async () => { throw Error("sensitive"); } });
  assert.deepEqual(await advise(input), { status: 502 });
});
test("credential is in server request header and not the URL", async () => {
  const advise = createAdvice({ key: "test-placeholder", model: "gemini-test", fetchImpl: async (url, opts) => {
    assert.equal(url.includes("test-placeholder"), false);
    assert.equal(opts.headers["x-goog-api-key"], "test-placeholder");
    return mock();
  } });
  assert.equal((await advise(input)).status, 200);
});
