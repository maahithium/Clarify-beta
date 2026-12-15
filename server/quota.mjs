import { createHash } from "node:crypto";

// All requests consume both counters in one Firestore transaction before inference.
export async function reserveQuota(db, uid, { now = new Date(), globalLimit = 30, userLimit = 5 } = {}) {
  if (typeof uid !== "string" || !uid || !Number.isFinite(now.getTime())) throw Error("Invalid quota request");
  const day = now.toISOString().slice(0,10);
  const digest = createHash("sha256").update(uid).digest("hex");
  const global = db.collection("serverAiQuota").doc("global-" + day);
  const user = db.collection("serverAiQuota").doc("user-" + day + "-" + digest);
  return db.runTransaction(async tx => {
    const [g,u] = await Promise.all([tx.get(global),tx.get(user)]);
    const gc = g.exists ? g.get("count") : 0;
    const uc = u.exists ? u.get("count") : 0;
    if (!Number.isSafeInteger(gc) || !Number.isSafeInteger(uc) || gc < 0 || uc < 0) return false;
    if (gc >= globalLimit || uc >= userLimit) return false;
    tx.set(global,{count:gc+1,day});
    tx.set(user,{count:uc+1,day});
    return true;
  }, {maxAttempts: 10});
}
