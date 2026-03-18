import { useNavigate } from "react-router-dom";
import Header from "../components/Header";

/**
 * Shown when the user navigates to an unknown route.
 */
export default function NotFoundScreen() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: "100svh",
        background: "#F8FAFB",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header showBack />
      <main
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 32,
          textAlign: "center",
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: "50%",
            background: "#E6F4F2",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 20,
          }}
        >
          <span style={{ fontSize: 28, fontWeight: 700, color: "#1A7A6E" }}>
            404
          </span>
        </div>
        <h1
          style={{
            fontSize: 22,
            fontWeight: 700,
            color: "#111827",
            margin: "0 0 8px",
          }}
        >
          Page not found
        </h1>
        <p
          style={{
            fontSize: 15,
            color: "#6B7280",
            margin: "0 0 24px",
            maxWidth: 340,
            lineHeight: 1.5,
          }}
        >
          The page you're looking for doesn't exist or may have been moved.
        </p>
        <button className="btn-primary" onClick={() => navigate("/")}>
          Go home
        </button>
      </main>
    </div>
  );
}
