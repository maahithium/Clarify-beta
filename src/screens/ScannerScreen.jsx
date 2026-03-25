import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { db } from "../firebase";

/* ─── Barcode formats to support (product barcodes used on UK packaging) ─────── */
const FORMATS_TO_SUPPORT = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_93,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.QR_CODE,
];

/* ─── Audio beep via Web Audio API ─────────────────────────────────────────── */
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Silently ignore audio failures
  }
}

export default function ScannerScreen() {
  const navigate = useNavigate();
  const scannerRef = useRef(null);
  const html5QrcodeRef = useRef(null);
  const scannedRef = useRef(false);

  // Rectangular scan box: wider than tall, which works better for 1D barcodes
  // (EAN-13, UPC-A, etc.). Clamped so it fits comfortably on narrow phones.
  // We compute this once on mount; the scanner can't be resized live without a restart.
  const scanBoxWidth = Math.min(300, window.innerWidth - 48);
  const scanBoxHeight = Math.round(scanBoxWidth * 0.55);

  const [status, setStatus] = useState("loading"); // "loading" | "ready" | "denied" | "error"
  const [flash, setFlash] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [torchSupported, setTorchSupported] = useState(false);
  const torchTrackRef = useRef(null);

  /* ── Start scanner on mount ───────────────────────────────────────────── */
  useEffect(() => {
    let isActive = true;

    const scanner = new Html5Qrcode("scanner-viewport", {
      formatsToSupport: FORMATS_TO_SUPPORT,
    });
    html5QrcodeRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: scanBoxWidth, height: scanBoxHeight },
          aspectRatio: 1.333,
        },
        (decodedText) => {
          if (isActive) onScanSuccess(decodedText);
        },
        () => {} // ignore scan errors (partial reads etc.)
      )
      .then(() => {
        if (!isActive) {
          // Component unmounted while scanner was starting (React StrictMode)
          scanner.stop().then(() => scanner.clear()).catch(() => {});
          return;
        }
        setStatus("ready");
        // Check torch support
        try {
          const track = scanner.getRunningTrackCameraCapabilities?.();
          if (track && typeof track.torchFeature === "function") {
            const torchFeat = track.torchFeature();
            if (torchFeat && torchFeat.isSupported()) {
              setTorchSupported(true);
              torchTrackRef.current = torchFeat;
            }
          }
        } catch {
          // Torch not supported
        }
      })
      .catch((err) => {
        if (!isActive) return;
        if (
          err &&
          (String(err).includes("Permission") ||
            String(err).includes("NotAllowed") ||
            String(err).includes("denied"))
        ) {
          setStatus("denied");
        } else {
          setStatus("error");
        }
      });

    return () => {
      isActive = false;
      try {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      } catch {
        // Scanner not yet in scanning state — cleanup is handled in .then() above
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function stopScanner() {
    try {
      if (html5QrcodeRef.current) {
        await html5QrcodeRef.current.stop();
        html5QrcodeRef.current.clear();
      }
    } catch {
      // ignore
    }
  }

  async function onScanSuccess(barcode) {
    if (scannedRef.current) return;
    scannedRef.current = true;

    playBeep();
    setFlash(true);
    setTimeout(() => setFlash(false), 200);

    await stopScanner();

    // Firestore lookup by barcode document ID (O(1) — no index needed)
    try {
      const barcodeSnap = await getDoc(doc(db, "barcodes", barcode));
      if (barcodeSnap.exists()) {
        navigate("/result/" + barcodeSnap.data().productId);
      } else {
        navigate("/result/not-found?barcode=" + encodeURIComponent(barcode));
      }
    } catch {
      navigate("/result/not-found?barcode=" + encodeURIComponent(barcode));
    }
  }

  async function toggleTorch() {
    if (!torchTrackRef.current) return;
    try {
      const next = !torchOn;
      await torchTrackRef.current.apply({ torch: next });
      setTorchOn(next);
    } catch {
      // ignore
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#0D1117",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        overflow: "hidden",
      }}
    >
      {/* White flash overlay */}
      {flash && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            background: "white",
            zIndex: 50,
            pointerEvents: "none",
            opacity: 0.7,
          }}
        />
      )}

      {/* Top bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 64,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 16px",
          zIndex: 20,
        }}
      >
        {/* Back button */}
        <button
          onClick={() => { stopScanner(); navigate(-1); }}
          aria-label="Go back"
          style={{
            background: "rgba(255,255,255,0.12)",
            border: "none",
            borderRadius: 8,
            width: 40,
            height: 40,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: "white",
            transition: "background 0.15s",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.22)")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M12.5 15L7.5 10L12.5 5"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Torch button */}
        {torchSupported && (
          <button
            onClick={toggleTorch}
            aria-label={torchOn ? "Turn off torch" : "Turn on torch"}
            style={{
              background: torchOn ? "rgba(26,122,110,0.8)" : "rgba(255,255,255,0.12)",
              border: "none",
              borderRadius: 8,
              width: 40,
              height: 40,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "white",
              transition: "background 0.15s",
            }}
          >
            {/* Flashlight icon */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path
                d="M8 2L6 8H18L16 2H8Z"
                stroke="white"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M6 8L9 20H15L18 8"
                stroke="white"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M12 11V17" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        )}

        {!torchSupported && <div style={{ width: 40 }} />}
      </div>

      {/* Camera viewport (html5-qrcode will render here) */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          id="scanner-viewport"
          ref={scannerRef}
          style={{ width: "100%", height: "100%" }}
        />
      </div>

      {/* Overlay with viewfinder cutout */}
      {status === "ready" && (
        <>
          {/* Dark overlay using 4 panels */}
          <ViewfinderOverlay width={scanBoxWidth} height={scanBoxHeight} />

          {/* L-shaped corner brackets */}
          <CornerBrackets width={scanBoxWidth} height={scanBoxHeight} />

          {/* Scanning line */}
          <div
            style={{
              position: "absolute",
              width: scanBoxWidth,
              height: scanBoxHeight,
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              overflow: "hidden",
              pointerEvents: "none",
              zIndex: 10,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                height: 2,
                background:
                  "linear-gradient(90deg, transparent 0%, #1A7A6E 30%, #1A7A6E 70%, transparent 100%)",
                boxShadow: "0 0 8px rgba(26,122,110,0.8)",
              }}
              className="animate-scan"
            />
          </div>
        </>
      )}

      {/* Loading state */}
      {status === "loading" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            zIndex: 30,
          }}
        >
          <div
            style={{
              width: 40,
              height: 40,
              border: "3px solid rgba(255,255,255,0.2)",
              borderTopColor: "#1A7A6E",
              borderRadius: "50%",
              animation: "spin 0.8s linear infinite",
            }}
          />
          <p style={{ color: "white", fontSize: 16 }}>Starting camera…</p>
        </div>
      )}

      {/* Camera denied */}
      {status === "denied" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 32,
            gap: 16,
            zIndex: 30,
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.08)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
              <path
                d="M3 3L21 21M10.5 10.5A3 3 0 0013.5 13.5M9 9C7.343 9.916 6 11.814 6 14a6 6 0 006 6c2.186 0 4.084-1.343 5-3M14.121 9.879A4 4 0 0118 14"
                stroke="rgba(255,255,255,0.7)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p style={{ color: "white", fontSize: 18, fontWeight: 600, margin: 0, textAlign: "center" }}>
            Camera access needed
          </p>
          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 14, margin: 0, textAlign: "center" }}>
            Please allow camera access in your browser settings to scan barcodes.
          </p>
          <button
            className="btn-primary"
            style={{ marginTop: 8 }}
            onClick={() => navigate(-1)}
          >
            Go back
          </button>
        </div>
      )}

      {/* Generic error */}
      {status === "error" && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 32,
            gap: 16,
            zIndex: 30,
          }}
        >
          <p style={{ color: "white", fontSize: 18, fontWeight: 600, margin: 0 }}>
            Scanner unavailable
          </p>
          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 14, margin: 0, textAlign: "center" }}>
            Could not load the scanner library. Please check your connection.
          </p>
          <button className="btn-primary" onClick={() => navigate(-1)}>
            Go back
          </button>
        </div>
      )}

      {/* Instruction text */}
      {status === "ready" && (
        <div
          style={{
            position: "absolute",
            bottom: 80,
            left: 0,
            right: 0,
            textAlign: "center",
            zIndex: 15,
            pointerEvents: "none",
          }}
        >
          <p style={{ color: "white", fontSize: 16, margin: 0, fontWeight: 400 }}>
            Point at a barcode
          </p>
        </div>
      )}
    </div>
  );
}

