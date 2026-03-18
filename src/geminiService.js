const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || "";

const ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

/** Timeout in milliseconds for Gemini API requests. */
const REQUEST_TIMEOUT_MS = 15_000;

/**
 * Call the Gemini 2.0 Flash API with a text prompt.
 * @param {string} prompt
 * @returns {Promise<string>} The text response from the model.
 */
export async function callGemini(prompt) {
  if (!API_KEY) {
    throw new Error("Gemini API key not configured.");
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      throw new Error(`Gemini API error ${response.status}: ${errText}`);
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;

    if (!text) {
      throw new Error("No text in Gemini response.");
    }

    return text;
  } finally {
    clearTimeout(timeoutId);
  }
}
