// Vercel Node.js function. Disabled unless all server-only configuration is supplied.
// Do not use a VITE_ prefix for these variables.
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { createHash } from "node:crypto";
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
    reserve: uid => {
      const day = new Date().toISOString().slice(0,10);
      const digest = createHash("sha256").update(uid).digest("hex");
      const global = db.collection("serverAiQuota").doc("global-" + day);
      const user = db.collection("serverAiQuota").doc("user-" + day + "-" + digest);
      return db.runTransaction(async tx => {
        const [g,u] = await Promise.all([tx.get(global),tx.get(user)]);
        const gc = g.exists ? g.get("count") : 0;
        const uc = u.exists ? u.get("count") : 0;
        if (!Number.isSafeInteger(gc) || !Number.isSafeInteger(uc) || gc < 0 || uc < 0) return false;
        if (gc >= 30 || uc >= 5) return false;
        tx.set(global,{count:gc+1,day});
        tx.set(user,{count:uc+1,day});
        return true;
      });
    },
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
