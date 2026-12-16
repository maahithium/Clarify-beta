// Vercel Node.js function. Disabled unless all server-only configuration is supplied.
// Do not use a VITE_ prefix for these variables.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { reserveQuota } from "../server/quota.mjs";
import { createAdvice } from "../server/advice.mjs";
import { handleAdvice } from "../server/gateway.mjs";

const CONFIG = process.env;
function configured() {
  return CONFIG.ENABLE_HOSTED_AI === "true" && CONFIG.AI_ORIGIN &&
    CONFIG.AI_FIREBASE_SERVICE_ACCOUNT && CONFIG.AI_ALLOWED_UIDS &&
    CONFIG.GEMINI_API_KEY && /^gemini-[a-z0-9.-]+$/.test(CONFIG.GEMINI_MODEL || "");
}
function dependencies() {
  const account = JSON.parse(CONFIG.AI_FIREBASE_SERVICE_ACCOUNT);
  if (!account.project_id) throw new Error("Invalid configuration");
  const app = getApps().find(a => a.name === "clarify-advice") ||
    initializeApp({ credential: cert(account), projectId: account.project_id }, "clarify-advice");
  const db = getFirestore(app);
  const allowedUids = new Set(CONFIG.AI_ALLOWED_UIDS.split(",").map(x => x.trim()).filter(Boolean));
  return {
    enabled: true,
    origin: CONFIG.AI_ORIGIN,
    allowedUids,
    verify: token => getAuth(app).verifyIdToken(token, true),
    // Reserve both counters atomically before making a provider call.
    // Failed provider calls consume the reservation. No process-local reset can restore it.
    reserve: uid => reserveQuota(db, uid),
    advise: createAdvice({key:CONFIG.GEMINI_API_KEY,model:CONFIG.GEMINI_MODEL,maxCalls:1}),
  };
}
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  res.setHeader("Content-Type","application/json");
  const send = (status,data) => res.status(status).json(data);
  if (!configured()) return send(503,{error:"AI advice unavailable."});
  if (req.method !== "POST") return send(405,{error:"Method not allowed."});
  if (Number(req.headers["content-length"]) > 8192) return send(413,{error:"Request too large."});
  try {
    let body;
    if (typeof req.body === "string") body = req.body;
    else if (Buffer.isBuffer(req.body)) body = req.body.toString("utf8");
    else if (req.body && typeof req.body === "object") body = JSON.stringify(req.body);
    else {
      const chunks = []; let size = 0;
      for await (const chunk of req) {
        size += Buffer.byteLength(chunk);
        if (size > 8192) return send(413,{error:"Request too large."});
        chunks.push(Buffer.from(chunk));
      }
      body = Buffer.concat(chunks).toString("utf8");
    }
    const result = await handleAdvice({method:req.method,origin:req.headers.origin,contentType:req.headers["content-type"],authorization:req.headers.authorization,body},dependencies());
    return send(result.status,result.data);
  } catch { return send(503,{error:"AI advice unavailable."}); }
}
