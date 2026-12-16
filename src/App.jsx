import { lazy, Suspense } from "react";
import { HashRouter, Routes, Route } from "react-router-dom";
import { SpeedInsights } from "@vercel/speed-insights/react";
import ErrorBoundary from "./components/ErrorBoundary";
import HomeScreen from "./screens/HomeScreen";
import NotFoundScreen from "./screens/NotFoundScreen";

// Load heavier screens on demand: the camera library and admin tools are not
// needed on the home page.
const ScannerScreen = lazy(() => import("./screens/ScannerScreen"));
const ResultScreen = lazy(() => import("./screens/ResultScreen"));
const AdminScreen = lazy(() => import("./screens/AdminScreen"));
const DonateScreen = lazy(() => import("./screens/DonateScreen"));

export default function App() {
  return (
    <ErrorBoundary>
      <HashRouter>
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<HomeScreen />} />
            <Route path="/scanner" element={<ScannerScreen />} />
            <Route path="/result/not-found" element={<ResultScreen />} />
            <Route path="/result/:productId" element={<ResultScreen />} />
            <Route path="/admin" element={<AdminScreen />} />
            <Route path="/donate" element={<DonateScreen />} />
            <Route path="*" element={<NotFoundScreen />} />
          </Routes>
        </Suspense>
      </HashRouter>
      <SpeedInsights />
    </ErrorBoundary>
  );
}
