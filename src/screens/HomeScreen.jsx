import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import heroImg from "../assets/hero.png";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  orderBy,
  limit,
} from "firebase/firestore";
import { db } from "../firebase";
import Header from "../components/Header";

const CATEGORIES = [
  "Food & Drink",
  "Household Cleaning",
  "Personal Care",
  "Health & Beauty",
  "Pet Food",
  "DIY & Garden",
  "Other",
];

function safeLocalStorage(fn) {
  try {
    return fn();
  } catch {
    return null;
  }
}

function getRecent() {
  return (
    safeLocalStorage(() =>
      JSON.parse(localStorage.getItem("clarify_recent") || "[]")
    ) || []
  );
}

function statusSummary(statuses) {
  const r = statuses.filter((s) => s === "RECYCLABLE").length;
  const g = statuses.filter((s) => s === "GENERAL_WASTE").length;
  const c = statuses.filter((s) => s === "CHECK_LOCALLY").length;
  const parts = [];
  if (r) parts.push(`${r} recyclable`);
  if (c) parts.push(`${c} check locally`);
  if (g) parts.push(`${g} general waste`);
  return parts.join(" · ") || "No data";
}

/* ─── Submission modal ─────────────────────────────────────────────────────── */
// "clarify_last_submit" is intentionally shared with ResultScreen's
// SubmissionModal so the cooldown spans both product submission entry points.
const SUBMISSION_COOLDOWN_MS = 60_000; // 1 minute between community submissions

