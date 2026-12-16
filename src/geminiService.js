import { auth } from "./firebase.js";
// Optional local-only AI assistance. No provider key in the browser.
export async function callGemini(input) {
  if (input?.type === "barcode") return JSON.stringify({ name: null });
  if (input?.type !== "tip") throw new Error("Invalid advice request.");
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  if (import.meta.env.PROD) {
    const user = auth.currentUser;
    if (!user) throw new Error("Sign in for optional AI advice.");
    headers.Authorization = "Bearer " + await user.getIdToken();
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch("/api/recycling-advice", {
      method: "POST",
      headers,
      body: JSON.stringify(input),
      credentials: "same-origin",
      signal: controller.signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) throw new Error("AI advice unavailable.");
    const data = await response.json();
    if (typeof data.text !== "string" || !data.text.trim()) throw new Error("AI advice unavailable.");
    return data.text;
  } finally { clearTimeout(timeoutId); }
}
