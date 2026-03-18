import Header from "../components/Header";

const KOFI_URL = "https://ko-fi.com/clarify";

export default function DonateScreen() {
  return (
    <div
      style={{
        minHeight: "100svh",
        background: "#F8FAFB",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <Header showBack title="Support Clarify" />

      <main
        style={{
          flex: 1,
          maxWidth: 600,
          width: "100%",
          margin: "0 auto",
          padding: "40px 16px 64px",
        }}
      >
        {/* Heart icon */}
        <div style={{ display: "flex", justifyContent: "center", marginBottom: 24 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              background: "#FFF1F2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="36" height="36" viewBox="0 0 24 24" fill="#BE123C">
              <path d="M12 21.593c-5.63-5.539-11-10.297-11-14.402 0-3.791 3.068-5.191 5.281-5.191 1.312 0 4.151.501 5.719 4.457 1.59-3.968 4.464-4.447 5.726-4.447 2.54 0 5.274 1.621 5.274 5.181 0 4.069-5.136 8.625-11 14.402z" />
            </svg>
          </div>
        </div>

        {/* Heading */}
        <h1
          style={{
            fontSize: 26,
            fontWeight: 700,
            color: "#111827",
            textAlign: "center",
            margin: "0 0 12px",
          }}
        >
          Support Clarify
        </h1>
        <p
          style={{
            fontSize: 16,
            color: "#6B7280",
            textAlign: "center",
            lineHeight: 1.6,
            margin: "0 0 36px",
          }}
        >
          Clarify is a free, open-source recycling guidance app built for UK residents. Your
          donation helps keep the app running, the database growing, and the planet a little
          greener. 🌱
        </p>

        {/* Benefit cards */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            marginBottom: 36,
          }}
        >
          {[
            {
              icon: "🗄️",
              title: "Grow the database",
              desc: "Add thousands more UK products with accurate recycling data.",
            },
            {
              icon: "🔧",
              title: "Keep it maintained",
              desc: "Cover hosting costs and keep recycling rules up to date as councils change.",
            },
            {
              icon: "✨",
              title: "New features",
              desc: "Help fund AI-powered recycling tips and postcode-level guidance.",
            },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="card-base"
              style={{ padding: "16px 20px", display: "flex", gap: 16, alignItems: "flex-start" }}
            >
              <span style={{ fontSize: 24, lineHeight: 1, marginTop: 2 }}>{icon}</span>
              <div>
                <p style={{ margin: "0 0 4px", fontWeight: 600, fontSize: 15, color: "#111827" }}>
                  {title}
                </p>
                <p style={{ margin: 0, fontSize: 14, color: "#6B7280", lineHeight: 1.5 }}>
                  {desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Donate button */}
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            background: "#FF5E5B",
            color: "white",
            fontWeight: 700,
            fontSize: 16,
            padding: "14px 28px",
            borderRadius: 12,
            textDecoration: "none",
            width: "100%",
            boxSizing: "border-box",
            transition: "background 0.15s, transform 0.1s",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "#e54e4b")}
          onMouseLeave={e => (e.currentTarget.style.background = "#FF5E5B")}
          onMouseDown={e => (e.currentTarget.style.transform = "scale(0.97)")}
          onMouseUp={e => (e.currentTarget.style.transform = "scale(1)")}
        >
          {/* Ko-fi cup icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M18 8h1a4 4 0 010 8h-1"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M2 8h16v9a4 4 0 01-4 4H6a4 4 0 01-4-4V8z"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line x1="6" y1="1" x2="6" y2="4" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <line x1="10" y1="1" x2="10" y2="4" stroke="white" strokeWidth="2" strokeLinecap="round" />
            <line x1="14" y1="1" x2="14" y2="4" stroke="white" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Buy me a coffee on Ko-fi
        </a>

        <p
          style={{
            fontSize: 13,
            color: "#6B7280",
            textAlign: "center",
            margin: "16px 0 0",
            lineHeight: 1.5,
          }}
        >
          You&apos;ll be taken to Ko-fi to complete your donation securely. Every contribution,
          no matter the size, makes a real difference. Thank you! ♥
        </p>
      </main>
    </div>
  );
}
