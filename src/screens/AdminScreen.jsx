import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  setDoc,
} from "firebase/firestore";
import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
} from "firebase/auth";
import { db, auth } from "../firebase";
import Header from "../components/Header";
import StatusChip from "../components/StatusChip";

const CATEGORIES = [
  "Food & Drink",
  "Household Cleaning",
  "Personal Care",
  "Health & Beauty",
  "Pet Food",
  "DIY & Garden",
  "Other",
];

const MATERIALS = [
  { slug: "pet-plastic",   name: "PET Plastic" },
  { slug: "hdpe-plastic",  name: "HDPE Plastic" },
  { slug: "pp-plastic",    name: "PP Plastic" },
  { slug: "ps-plastic",    name: "PS Plastic" },
  { slug: "ldpe-plastic",  name: "LDPE Plastic" },
  { slug: "mixed-plastic", name: "Mixed Plastic" },
  { slug: "aluminium",     name: "Aluminium" },
  { slug: "steel",         name: "Steel" },
  { slug: "cardboard",     name: "Cardboard" },
  { slug: "paper",         name: "Paper" },
  { slug: "glass",         name: "Glass" },
  { slug: "tetrapak",      name: "Tetra Pak" },
  { slug: "compostable",   name: "Compostable" },
  { slug: "polystyrene",   name: "Polystyrene" },
  { slug: "wax-paper",     name: "Wax Paper" },
];

const STATUSES = ["RECYCLABLE", "CHECK_LOCALLY", "GENERAL_WASTE"];

/* ─── Reactive mobile detection ───────────────────────────────────────────── */
function useIsMobile() {
  const [mobile, setMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    function handleResize() { setMobile(window.innerWidth < 768); }
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  return mobile;
}

/* ─── Google sign-in ──────────────────────────────────────────────────────── */
function SignInPrompt() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError("Sign-in failed: " + (err.message || "Unknown error"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: 48,
        gap: 16,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "#E6F4F2",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 8,
        }}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <rect x="3" y="11" width="18" height="11" rx="2" stroke="#1A7A6E" strokeWidth="2" />
          <path d="M7 11V7a5 5 0 0110 0v4" stroke="#1A7A6E" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <h2 style={{ fontSize: 20, fontWeight: 700, color: "#111827", margin: 0 }}>Admin sign-in</h2>
      <p style={{ fontSize: 14, color: "#6B7280", margin: 0 }}>Sign in with your Google account to access the admin panel.</p>
      {error && <p style={{ color: "#B91C1C", fontSize: 13 }}>{error}</p>}
      <button className="btn-primary" onClick={handleSignIn} disabled={loading}>
        {loading ? "Signing in…" : "Sign in with Google"}
      </button>
    </div>
  );
}

