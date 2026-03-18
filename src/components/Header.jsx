import { useNavigate } from "react-router-dom";

/**
 * Application header with optional back button and donate button.
 * @param {{ showBack?: boolean, title?: string, showDonate?: boolean }} props
 */
export default function Header({ showBack = false, title, showDonate = false }) {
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
          flex: 1,
          minWidth: 0,
          fontSize: 22,
          fontWeight: 700,
          color: "#1A7A6E",
          letterSpacing: "-0.3px",
          lineHeight: 1,
          fontFamily: "'Inter', sans-serif",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {title || "Clarify"}
      </span>

      {showDonate && (
        <button
          onClick={() => navigate("/donate")}
          aria-label="Support Clarify"
          style={{
            marginLeft: "auto",
            display: "flex",
            alignItems: "center",
            gap: 6,
            background: "#FFF1F2",
            border: "1.5px solid #FECDD3",
            borderRadius: 20,
            cursor: "pointer",
            padding: "6px 14px",
            color: "#BE123C",
            fontSize: 13,
            fontWeight: 600,
            fontFamily: "'Inter', sans-serif",
            transition: "background 0.15s, border-color 0.15s",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = "#FFE4E6";
            e.currentTarget.style.borderColor = "#FDA4AF";
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = "#FFF1F2";
            e.currentTarget.style.borderColor = "#FECDD3";
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#BE123C">
            <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
          </svg>
          Donate
        </button>
      )}
    </header>
  );
}
