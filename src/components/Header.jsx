import { useNavigate } from "react-router-dom";

/**
 * Application header with optional back button.
 * @param {{ showBack?: boolean, title?: string }} props
 */
export default function Header({ showBack = false, title }) {
  const navigate = useNavigate();

  return (
    <header
      style={{
        height: 56,
        background: "#FFFFFF",
        borderBottom: "1px solid #E5E7EB",
        display: "flex",
        alignItems: "center",
        padding: "0 16px",
        position: "sticky",
        top: 0,
        zIndex: 100,
        flexShrink: 0,
      }}
    >
      {showBack && (
        <button
          onClick={() => navigate(-1)}
          aria-label="Go back"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: "4px 8px 4px 0",
            marginRight: 4,
            color: "#1A7A6E",
            borderRadius: 8,
            transition: "background 0.15s",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "#E6F4F2")}
          onMouseLeave={e => (e.currentTarget.style.background = "none")}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M12.5 15L7.5 10L12.5 5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}

      <span
        style={{
          fontSize: 22,
          fontWeight: 700,
          color: "#1A7A6E",
          letterSpacing: "-0.3px",
          lineHeight: 1,
          fontFamily: "'Inter', sans-serif",
        }}
      >
        {title || "Clarify"}
      </span>
    </header>
  );
}