/* ─── Add-to-database form ─────────────────────────────────────────────────── */
function AddProductForm({ submission, onDone, onCancel }) {
  const [form, setForm] = useState({
    name: submission?.name || "",
    brand: submission?.brand || "",
    category: submission?.category || CATEGORIES[0],
    barcode: submission?.barcode || "",
  });
  const [components, setComponents] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function addComponent() {
    setComponents([
      ...components,
      { name: "", materialSlug: MATERIALS[0].slug, status: "RECYCLABLE", prepNote: "", sortOrder: components.length + 1 },
    ]);
  }

  function updateComp(i, key, val) {
    const next = [...components];
    next[i] = { ...next[i], [key]: val };
    setComponents(next);
  }

  function removeComp(i) {
    setComponents(components.filter((_, idx) => idx !== i));
  }

  async function handleSave() {
    if (!form.name.trim()) { setError("Product name is required."); return; }
    setSaving(true);
    setError(null);
    try {
      const trimmedName = form.name.trim();
      const productRef = await addDoc(collection(db, "products"), {
        name: trimmedName,
        brand: form.brand.trim(),
        category: form.category,
        barcode: form.barcode.trim(),
        nameLower: trimmedName.toLowerCase(),
        createdAt: new Date(),
      });

      if (form.barcode.trim()) {
        await setDoc(doc(db, "barcodes", form.barcode.trim()), {
          productId: productRef.id,
          barcode: form.barcode.trim(),
        });
      }

      for (let i = 0; i < components.length; i++) {
        await addDoc(collection(db, "packaging_components"), {
          productId: productRef.id,
          name: (components[i].name || "").trim(),
          materialSlug: components[i].materialSlug,
          status: components[i].status,
          prepNote: (components[i].prepNote || "").trim(),
          sortOrder: i + 1,
        });
      }

      // Mark submission approved
      if (submission?.id) {
        await updateDoc(doc(db, "product_submissions", submission.id), {
          status: "approved",
          approvedAt: new Date(),
        });
      }

      onDone();
    } catch (err) {
      setError("Save failed: " + err.message);
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    border: "1.5px solid #E5E7EB", borderRadius: 8, padding: "8px 12px",
    fontSize: 13, width: "100%", outline: "none", fontFamily: "Inter, sans-serif",
  };

  return (
    <div style={{ background: "#F8FAFB", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20, marginTop: 12 }}>
      <h3 style={{ fontSize: 15, fontWeight: 700, color: "#111827", margin: "0 0 14px" }}>Add to database</h3>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 10, marginBottom: 14 }}>
        {[["name","Product name"],["brand","Brand"],["barcode","Barcode"]].map(([k,label]) => (
          <label key={k} style={{ display: "flex", flexDirection: "column", gap: 3, gridColumn: k === "name" ? "1 / -1" : undefined }}>
            <span style={{ fontSize: 12, fontWeight: 500, color: "#374151" }}>{label}</span>
            <input style={inputStyle} value={form[k]} onChange={(e) => setForm({...form,[k]:e.target.value})} />
          </label>
        ))}
        <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span style={{ fontSize: 12, fontWeight: 500, color: "#374151" }}>Category</span>
          <select style={inputStyle} value={form.category} onChange={(e) => setForm({...form,category:e.target.value})}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
      </div>

      {/* Components */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: "#374151" }}>Packaging components</span>
          <button
            onClick={addComponent}
            style={{
              background: "#E6F4F2", border: "none", borderRadius: 6,
              padding: "4px 10px", fontSize: 12, color: "#1A7A6E",
              cursor: "pointer", fontWeight: 500,
            }}
          >
            + Add component
          </button>
        </div>

        {components.map((comp, i) => (
          <div key={i} style={{ background: "white", border: "1px solid #E5E7EB", borderRadius: 8, padding: 12, marginBottom: 8 }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end" }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 140px" }}>
                <span style={{ fontSize: 11, color: "#6B7280" }}>Name</span>
                <input style={inputStyle} value={comp.name} onChange={(e) => updateComp(i, "name", e.target.value)} />
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 140px" }}>
                <span style={{ fontSize: 11, color: "#6B7280" }}>Material</span>
                <select style={inputStyle} value={comp.materialSlug} onChange={(e) => updateComp(i, "materialSlug", e.target.value)}>
                  {MATERIALS.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
                </select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 3, flex: "1 1 140px" }}>
                <span style={{ fontSize: 11, color: "#6B7280" }}>Status</span>
                <select style={inputStyle} value={comp.status} onChange={(e) => updateComp(i, "status", e.target.value)}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </label>
              <button
                onClick={() => removeComp(i)}
                aria-label="Remove component"
                style={{ background: "none", border: "none", color: "#B91C1C", cursor: "pointer", fontSize: 18, paddingBottom: 2, flexShrink: 0 }}
              >
                ×
              </button>
            </div>
            <label style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 8 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>Prep note (optional)</span>
              <input style={inputStyle} value={comp.prepNote} onChange={(e) => updateComp(i, "prepNote", e.target.value)} />
            </label>
          </div>
        ))}
      </div>

      {error && <p style={{ color: "#B91C1C", fontSize: 13, marginBottom: 10 }}>{error}</p>}

      <div style={{ display: "flex", gap: 8 }}>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save product"}
        </button>
        <button
          onClick={onCancel}
          style={{
            background: "none", border: "1.5px solid #E5E7EB", borderRadius: 10,
            padding: "8px 16px", cursor: "pointer", fontSize: 14, color: "#6B7280",
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

/* ─── Tab 1: Pending submissions ──────────────────────────────────────────── */
function SubmissionsTab() {
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, "product_submissions"), where("status", "==", "pending"))
      );
      setSubmissions(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {/* ignore */} finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleReject(id) {
    try {
      await updateDoc(doc(db, "product_submissions", id), { status: "rejected", rejectedAt: new Date() });
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
    } catch {/* ignore */}
  }

  if (loading) return <p style={{ color: "#6B7280", fontSize: 14 }}>Loading submissions…</p>;
  if (submissions.length === 0) return <p style={{ color: "#6B7280", fontSize: 14 }}>No pending submissions.</p>;

  return (
    <div>
      {submissions.map((sub) => (
        <div key={sub.id} className="card-base" style={{ padding: 16, marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <p style={{ fontWeight: 600, color: "#111827", margin: "0 0 2px", fontSize: 15 }}>{sub.name}</p>
              <p style={{ fontSize: 13, color: "#6B7280", margin: 0 }}>
                {sub.brand && `${sub.brand} · `}{sub.category} ·{" "}
                {sub.submittedAt?.toDate
                  ? sub.submittedAt.toDate().toLocaleDateString()
                  : "—"}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                className="btn-primary"
                style={{ fontSize: 13, padding: "6px 14px" }}
                onClick={() => setExpandedId(expandedId === sub.id ? null : sub.id)}
              >
                {expandedId === sub.id ? "Cancel" : "Add to database"}
              </button>
              <button
                onClick={() => handleReject(sub.id)}
                style={{
                  background: "#FEE2E2", border: "none", borderRadius: 8,
                  padding: "6px 14px", cursor: "pointer", fontSize: 13,
                  color: "#B91C1C", fontWeight: 500,
                }}
              >
                Reject
              </button>
            </div>
          </div>

          {expandedId === sub.id && (
            <AddProductForm
              submission={sub}
              onDone={() => {
                setExpandedId(null);
                setSubmissions((prev) => prev.filter((s) => s.id !== sub.id));
              }}
              onCancel={() => setExpandedId(null)}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/* ─── Tab 2: Recycling rules ──────────────────────────────────────────────── */
function RulesTab() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newRule, setNewRule] = useState({
    materialSlug: MATERIALS[0].slug,
    regionCode: "GB",
    status: "RECYCLABLE",
    confidence: 0.9,
    notes: "",
    sourceUrl: "https://www.recyclenow.com",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "recycling_rules"));
      setRules(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch {/* ignore */} finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function handleAddRule() {
    setSaving(true);
    try {
      const ref = await addDoc(collection(db, "recycling_rules"), newRule);
      setRules((prev) => [...prev, { id: ref.id, ...newRule }]);
      setShowAddForm(false);
      setNewRule({ materialSlug: MATERIALS[0].slug, regionCode: "GB", status: "RECYCLABLE", confidence: 0.9, notes: "", sourceUrl: "" });
    } catch {/* ignore */} finally {
      setSaving(false);
    }
  }

  async function handleUpdateRule(id, updates) {
    try {
      await updateDoc(doc(db, "recycling_rules", id), updates);
      setRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...updates } : r)));
      setEditId(null);
    } catch {/* ignore */}
  }

  const inputStyle = {
    border: "1.5px solid #E5E7EB", borderRadius: 8, padding: "7px 10px",
    fontSize: 13, outline: "none", fontFamily: "Inter, sans-serif", background: "white",
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 16 }}>
        <button
          className="btn-primary"
          style={{ fontSize: 13 }}
          onClick={() => setShowAddForm(!showAddForm)}
        >
          {showAddForm ? "Cancel" : "+ Add rule"}
        </button>
      </div>

      {showAddForm && (
        <div className="card-base" style={{ padding: 16, marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, color: "#111827", margin: "0 0 12px" }}>New recycling rule</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: 10, marginBottom: 12 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>Material</span>
              <select style={inputStyle} value={newRule.materialSlug} onChange={(e) => setNewRule({...newRule, materialSlug: e.target.value})}>
                {MATERIALS.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>Region code</span>
              <input style={inputStyle} value={newRule.regionCode} onChange={(e) => setNewRule({...newRule, regionCode: e.target.value.toUpperCase()})} placeholder="e.g. GB" />
              <span style={{ fontSize: 10, color: "#9CA3AF" }}>e.g. GB, GB-ENG, GLOBAL</span>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>Status</span>
              <select style={inputStyle} value={newRule.status} onChange={(e) => setNewRule({...newRule, status: e.target.value})}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </label>
            <label style={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <span style={{ fontSize: 11, color: "#6B7280" }}>Confidence ({(newRule.confidence * 100).toFixed(0)}%)</span>
              <input type="range" min="0" max="1" step="0.05" value={newRule.confidence}
                onChange={(e) => setNewRule({...newRule, confidence: parseFloat(e.target.value)})}
                style={{ marginTop: 4 }}
              />
            </label>
          </div>
          <label style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 10 }}>
            <span style={{ fontSize: 11, color: "#6B7280" }}>Notes</span>
            <textarea style={{ ...inputStyle, resize: "vertical" }} rows={2} value={newRule.notes}
              onChange={(e) => setNewRule({...newRule, notes: e.target.value})} />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 3, marginBottom: 14 }}>
            <span style={{ fontSize: 11, color: "#6B7280" }}>Source URL</span>
            <input style={inputStyle} value={newRule.sourceUrl} onChange={(e) => setNewRule({...newRule, sourceUrl: e.target.value})} />
          </label>
          <button className="btn-primary" onClick={handleAddRule} disabled={saving}>
            {saving ? "Saving…" : "Save rule"}
          </button>
        </div>
      )}

      {loading ? (
        <p style={{ color: "#6B7280", fontSize: 14 }}>Loading rules…</p>
      ) : (
        <div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #E5E7EB" }}>
                {["Material","Region","Status","Confidence","Notes"].map((h) => (
                  <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: 600, color: "#6B7280" }}>{h}</th>
                ))}
                <th style={{ width: 60 }} />
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                editId === rule.id
                  ? <EditRuleRow key={rule.id} rule={rule} onSave={(u) => handleUpdateRule(rule.id, u)} onCancel={() => setEditId(null)} inputStyle={inputStyle} />
                  : (
                    <tr key={rule.id} style={{ borderBottom: "1px solid #F3F4F6", cursor: "pointer" }}
                      onClick={() => setEditId(rule.id)}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#F9FAFB")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
                    >
                      <td style={{ padding: "10px 10px" }}>
                        {MATERIALS.find((m) => m.slug === rule.materialSlug)?.name || rule.materialSlug}
                      </td>
                      <td style={{ padding: "10px 10px" }}>{rule.regionCode}</td>
                      <td style={{ padding: "10px 10px" }}><StatusChip status={rule.status} /></td>
                      <td style={{ padding: "10px 10px" }}>{((rule.confidence || 0) * 100).toFixed(0)}%</td>
                      <td style={{ padding: "10px 10px", color: "#6B7280", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rule.notes}</td>
                      <td style={{ padding: "10px 10px", color: "#9CA3AF", fontSize: 11 }}>Edit</td>
                    </tr>
                  )
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EditRuleRow({ rule, onSave, onCancel, inputStyle }) {
  const [form, setForm] = useState({ ...rule });

  return (
    <tr style={{ background: "#F0FAF3", borderBottom: "1px solid #A8D8D2" }}>
      <td style={{ padding: "8px 10px" }}>
        <select style={{ ...inputStyle, width: "100%" }} value={form.materialSlug} onChange={(e) => setForm({...form, materialSlug: e.target.value})}>
          {MATERIALS.map((m) => <option key={m.slug} value={m.slug}>{m.name}</option>)}
        </select>
      </td>
      <td style={{ padding: "8px 10px" }}>
        <input style={{ ...inputStyle, width: 80 }} value={form.regionCode} onChange={(e) => setForm({...form, regionCode: e.target.value.toUpperCase()})} />
      </td>
      <td style={{ padding: "8px 10px" }}>
        <select style={{ ...inputStyle, width: "100%" }} value={form.status} onChange={(e) => setForm({...form, status: e.target.value})}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
      <td style={{ padding: "8px 10px" }}>
        <input type="range" min="0" max="1" step="0.05" value={form.confidence}
          onChange={(e) => setForm({...form, confidence: parseFloat(e.target.value)})} />
        <span style={{ fontSize: 11, color: "#6B7280" }}>{((form.confidence || 0)*100).toFixed(0)}%</span>
      </td>
      <td style={{ padding: "8px 10px" }}>
        <input style={{ ...inputStyle, width: "100%" }} value={form.notes || ""} onChange={(e) => setForm({...form, notes: e.target.value})} />
      </td>
      <td style={{ padding: "8px 10px" }}>
        <button
          onClick={() => onSave({ materialSlug: form.materialSlug, regionCode: form.regionCode, status: form.status, confidence: form.confidence, notes: form.notes })}
          style={{ background: "#1A7A6E", color: "white", border: "none", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12, marginRight: 4 }}
        >Save</button>
        <button
          onClick={onCancel}
          style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: 12 }}
        >Cancel</button>
      </td>
    </tr>
  );
}

/* ─── AdminScreen ─────────────────────────────────────────────────────────── */
export default function AdminScreen() {
  const [user, setUser] = useState(undefined); // undefined = loading
  const [isAdmin, setIsAdmin] = useState(null); // null = checking
  const [tab, setTab] = useState("submissions");
  const mobile = useIsMobile();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, setUser);
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function checkAdmin() {
      if (!user) {
        // user is null (signed out) or undefined (loading)
        if (!cancelled && user === null) setIsAdmin(false);
        return;
      }
      try {
        const adminDoc = await getDoc(doc(db, "admins", user.email));
        if (!cancelled) setIsAdmin(adminDoc.exists());
      } catch {
        if (!cancelled) setIsAdmin(false);
      }
    }
    checkAdmin();
    return () => { cancelled = true; };
  }, [user]);

  // Redirect narrow screens (reactive — re-evaluates on resize)
  if (mobile) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header showBack />
        <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: 32, textAlign: "center" }}>
          <p style={{ color: "#6B7280", fontSize: 15 }}>Admin panel is best used on a desktop browser.</p>
        </main>
      </div>
    );
  }

  if (user === undefined || isAdmin === null) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header />
        <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <p style={{ color: "#6B7280" }}>Loading…</p>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header />
        <main style={{ flex: 1 }}>
          <SignInPrompt />
        </main>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
        <Header />
        <main style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, padding: 32 }}>
          <p style={{ color: "#B91C1C", fontSize: 16, fontWeight: 600 }}>Access denied</p>
          <p style={{ color: "#6B7280", fontSize: 14 }}>Your account ({user.email}) is not authorised to access the admin panel.</p>
          <button onClick={() => signOut(auth)} style={{ background: "none", border: "none", color: "#1A7A6E", cursor: "pointer", textDecoration: "underline", fontSize: 14 }}>
            Sign out
          </button>
        </main>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100svh", background: "#F8FAFB", display: "flex", flexDirection: "column" }}>
      <Header />
      <main style={{ flex: 1, maxWidth: 1100, width: "100%", margin: "0 auto", padding: "28px 24px 48px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#111827", margin: 0 }}>Admin panel</h1>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span style={{ fontSize: 13, color: "#6B7280" }}>{user.email}</span>
            <button
              onClick={() => signOut(auth)}
              style={{
                background: "none", border: "1px solid #E5E7EB", borderRadius: 8,
                padding: "6px 12px", cursor: "pointer", fontSize: 13, color: "#6B7280",
              }}
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "2px solid #E5E7EB", marginBottom: 24, gap: 0 }}>
          {[["submissions","Pending submissions"],["rules","Recycling rules"]].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                background: "none", border: "none", padding: "10px 20px", cursor: "pointer",
                fontSize: 14, fontWeight: 500,
                color: tab === key ? "#1A7A6E" : "#6B7280",
                borderBottom: tab === key ? "2px solid #1A7A6E" : "2px solid transparent",
                marginBottom: -2,
                transition: "color 0.15s",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "submissions" && <SubmissionsTab />}
        {tab === "rules" && <RulesTab />}
      </main>
    </div>
  );
}