/* ─── Helpers ───────────────────────────────────────────────────────────────── */

function ViewfinderOverlay({ width, height }) {
  const vw = width;
  const vh = height;

  const overlayStyle = {
    position: "absolute",
    background: "rgba(13,17,23,0.82)",
    zIndex: 5,
    pointerEvents: "none",
  };

  return (
    <>
      {/* Top */}
      <div
        style={{
          ...overlayStyle,
          top: 0,
          left: 0,
          right: 0,
          bottom: `calc(50% + ${vh / 2}px)`,
        }}
      />
      {/* Bottom */}
      <div
        style={{
          ...overlayStyle,
          top: `calc(50% + ${vh / 2}px)`,
          left: 0,
          right: 0,
          bottom: 0,
        }}
      />
      {/* Left */}
      <div
        style={{
          ...overlayStyle,
          top: `calc(50% - ${vh / 2}px)`,
          left: 0,
          width: `calc(50% - ${vw / 2}px)`,
          height: vh,
        }}
      />
      {/* Right */}
      <div
        style={{
          ...overlayStyle,
          top: `calc(50% - ${vh / 2}px)`,
          right: 0,
          left: `calc(50% + ${vw / 2}px)`,
          height: vh,
        }}
      />
    </>
  );
}

function CornerBrackets({ width, height }) {
  const arm = 24;
  const stroke = 3;
  const color = "#1A7A6E";
  const offset = -2;
  const halfW = width / 2;
  const halfH = height / 2;

  const baseStyle = {
    position: "absolute",
    width: arm,
    height: arm,
    zIndex: 15,
    pointerEvents: "none",
  };

  const corners = [
    // top-left
    {
      top: `calc(50% - ${halfH}px + ${offset}px)`,
      left: `calc(50% - ${halfW}px + ${offset}px)`,
      borderTop: `${stroke}px solid ${color}`,
      borderLeft: `${stroke}px solid ${color}`,
    },
    // top-right
    {
      top: `calc(50% - ${halfH}px + ${offset}px)`,
      right: `calc(50% - ${halfW}px + ${offset}px)`,
      borderTop: `${stroke}px solid ${color}`,
      borderRight: `${stroke}px solid ${color}`,
    },
    // bottom-left
    {
      bottom: `calc(50% - ${halfH}px + ${offset}px)`,
      left: `calc(50% - ${halfW}px + ${offset}px)`,
      borderBottom: `${stroke}px solid ${color}`,
      borderLeft: `${stroke}px solid ${color}`,
    },
    // bottom-right
    {
      bottom: `calc(50% - ${halfH}px + ${offset}px)`,
      right: `calc(50% - ${halfW}px + ${offset}px)`,
      borderBottom: `${stroke}px solid ${color}`,
      borderRight: `${stroke}px solid ${color}`,
    },
  ];

  return (
    <>
      {corners.map((style, i) => (
        <div key={i} style={{ ...baseStyle, ...style }} />
      ))}
    </>
  );
}
