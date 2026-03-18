import { useEffect, useState } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { db } from "./firebase";
import { seedDatabase } from "./seedDatabase";
import ErrorBoundary from "./components/ErrorBoundary";
import HomeScreen from "./screens/HomeScreen";
import ScannerScreen from "./screens/ScannerScreen";
import ResultScreen from "./screens/ResultScreen";
import AdminScreen from "./screens/AdminScreen";
import DonateScreen from "./screens/DonateScreen";
import NotFoundScreen from "./screens/NotFoundScreen";

export default function App() {
  const [seeding, setSeeding] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => setSeeding(false), 5000);
    seedDatabase(db).finally(() => {
      clearTimeout(timeout);
      setSeeding(false);
    });
  }, []);

  if (seeding) {
    return (
      <div
        style={{
          height: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F8FAFB",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 36,
              height: 36,
              border: "3px solid #E6F4F2",
              borderTopColor: "#1A7A6E",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          <p style={{ color: "#9CA3AF", fontSize: 14, margin: 0 }}>Loading Clarify…</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <HashRouter>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="/scanner" element={<ScannerScreen />} />
          <Route path="/result/not-found" element={<ResultScreen />} />
          <Route path="/result/:productId" element={<ResultScreen />} />
          <Route path="/admin" element={<AdminScreen />} />
          <Route path="/donate" element={<DonateScreen />} />
          <Route path="*" element={<NotFoundScreen />} />
        </Routes>
      </HashRouter>
      <SpeedInsights />
    </ErrorBoundary>
  );
}
