// Optional AI assistance: provider credentials belong exclusively on the server.
const ENDPOINT = "/api/recycling-advice";
const REQUEST_TIMEOUT_MS = 15_000;

export async function callGemini(prompt) {
  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 8000) {
    throw new Error("Invalid recycling advice request.");
  }
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ prompt }),
      credentials: "same-origin",
      signal: controller.signal,
    });
    if (!response.ok || !response.headers.get("content-type")?.includes("application/json")) {
      throw new Error("AI advice unavailable.");
    }
    const data = await response.json();
    if (typeof data.text !== "string" || !data.text.trim()) {
      throw new Error("AI advice unavailable.");
    }
    return data.text;
  } finally {
    clearTimeout(timeoutId);
  }
}
