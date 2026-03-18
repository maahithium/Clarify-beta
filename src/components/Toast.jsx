import { useEffect, useState } from "react";

/**
 * Toast notification that auto-dismisses.
 * @param {{ message: string, onClose: () => void, type?: "success"|"error" }} props
 */
export default function Toast({ message, onClose, type = "success" }) {
  const [phase, setPhase] = useState("in"); // "in" | "visible" | "out"

  useEffect(() => {
    // After 200ms fade-in, stay for 1800ms, then 200ms fade-out
    const visibleTimer = setTimeout(() => setPhase("visible"), 200);
    const outTimer    = setTimeout(() => setPhase("out"),     2000);
    const closeTimer  = setTimeout(() => onClose(),            2200);

    return () => {
      clearTimeout(visibleTimer);
      clearTimeout(outTimer);
      clearTimeout(closeTimer);
    };
  }, [onClose]);

  const opacity = phase === "out" ? 0 : 1;
  const translateY = phase === "out" ? "8px" : "0";

  const isError = type === "error";

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        bottom: 32,
        left: "50%",
        transform: `translateX(-50%) translateY(${translateY})`,
        opacity,
        transition: "opacity 0.2s ease-out, transform 0.2s ease-out",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          background: isError ? "#B91C1C" : "#2D7A3A",
          color: "white",
          padding: "10px 20px",
          borderRadius: 100,
          fontSize: 14,
          fontWeight: 500,
          boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
          whiteSpace: "nowrap",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        {/* Icon: checkmark for success, × for error */}
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          {isError ? (
            <path
              d="M4 4L12 12M12 4L4 12"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M3 8L6.5 11.5L13 5"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
        {message}
      </div>
    </div>
  );
}
