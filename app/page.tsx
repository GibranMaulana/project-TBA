import Link from "next/link";

const features = [
  {
    href: "/dfa-testing",
    title: "DFA Testing",
    description:
      "Input sebuah DFA kemudian test dengan string apakah diterima atau ditolak. Lihat step-by-step transisi dan visualisasi diagram state.",
    gradient: "linear-gradient(135deg, #6c63ff22, #6c63ff08)",
    borderColor: "#6c63ff",
  },
  {
    href: "/regex-to-nfa",
    title: "Regex → NFA",
    description:
      "Konversi Regular Expression menjadi NFA menggunakan Thompson's Construction. Test string pada NFA maupun regex.",
    gradient: "linear-gradient(135deg, #a855f722, #a855f708)",
    borderColor: "#a855f7",
  },
  {
    href: "/nfa-to-regex",
    title: "NFA → Regex",
    description:
      "Konversi NFA (termasuk ε-NFA) menjadi Regular Expression menggunakan algoritma State Elimination. Lihat proses eliminasi step-by-step.",
    gradient: "linear-gradient(135deg, #ec489922, #ec489908)",
    borderColor: "#ec4899",
  },
  {
    href: "/dfa-minimization",
    title: "DFA Minimization",
    description:
      "Minimisasi DFA menggunakan Hopcroft's Algorithm. Hapus unreachable states dan merge equivalent states.",
    gradient: "linear-gradient(135deg, #10b98122, #10b98108)",
    borderColor: "#10b981",
  },
  {
    href: "/dfa-equivalence",
    title: "DFA Equivalence",
    description:
      "Bandingkan dua DFA untuk menentukan apakah keduanya equivalen. Tampilkan counterexample jika berbeda.",
    gradient: "linear-gradient(135deg, #f59e0b22, #f59e0b08)",
    borderColor: "#f59e0b",
  },
];

export default function Home() {
  return (
    <div style={{ maxWidth: 900 }}>
      {/* Header */}
      <div style={{ marginBottom: 40 }}>
        <h1
          style={{
            fontSize: 36,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            marginBottom: 8,
          }}
        >
          <span className="gradient-text">TBA</span> Lab
        </h1>
        <p
          style={{
            fontSize: 16,
            color: "var(--text-secondary)",
            lineHeight: 1.6,
            maxWidth: 600,
          }}
        >
          Program interaktif untuk mata kuliah{" "}
          <strong style={{ color: "var(--text-primary)" }}>
            Teori Bahasa & Automata
          </strong>
          . Pilih salah satu fitur di bawah untuk memulai.
        </p>
      </div>

      {/* Feature Cards Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 20,
        }}
      >
        {features.map((f, i) => (
          <Link
            key={f.href}
            href={f.href}
            style={{
              textDecoration: "none",
              color: "inherit",
              animationDelay: `${i * 0.1}s`,
              animationFillMode: "backwards",
            }}
            className="animate-fade-in"
          >
            <div
              className="glass-card"
              style={{
                padding: 28,
                height: "100%",
                background: f.gradient,
                borderColor: `${f.borderColor}30`,
                cursor: "pointer",
              }}
            >
              <h2
                style={{
                  fontSize: 20,
                  fontWeight: 700,
                  marginBottom: 8,
                }}
              >
                {f.title}
              </h2>
              <p
                style={{
                  fontSize: 14,
                  color: "var(--text-secondary)",
                  lineHeight: 1.7,
                  margin: 0,
                }}
              >
                {f.description}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Footer Info */}
      <div
        style={{
          marginTop: 40,
          padding: "20px 24px",
          background: "var(--bg-secondary)",
          borderRadius: "var(--radius-md)",
          border: "1px solid var(--border)",
          fontSize: 13,
          color: "var(--text-muted)",
          lineHeight: 1.8,
        }}
      >
        <strong style={{ color: "var(--text-secondary)" }}>Algoritma yang digunakan:</strong>
        <br />
        • DFA Simulation — O(n) direct simulation
        <br />
        • Thompson&apos;s Construction — Regex → ε-NFA
        <br />
        • State Elimination — DFA/NFA → Regex
        <br />
        • Hopcroft&apos;s Algorithm — Partition refinement untuk minimisasi
        <br />
        • Product Construction — BFS untuk equivalence checking
      </div>
    </div>
  );
}
