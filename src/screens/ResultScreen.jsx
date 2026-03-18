import { useState, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { callGemini } from "../geminiService";
import Header from "../components/Header";
import StatusChip from "../components/StatusChip";
import ComponentCard from "../components/ComponentCard";
import Toast from "../components/Toast";

/* ─── localStorage helpers ──────────────────────────────────────────────────── */
function safeLS(fn, fallback = null) {
  try { return fn(); } catch { return fallback; }
}

const SUBMISSION_COOLDOWN_MS = 60_000; // 1 minute between community submissions
// "clarify_last_submit" is intentionally shared with HomeScreen so the
// cooldown applies across both product submission entry points.

function saveRecent(item) {
  const list = safeLS(() => JSON.parse(localStorage.getItem("clarify_recent") || "[]"), []);
  const filtered = list.filter((x) => x.productId !== item.productId);
  const next = [item, ...filtered].slice(0, 5);
  safeLS(() => localStorage.setItem("clarify_recent", JSON.stringify(next)));
}

/* ─── Postcode modal ────────────────────────────────────────────────────────── */
const UK_POSTCODE_RE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/i;

function PostcodeModal({ current, onSave, onClose }) {
  const [value, setValue] = useState(current || "");
  const [error, setError] = useState(null);

  function handleSave() {
    const trimmed = value.trim();
    if (trimmed && !UK_POSTCODE_RE.test(trimmed)) {
      setError("Please enter a valid UK postcode (e.g. SW1A 1AA).");
      return;
    }
    onSave(trimmed);
    onClose();
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: "white", borderRadius: 16, padding: 24, width: "100%", maxWidth: 400 }}>
        <h2 style={{ margin: "0 0 8px", fontSize: 18, fontWeight: 700, color: "#111827" }}>
          Your location
        </h2>
        <p style={{ fontSize: 14, color: "#6B7280", margin: "0 0 16px" }}>
          Enter your postcode to get guidance tailored to your local council.
        </p>
        <input
          className="input-base"
          placeholder="e.g. SW1A 1AA"
          value={value}
          onChange={(e) => { setValue(e.target.value.toUpperCase()); setError(null); }}
          maxLength={8}
          style={{ marginBottom: error ? 4 : 12 }}
        />
        {error && (
          <p style={{ color: "#B91C1C", fontSize: 12, margin: "0 0 8px" }}>{error}</p>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className="btn-primary"
            onClick={handleSave}
            style={{ flex: 1 }}
          >
            Save
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 1, background: "none", border: "1.5px solid #E5E7EB",
              borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: 500, color: "#6B7280",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Flag modal ─────────────────────────────────────────────────────────────── */
function FlagModal({ productId, onClose }) {
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();

    const lastSubmit = safeLS(() => parseInt(localStorage.getItem("clarify_last_flag") || "0", 10), 0);
    if (Date.now() - lastSubmit < SUBMISSION_COOLDOWN_MS) {
      setError("Please wait a minute before reporting again.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, "flags"), {
        productId,
        reason,
        submittedAt: new Date(),
      });
      safeLS(() => localStorage.setItem("clarify_last_flag", String(Date.now())));
      setDone(true);
    } catch {
      setError("Could not send report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: "white", borderRadius: 16, padding: 24, width: "100%", maxWidth: 420 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#111827" }}>
            Report an issue
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#6B7280", lineHeight: 1, padding: 4 }}
          >
            ×
          </button>
        </div>
        {done ? (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <p style={{ color: "#2D7A3A", fontWeight: 600 }}>Thanks for the feedback!</p>
            <button type="button" className="btn-primary" onClick={onClose} style={{ marginTop: 12 }}>Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <textarea
              className="input-base"
              rows={4}
              maxLength={500}
              placeholder="Describe what's wrong…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              style={{ marginBottom: error ? 4 : 12, resize: "vertical" }}
            />
            {error && (
              <p style={{ color: "#B91C1C", fontSize: 12, margin: "0 0 8px" }}>{error}</p>
            )}
            <button
              type="submit"
              className="btn-primary"
              style={{ width: "100%" }}
              disabled={submitting || !reason.trim()}
            >
              {submitting ? "Sending…" : "Send report"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/* ─── Submission modal ───────────────────────────────────────────────────────── */
function SubmissionModal({ barcode, onClose }) {
  const [form, setForm] = useState({
    name: "", brand: "",
    category: "Food & Drink",
    barcode: barcode || "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  const CATS = ["Food & Drink","Household Cleaning","Personal Care","Health & Beauty","Pet Food","DIY & Garden","Other"];

  async function handleSubmit(e) {
    e.preventDefault();

    const lastSubmit = safeLS(() => parseInt(localStorage.getItem("clarify_last_submit") || "0", 10), 0);
    if (Date.now() - lastSubmit < SUBMISSION_COOLDOWN_MS) {
      setError("Please wait a minute before submitting again.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, "product_submissions"), {
        ...form, status: "pending", submittedAt: new Date(),
      });
      safeLS(() => localStorage.setItem("clarify_last_submit", String(Date.now())));
      setDone(true);
    } catch {
      setError("Could not submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)",
        zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: "white", borderRadius: 16, padding: 24, width: "100%", maxWidth: 480 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#111827" }}>Submit a product</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{ background: "none", border: "none", cursor: "pointer", fontSize: 20, color: "#6B7280", lineHeight: 1, padding: 4 }}
          >×</button>
        </div>
        {done ? (
          <div style={{ textAlign: "center", padding: "16px 0" }}>
            <p style={{ color: "#2D7A3A", fontWeight: 600, marginBottom: 12 }}>Thanks! We'll review it soon.</p>
            <button type="button" className="btn-primary" onClick={onClose}>Close</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[["name","Product name *",true,200],["brand","Brand",false,100],["barcode","Barcode",false,20]].map(([k,label,req,max]) => (
                <label key={k} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>{label}</span>
                  <input
                    className="input-base"
                    required={req}
                    maxLength={max}
                    value={form[k]}
                    onChange={(e) => setForm({...form,[k]: k === "barcode" ? e.target.value.replace(/[^0-9]/g, "") : e.target.value})}
                    inputMode={k === "barcode" ? "numeric" : undefined}
                  />
                </label>
              ))}
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>Category</span>
                <select className="input-base" value={form.category} onChange={(e) => setForm({...form,category:e.target.value})}>
                  {CATS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
              {error && (
                <p style={{ color: "#B91C1C", fontSize: 13, margin: 0 }}>{error}</p>
              )}
              <button type="submit" className="btn-primary" style={{ width: "100%" }} disabled={submitting}>
                {submitting ? "Submitting…" : "Submit"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ─── Category colour helper ─────────────────────────────────────────────────── */
const CAT_COLOURS = ["#1A7A6E","#2D7A3A","#475569","#0369A1","#7C3AED","#B45309"];
function categoryColour(cat) {
  if (!cat) return CAT_COLOURS[0];
  let h = 0;
  for (let i = 0; i < cat.length; i++) h = (h * 31 + cat.charCodeAt(i)) & 0xFFFFFF;
  return CAT_COLOURS[Math.abs(h) % CAT_COLOURS.length];
}

/* ─── ResultScreen ───────────────────────────────────────────────────────────── */
export default function ResultScreen() {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isNotFound = productId === "not-found";
  const isAiSuggestion = productId === "ai-suggestion";
  const barcode = searchParams.get("barcode");

  const [product, setProduct] = useState(null);
  const [components, setComponents] = useState([]); // [{name,materialSlug,materialName,status,prepNote,confidence,sortOrder}]
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [postcode, setPostcode] = useState(
    safeLS(() => localStorage.getItem("clarify_postcode"), null)
  );
  const [showPostcodeModal, setShowPostcodeModal] = useState(false);
  const [showFlagModal, setShowFlagModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [toast, setToast] = useState(null); // { message: string, type?: "success"|"error" }
  const [geminiHint, setGeminiHint] = useState(null);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [isAiBanner, setIsAiBanner] = useState(false);

  /* ── Load product ───────────────────────────────────────────────────────── */
  useEffect(() => {
    if (isNotFound) { setLoading(false); return; }

    if (isAiSuggestion) {
      const stored = safeLS(() => JSON.parse(sessionStorage.getItem("clarify_ai_product") || "null"));
      if (stored) {
        setProduct(stored);
        setComponents(stored.components || []);
        setIsAiBanner(true);
      } else {
        setError("AI suggestion expired.");
      }
      setLoading(false);
      return;
    }

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const productSnap = await getDoc(doc(db, "products", productId));
        if (!productSnap.exists()) {
          setLoading(false);
          navigate("/result/not-found");
          return;
        }
        const productData = { id: productSnap.id, ...productSnap.data() };
        setProduct(productData);

        // Load packaging components
        const compSnap = await getDocs(
          query(collection(db, "packaging_components"), where("productId", "==", productId))
        );
        const comps = compSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Load recycling rules (by region)
        const regionCode = postcode
          ? postcode.replace(/\s/g, "").slice(0, 2).toUpperCase()
          : "GB";

        const enriched = await Promise.all(
          comps.map(async (comp) => {
            // Try region-specific rule first, fall back to GB
            let ruleData = null;
            try {
              const ruleSnap = await getDocs(
                query(
                  collection(db, "recycling_rules"),
                  where("materialSlug", "==", comp.materialSlug),
                  where("regionCode", "==", regionCode)
                )
              );
              if (!ruleSnap.empty) {
                ruleData = ruleSnap.docs[0].data();
              } else if (regionCode !== "GB") {
                const gbSnap = await getDocs(
                  query(
                    collection(db, "recycling_rules"),
                    where("materialSlug", "==", comp.materialSlug),
                    where("regionCode", "==", "GB")
                  )
                );
                if (!gbSnap.empty) ruleData = gbSnap.docs[0].data();
              }
            } catch {/* ignore */}

            // Load material name
            let materialName = comp.materialSlug;
            try {
              const matSnap = await getDoc(doc(db, "materials", comp.materialSlug));
              if (matSnap.exists()) materialName = matSnap.data().name;
            } catch {/* ignore */}

            return {
              ...comp,
              materialName,
              status: ruleData?.status || "GENERAL_WASTE",
              confidence: ruleData?.confidence ?? null,
              notes: ruleData?.notes || null,
            };
          })
        );

        enriched.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
        setComponents(enriched);

        // Save to recent
        saveRecent({
          productId,
          name: productData.name,
          category: productData.category,
          statuses: enriched.map((c) => c.status),
        });
      } catch {
        setError("Could not load product data. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, postcode]);

  /* ── Gemini hint ────────────────────────────────────────────────────────── */
  useEffect(() => {
    if (!product || components.length === 0 || isAiBanner) return;
    const timer = setTimeout(async () => {
      setGeminiLoading(true);
      try {
        const summary = components
          .map((c) => `${c.name} (${c.materialName}): ${c.status}`)
          .join(", ");
        const hint = await callGemini(
          `Give a single helpful recycling tip (max 2 sentences, plain text, no markdown) for a product called "${product.name}" whose packaging includes: ${summary}. Focus on the most impactful action the user can take.`
        );
        setGeminiHint(hint.trim());
      } catch {
        // Silent fail
      } finally {
        setGeminiLoading(false);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [product, components, isAiBanner]);

  /* ── AI barcode suggestion (not-found) ──────────────────────────────────── */
  useEffect(() => {
    if (!isNotFound || !barcode) return;
    setAiLoading(true);
    callGemini(
      `A user scanned barcode ${barcode}. Based on common UK products, what product might this barcode belong to? Respond with ONLY a JSON object in this exact format, nothing else: {"name": "product name", "brand": "brand name", "category": "category", "confidence": "low|medium|high"} If you genuinely do not know, return: {"name": null}`
    )
      .then((text) => {
        try {
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (!jsonMatch) return;
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.name && (parsed.confidence === "medium" || parsed.confidence === "high")) {
            setAiSuggestion(parsed);
          }
        } catch {/* ignore */}
      })
      .catch(() => {/* silent */})
      .finally(() => setAiLoading(false));
  }, [isNotFound, barcode]);

  function handleViewAiSuggestion() {
    if (!aiSuggestion) return;
    safeLS(() =>
      sessionStorage.setItem(
        "clarify_ai_product",
        JSON.stringify({
          id: "ai-suggestion",
          name: aiSuggestion.name,
          brand: aiSuggestion.brand,
          category: aiSuggestion.category,
          components: [],
          isAiGenerated: true,
        })
      )
    );
    navigate("/result/ai-suggestion");
  }

  function handleShare() {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        setToast({ message: "Link copied!" });
      }).catch(() => {
        setToast({ message: "Could not copy link.", type: "error" });
      });
    } else {
      setToast({ message: "Could not copy link.", type: "error" });
    }
  }

  function handleSavePostcode(val) {
    setPostcode(val || null);
    safeLS(() =>
      val
        ? localStorage.setItem("clarify_postcode", val)
        : localStorage.removeItem("clarify_postcode")
    );
  }

  /* ── Stats ──────────────────────────────────────────────────────────────── */
  const recyclableCount = components.filter((c) => c.status === "RECYCLABLE").length;
  const generalCount = components.filter((c) => c.status === "GENERAL_WASTE").length;
  const checkCount = components.filter((c) => c.status === "CHECK_LOCALLY").length;
  const hasLowConfidence = components.some(
    (c) => c.confidence !== null && c.confidence < 0.6
  );

  /* ═══════════════════════════════════════════════════════════════════════════
     NOT FOUND STATE
  ═══════════════════════════════════════════════════════════════════════════ */
  if (isNotFound) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header showBack />
        <main
          style={{
            flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", padding: "40px 24px", textAlign: "center",
          }}
        >
          {/* Barcode + question mark SVG */}
          <div
            style={{
              width: 120, height: 80, background: "#E6F4F2", borderRadius: 12,
              display: "flex", alignItems: "center", justifyContent: "center",
              marginBottom: 24,
            }}
          >
            <svg width="80" height="52" viewBox="0 0 80 52" fill="none">
              <rect x="4"  y="4" width="4" height="44" rx="1" fill="#1A7A6E" />
              <rect x="12" y="4" width="2" height="44" rx="0.5" fill="#1A7A6E" />
              <rect x="18" y="4" width="4" height="44" rx="0.5" fill="#1A7A6E" />
              <rect x="26" y="4" width="2" height="44" rx="0.5" fill="#1A7A6E" />
              <rect x="32" y="4" width="3" height="44" rx="0.5" fill="#1A7A6E" />
              <text x="48" y="34" fontSize="20" fontWeight="700" fill="#1A7A6E" textAnchor="middle">?</text>
            </svg>
          </div>

          <h1 style={{ fontSize: 24, fontWeight: 700, color: "#111827", margin: "0 0 12px" }}>
            We don't have this one yet
          </h1>
          <p style={{ fontSize: 15, color: "#6B7280", margin: "0 0 8px", maxWidth: 340, lineHeight: 1.6 }}>
            {barcode ? `Barcode ${barcode} isn't in our database. ` : ""}
            Help us grow the database so everyone can recycle better.
          </p>

          {/* AI suggestion */}
          {aiLoading && (
            <div style={{ margin: "20px 0", display: "flex", alignItems: "center", gap: 8, color: "#6B7280", fontSize: 14 }}>
              <div style={{ width: 16, height: 16, border: "2px solid #E5E7EB", borderTopColor: "#1A7A6E", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              Checking AI…
            </div>
          )}

          {aiSuggestion && (
            <div
              style={{
                background: "#E6F4F2", border: "1px solid #A8D8D2", borderRadius: 12,
                padding: "14px 18px", margin: "16px 0", maxWidth: 360, textAlign: "left",
              }}
            >
              <p style={{ fontSize: 13, color: "#1A7A6E", fontWeight: 600, margin: "0 0 4px" }}>
                ✦ AI suggestion
              </p>
              <p style={{ fontSize: 14, color: "#111827", margin: "0 0 10px" }}>
                Could this be <strong>{aiSuggestion.name}</strong>
                {aiSuggestion.brand ? ` by ${aiSuggestion.brand}` : ""}?
              </p>
              <button
                onClick={handleViewAiSuggestion}
                style={{
                  background: "none", border: "none", color: "#1A7A6E",
                  fontWeight: 600, fontSize: 14, cursor: "pointer", padding: 0,
                  textDecoration: "underline",
                }}
              >
                View result →
              </button>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8, width: "100%", maxWidth: 280 }}>
            <button
              className="btn-primary"
              style={{ width: "100%" }}
              onClick={() => setShowSubmitModal(true)}
            >
              Submit this product
            </button>
            <button
              onClick={() => navigate("/")}
              style={{
                background: "none", border: "none", color: "#1A7A6E",
                fontSize: 14, cursor: "pointer", fontWeight: 500, padding: "8px 0",
                textDecoration: "underline",
              }}
            >
              Search instead
            </button>
          </div>
        </main>

        {showSubmitModal && (
          <SubmissionModal barcode={barcode} onClose={() => setShowSubmitModal(false)} />
        )}
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     LOADING
  ═══════════════════════════════════════════════════════════════════════════ */
  if (loading) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header showBack />
        <main style={{ flex: 1, maxWidth: 680, width: "100%", margin: "0 auto", padding: "24px 16px" }}>
          <div style={{ display: "flex", gap: 16, marginBottom: 24, alignItems: "flex-start" }}>
            <div className="skeleton" style={{ width: 80, height: 80, borderRadius: 12, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
              <div className="skeleton" style={{ height: 24, width: "70%", marginBottom: 8 }} />
              <div className="skeleton" style={{ height: 16, width: "40%" }} />
            </div>
          </div>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 80, borderRadius: 12, marginBottom: 12 }} />
          ))}
        </main>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     ERROR
  ═══════════════════════════════════════════════════════════════════════════ */
  if (error) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header showBack />
        <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32 }}>
          <p style={{ color: "#B91C1C", marginBottom: 16 }}>{error}</p>
          <button className="btn-primary" onClick={() => navigate(-1)}>Go back</button>
        </main>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     FOUND STATE
  ═══════════════════════════════════════════════════════════════════════════ */
  const imgColour = categoryColour(product?.category);

  return (
    <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
      <Header showBack />

      {/* AI suggestion banner */}
      {isAiBanner && (
        <div
          style={{
            background: "#FEF3C7", borderBottom: "1px solid #FDE68A",
            padding: "10px 16px", textAlign: "center",
            fontSize: 13, color: "#92400E",
          }}
        >
          ✦ This is an AI suggestion — not verified data. Results may be inaccurate.
        </div>
      )}

      <main style={{ flex: 1, maxWidth: 680, width: "100%", margin: "0 auto", padding: "24px 16px 48px" }}>

        {/* Product header */}
        <div style={{ display: "flex", gap: 16, marginBottom: 24, alignItems: "flex-start" }}>
          {/* Image / placeholder */}
          {product?.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              style={{ width: 80, height: 80, objectFit: "cover", borderRadius: 12, flexShrink: 0 }}
            />
          ) : (
            <div
              style={{
                width: 80, height: 80, borderRadius: 12, flexShrink: 0,
                background: imgColour,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <span style={{ color: "white", fontSize: 28, fontWeight: 700 }}>
                {(product?.category || "?")[0].toUpperCase()}
              </span>
            </div>
          )}

          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, color: "#111827", margin: "0 0 4px", lineHeight: 1.3 }}>
              {product?.name}
            </h1>
            <p style={{ fontSize: 15, color: "#6B7280", margin: "0 0 8px" }}>{product?.brand}</p>
            <span
              style={{
                display: "inline-block", background: "#E6F4F2", color: "#1A7A6E",
                borderRadius: 100, padding: "3px 10px", fontSize: 12, fontWeight: 500,
              }}
            >
              {product?.category}
            </span>
          </div>
        </div>

        {/* Summary bar */}
        {components.length > 0 && (
          <div
            style={{
              background: "white", border: "1px solid #E5E7EB", borderRadius: 10,
              padding: "10px 14px", marginBottom: 20,
              display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center",
            }}
          >
            {recyclableCount > 0 && (
              <span style={{ fontSize: 13, color: "#2D7A3A", fontWeight: 500 }}>
                ✓ {recyclableCount} recyclable
              </span>
            )}
            {checkCount > 0 && (
              <span style={{ fontSize: 13, color: "#B45309", fontWeight: 500 }}>
                ⚠ {checkCount} check locally
              </span>
            )}
            {generalCount > 0 && (
              <span style={{ fontSize: 13, color: "#B91C1C", fontWeight: 500 }}>
                ✗ {generalCount} general waste
              </span>
            )}
          </div>
        )}

        {/* Region line */}
        <button
          onClick={() => setShowPostcodeModal(true)}
          style={{
            display: "flex", alignItems: "center", gap: 6, background: "none",
            border: "none", cursor: "pointer", padding: "0 0 16px", color: "#6B7280",
            fontSize: 13, fontWeight: 400,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke="currentColor" strokeWidth="2" />
            <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="2" />
          </svg>
          Results for {postcode ? postcode : "United Kingdom"}
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* Packaging breakdown */}
        <h2 style={{ fontSize: 17, fontWeight: 700, color: "#111827", margin: "0 0 14px" }}>
          Packaging breakdown
        </h2>

        {components.length === 0 ? (
          <div style={{ background: "#FEF3C7", borderRadius: 10, padding: "12px 16px", fontSize: 14, color: "#92400E", marginBottom: 20 }}>
            No packaging data available for this product yet.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
            {components.map((comp, i) => (
              <ComponentCard
                key={comp.id || i}
                name={comp.name}
                materialName={comp.materialName}
                status={comp.status}
                prepNote={comp.prepNote}
                index={i}
              />
            ))}
          </div>
        )}

        {/* Low confidence warning */}
        {hasLowConfidence && (
          <div
            style={{
              background: "#FEF3C7", border: "1px solid #FDE68A", borderRadius: 10,
              padding: "10px 14px", fontSize: 13, color: "#92400E", marginBottom: 16,
            }}
          >
            ⚠ Some guidance has low confidence. Verify with your local council.
          </div>
        )}

        {/* Data source */}
        <div style={{ borderTop: "1px solid #E5E7EB", paddingTop: 14, marginBottom: 20 }}>
          <p style={{ fontSize: 12, color: "#9CA3AF", margin: 0 }}>
            Data source: RecycleNow (recyclenow.com) · Last verified: 2025
          </p>
        </div>

        {/* Gemini hint */}
        {(geminiLoading || geminiHint) && (
          <div
            style={{
              background: "white", border: "1px solid #E5E7EB", borderRadius: 12,
              padding: "14px 16px", marginBottom: 20,
            }}
          >
            <p style={{ fontSize: 13, fontWeight: 600, color: "#1A7A6E", margin: "0 0 6px" }}>
              ✦ Clarify says
            </p>
            {geminiLoading ? (
              <div>
                <div className="skeleton" style={{ height: 14, width: "90%", marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 14, width: "70%" }} />
              </div>
            ) : (
              <p style={{ fontSize: 14, color: "#6B7280", fontStyle: "italic", margin: 0, lineHeight: 1.6 }}>
                {geminiHint}
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 24 }}>
          <button
            onClick={handleShare}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              background: "white", border: "1.5px solid #E5E7EB", borderRadius: 10,
              padding: "8px 16px", cursor: "pointer", fontSize: 14, fontWeight: 500,
              color: "#374151", transition: "border-color 0.15s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#1A7A6E")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#E5E7EB")}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Share
          </button>

          <button
            onClick={() => setShowFlagModal(true)}
            style={{
              background: "none", border: "none", color: "#9CA3AF", fontSize: 13,
              cursor: "pointer", padding: "8px 0", fontWeight: 400,
              textDecoration: "underline",
            }}
          >
            Something wrong?
          </button>
        </div>
      </main>

      {/* Modals */}
      {showPostcodeModal && (
        <PostcodeModal
          current={postcode}
          onSave={handleSavePostcode}
          onClose={() => setShowPostcodeModal(false)}
        />
      )}
      {showFlagModal && (
        <FlagModal productId={productId} onClose={() => setShowFlagModal(false)} />
      )}
      {showSubmitModal && (
        <SubmissionModal onClose={() => setShowSubmitModal(false)} />
      )}

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