function SubmissionModal({ initialName = "", onClose }) {
  const [form, setForm] = useState({
    name: initialName,
    brand: "",
    category: CATEGORIES[0],
    barcode: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();

    // Client-side rate limiting
    const lastSubmit = safeLocalStorage(() => parseInt(localStorage.getItem("clarify_last_submit") || "0", 10)) || 0;
    if (Date.now() - lastSubmit < SUBMISSION_COOLDOWN_MS) {
      setError("Please wait a minute before submitting again.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await addDoc(collection(db, "product_submissions"), {
        ...form,
        status: "pending",
        submittedAt: new Date(),
      });
      safeLocalStorage(() => localStorage.setItem("clarify_last_submit", String(Date.now())));
      setDone(true);
    } catch {
      setError("Failed to submit. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,0.45)",
        zIndex: 500,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        style={{
          background: "white",
          borderRadius: 16,
          padding: 24,
          width: "100%",
          maxWidth: 480,
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 20,
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: 18,
              fontWeight: 700,
              color: "#111827",
            }}
          >
            Submit a product
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "#6B7280",
              fontSize: 20,
              lineHeight: 1,
              padding: 4,
            }}
          >
            ×
          </button>
        </div>

        {done ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: "50%",
                background: "#E8F5ED",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12L10 17L19 8"
                  stroke="#2D7A3A"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <p
              style={{
                color: "#111827",
                fontWeight: 600,
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Thanks!
            </p>
            <p style={{ color: "#6B7280", fontSize: 14, marginBottom: 20 }}>
              We'll review your submission and add it to the database soon.
            </p>
            <button type="button" className="btn-primary" onClick={onClose}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>
                  Product name *
                </span>
                <input
                  className="input-base"
                  required
                  maxLength={200}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Coca-Cola 500ml"
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>
                  Brand
                </span>
                <input
                  className="input-base"
                  value={form.brand}
                  maxLength={100}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  placeholder="e.g. Coca-Cola"
                />
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>
                  Category
                </span>
                <select
                  className="input-base"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  style={{ appearance: "none" }}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#374151" }}>
                  Barcode
                </span>
                <input
                  className="input-base"
                  value={form.barcode}
                  onChange={(e) => setForm({ ...form, barcode: e.target.value.replace(/[^0-9]/g, "") })}
                  placeholder="e.g. 5449000000996"
                  inputMode="numeric"
                  maxLength={20}
                />
              </label>

              {error && (
                <p style={{ color: "#B91C1C", fontSize: 13, margin: 0 }}>{error}</p>
              )}

              <button
                type="submit"
                className="btn-primary"
                disabled={submitting}
                style={{ width: "100%", marginTop: 4 }}
              >
                {submitting ? "Submitting…" : "Submit product"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ─── HomeScreen ───────────────────────────────────────────────────────────── */
export default function HomeScreen() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [modalInitialName, setModalInitialName] = useState("");
  const recentItems = getRecent();
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

  const doSearch = useCallback(async (q) => {
    if (!q.trim()) {
      setSearchResults([]);
      setShowDropdown(false);
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      // Case-insensitive prefix search using lowercase field
      const lower = q.toLowerCase();
      const snap = await getDocs(
        query(
          collection(db, "products"),
          orderBy("nameLower"),
          where("nameLower", ">=", lower),
          where("nameLower", "<=", lower + "\uf8ff"),
          limit(8)
        )
      );
      const results = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setSearchResults(results);
      setShowDropdown(true);
    } catch {
      setSearchError("Search unavailable. Please try again.");
    } finally {
      setSearchLoading(false);
    }
  }, []);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      doSearch(searchQuery);
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery, doSearch]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function openModal(name = "") {
    setModalInitialName(name);
    setShowModal(true);
  }

  return (
    <div
      style={{
        minHeight: "100svh",
        background: "#F8FAFB",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header showDonate />

      <main style={{ flex: 1, maxWidth: 720, width: "100%", margin: "0 auto", padding: "32px 16px 48px" }}>
        {/* Hero image */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
          <img
            src={heroImg}
            alt="Clarify – layered recycling guidance"
            style={{ width: 120, height: "auto", userSelect: "none" }}
            draggable={false}
          />
        </div>

        {/* Tagline */}
        <p
          style={{
            textAlign: "center",
            fontSize: 22,
            color: "#6B7280",
            margin: "0 0 32px",
            fontWeight: 400,
            lineHeight: 1.4,
          }}
        >
          Know what goes where.
        </p>

        {/* Action cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
            gap: 16,
            marginBottom: 40,
          }}
        >
          {/* Scan card */}
          <div className="card-base" style={{ padding: 24 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "#E6F4F2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="6" width="3" height="12" rx="1" fill="#1A7A6E" />
                <rect x="7" y="6" width="2" height="12" rx="0.5" fill="#1A7A6E" />
                <rect x="11" y="6" width="1" height="12" rx="0.5" fill="#1A7A6E" />
                <rect x="14" y="6" width="3" height="12" rx="0.5" fill="#1A7A6E" />
                <rect x="19" y="6" width="3" height="12" rx="1" fill="#1A7A6E" />
                <path d="M2 4H6M18 4H22M2 20H6M18 20H22" stroke="#1A7A6E" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </div>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: "#111827", margin: "0 0 6px" }}>
              Scan a barcode
            </h2>
            <p style={{ fontSize: 14, color: "#6B7280", margin: "0 0 20px", lineHeight: 1.5 }}>
              Point your camera at any product barcode for instant recycling guidance.
            </p>
            <button
              className="btn-primary"
              onClick={() => navigate("/scanner")}
              style={{ width: "100%" }}
            >
              Open Scanner
            </button>
          </div>

          {/* Search card */}
          <div className="card-base" style={{ padding: 24 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "#E6F4F2",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: 14,
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle cx="10.5" cy="10.5" r="6.5" stroke="#1A7A6E" strokeWidth="2" />
                <path d="M15.5 15.5L21 21" stroke="#1A7A6E" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </div>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: "#111827", margin: "0 0 6px" }}>
              Search by name
            </h2>
            <p style={{ fontSize: 14, color: "#6B7280", margin: "0 0 14px", lineHeight: 1.5 }}>
              Type a product name to find recycling information.
            </p>

            {/* Search input with dropdown */}
            <div ref={searchRef} style={{ position: "relative" }}>
              <div style={{ position: "relative" }}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                    pointerEvents: "none",
                    color: "#9CA3AF",
                  }}
                >
                  <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
                  <path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <input
                  className="input-base"
                  style={{ paddingLeft: 36 }}
                  placeholder="Search products…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setShowDropdown(true)}
                  aria-label="Search products"
                  aria-autocomplete="list"
                  aria-expanded={showDropdown}
                  maxLength={100}
                />
              </div>

              {/* Dropdown */}
              {showDropdown && (searchResults.length > 0 || searchLoading || searchError) && (
                <div
                  role="listbox"
                  style={{
                    position: "absolute",
                    top: "calc(100% + 4px)",
                    left: 0,
                    right: 0,
                    background: "white",
                    border: "1px solid #E5E7EB",
                    borderRadius: 10,
                    boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
                    zIndex: 200,
                    overflow: "hidden",
                    maxHeight: 320,
                    overflowY: "auto",
                  }}
                >
                  {searchLoading && (
                    <div style={{ padding: "12px 14px", color: "#6B7280", fontSize: 14 }}>
                      Searching…
                    </div>
                  )}
                  {searchError && (
                    <div style={{ padding: "12px 14px", color: "#B91C1C", fontSize: 14 }}>
                      {searchError}
                    </div>
                  )}
                  {!searchLoading && !searchError && searchResults.length === 0 && searchQuery && (
                    <div style={{ padding: "12px 14px" }}>
                      <p style={{ fontSize: 14, color: "#6B7280", margin: "0 0 6px" }}>
                        Not in our database yet.
                      </p>
                      <button
                        style={{
                          background: "none",
                          border: "none",
                          color: "#1A7A6E",
                          fontSize: 14,
                          cursor: "pointer",
                          padding: 0,
                          fontWeight: 500,
                          textDecoration: "underline",
                        }}
                        onClick={() => {
                          setShowDropdown(false);
                          openModal(searchQuery);
                        }}
                      >
                        Help us add it →
                      </button>
                    </div>
                  )}
                  {searchResults.map((r) => (
                    <button
                      key={r.id}
                      role="option"
                      onClick={() => {
                        setShowDropdown(false);
                        navigate("/result/" + r.id);
                      }}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-start",
                        width: "100%",
                        padding: "10px 14px",
                        background: "none",
                        border: "none",
                        borderBottom: "1px solid #F3F4F6",
                        cursor: "pointer",
                        textAlign: "left",
                        transition: "background 0.1s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "#F9FAFB")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
                    >
                      <span style={{ fontSize: 14, fontWeight: 500, color: "#111827" }}>
                        {r.name}
                      </span>
                      <span style={{ fontSize: 12, color: "#9CA3AF", marginTop: 2 }}>
                        {r.brand} · {r.category}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recently scanned */}
        {recentItems.length > 0 && (
          <section style={{ marginBottom: 40 }}>
            <h3
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: "#374151",
                margin: "0 0 12px",
                letterSpacing: "-0.1px",
              }}
            >
              Recently scanned
            </h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentItems.map((item) => (
                <button
                  key={item.productId}
                  onClick={() => navigate("/result/" + item.productId)}
                  className="card-base"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "12px 16px",
                    cursor: "pointer",
                    background: "white",
                    border: "1px solid #E5E7EB",
                    borderRadius: 10,
                    width: "100%",
                    textAlign: "left",
                    transition: "box-shadow 0.15s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.10)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.06)")
                  }
                >
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 600, color: "#111827", margin: 0 }}>
                      {item.name}
                    </p>
                    <p style={{ fontSize: 12, color: "#9CA3AF", margin: "2px 0 0" }}>
                      {statusSummary(item.statuses || [])}
                    </p>
                  </div>
                  <span
                    style={{
                      display: "inline-block",
                      background: "#E6F4F2",
                      color: "#1A7A6E",
                      borderRadius: 100,
                      padding: "2px 10px",
                      fontSize: 12,
                      fontWeight: 500,
                      whiteSpace: "nowrap",
                      marginLeft: 12,
                    }}
                  >
                    {item.category}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer
          style={{
            borderTop: "1px solid #E5E7EB",
            paddingTop: 24,
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: 12, color: "#9CA3AF", margin: 0, lineHeight: 1.6 }}>
            Clarify is a registered non-profit. All guidance is informational. Verify with your
            local council for definitive advice.
          </p>
        </footer>
      </main>

      {showModal && (
        <SubmissionModal
          initialName={modalInitialName}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
