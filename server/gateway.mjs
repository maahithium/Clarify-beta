// Transport-independent request checks. A live provider is never called before auth and a durable reservation.
import { buildTip } from "./advice.mjs";

const json = (status, data) => ({ status, data });
export async function handleAdvice(request, deps) {
  if (!deps.enabled) return json(503, {error: "AI advice unavailable."});
  if (request.method !== "POST") return json(405, {error: "Method not allowed."});
  if (!deps.origin || request.origin !== deps.origin) return json(403, {error: "Request origin rejected."});
  if (!/^application\/json(?:\s*;|$)/i.test(request.contentType || "")) return json(415, {error: "Expected JSON."});
  if (typeof request.body !== "string" || Buffer.byteLength(request.body, "utf8") > 8192) return json(413, {error: "Request too large."});
  let input;
  try { input = JSON.parse(request.body); } catch { return json(400,{error: "Invalid request."}); }
  if (!buildTip(input)) return json(400, {error: "Invalid request."});
  const token = /^Bearer ([A-Za-z0-9_.-]{1,8192})$/.exec(request.authorization || "")?.[1];
  if (!token) return json(401, {error: "Sign in required."});
  let identity;
  try { identity = await deps.verify(token); } catch { return json(401, {error: "Sign in required."}); }
  if (typeof identity?.uid !== "string" || !identity.uid || identity.email_verified !== true ||
      !deps.allowedUids.has(identity.uid)) return json(403, {error: "AI advice is not enabled for this account."});
  try {
    if (!(await deps.reserve(identity.uid))) return json(429, {error: "Daily request limit reached."});
  } catch { return json(503, {error: "AI advice unavailable."}); }
  try {
    const result = await deps.advise(input);
    if (result.status !== 200 || typeof result.text !== "string" || !result.text.trim() || result.text.length > 1200) {
      return json(result.status === 429 ? 429 : 502, {error: "AI advice unavailable."});
    }
    return json(200, {text: result.text});
  } catch { return json(502, {error: "AI advice unavailable."}); }
}
