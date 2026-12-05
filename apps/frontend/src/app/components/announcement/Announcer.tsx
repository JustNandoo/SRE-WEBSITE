"use client";
import { FormEvent, useEffect, useRef, useState } from "react";

type Org = { name: string; short: string; title: string; period: string; instagram?: string };
type Res = { name: string; result: "ACCEPTED" | "REJECTED"; division?: string | null; link: string | null; formLink: string | null; isSample: boolean };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current!, ctx = c.getContext("2d")!;
    const dpr = window.devicePixelRatio || 1;
    const W = (c.width = innerWidth * dpr), H = (c.height = innerHeight * dpr);
    const cols = ["#ffd43b", "#1faa6b", "#c9f3dc", "#ffffff", "#7ee2a8"];
    const ps = Array.from({ length: 140 }, () => ({
      x: W / 2, y: H * 0.45, vx: (Math.random() - 0.5) * 22 * dpr, vy: (-Math.random() * 20 - 6) * dpr,
      s: (6 + Math.random() * 8) * dpr, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, col: cols[(Math.random() * cols.length) | 0]
    }));
    let raf = 0; const t0 = performance.now();
    const tick = (t: number) => {
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p) => {
        p.vy += 0.45 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.col; ctx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6); ctx.restore();
      });
      if (t - t0 < 4500) raf = requestAnimationFrame(tick); else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} className="confetti" aria-hidden="true" />;
}

const Bolt = () => (
  <svg viewBox="0 0 24 24" fill="#0a3a2b" aria-hidden="true">
    <path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z" />
  </svg>
);

function WindTurbine({ size = 120, speed = "16s", className = "" }: { size?: number; speed?: string; className?: string }) {
  return (
    <div className={`turbine ${className}`} style={{ width: size, height: size * 1.6 }}>
      <svg viewBox="0 0 100 160" className="turbine-svg" fill="none" xmlns="http://www.w3.org/2000/svg">
        <polygon points="48,55 52,55 55,160 45,160" fill="currentColor" opacity="0.6" />
        <circle cx="50" cy="55" r="4.5" fill="currentColor" />
        <g className="turbine-blades" style={{ transformOrigin: "50px 55px", animationDuration: speed }}>
          <path d="M50,55 Q52.5,30 50,4 Q47.5,30 50,55" fill="currentColor" opacity="0.9" />
          <g transform="rotate(120 50 55)">
            <path d="M50,55 Q52.5,30 50,4 Q47.5,30 50,55" fill="currentColor" opacity="0.9" />
          </g>
          <g transform="rotate(240 50 55)">
            <path d="M50,55 Q52.5,30 50,4 Q47.5,30 50,55" fill="currentColor" opacity="0.9" />
          </g>
          <circle cx="50" cy="55" r="2.5" fill="var(--accent)" />
        </g>
      </svg>
    </div>
  );
}

function BackgroundDecorations() {
  return (
    <div className="bg-decorations" aria-hidden="true">
      <div className="ambient-orb orb-1" />
      <div className="ambient-orb orb-2" />
      <div className="ambient-orb orb-3" />
      <div className="sparkle sp-1" />
      <div className="sparkle sp-2" />
      <div className="sparkle sp-3" />
      <div className="sparkle sp-4" />
      <div className="sparkle sp-5" />
      <div className="turbines-layer">
        <WindTurbine className="tb-left" size={135} speed="14s" />
        <WindTurbine className="tb-mid-left" size={85} speed="20s" />
        <WindTurbine className="tb-mid-right" size={100} speed="17s" />
        <WindTurbine className="tb-right" size={145} speed="12s" />
      </div>
    </div>
  );
}

export default function Announcer({ org, demo }: { org: Org; demo: boolean }) {
  const [phase, setPhase] = useState<"idle" | "counting" | "result">("idle");
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [needCode, setNeedCode] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [count, setCount] = useState(3);
  const [res, setRes] = useState<Res | null>(null);
  const [open, setOpen] = useState(false);
  const [openCountdown, setOpenCountdown] = useState(5);
  const head = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (open) head.current?.focus(); }, [open]);

  // Hitung mundur 5 detik untuk amplop keputusan sebelum terbuka
  useEffect(() => {
    if (phase === "result" && !open) {
      setOpenCountdown(5);
      const interval = setInterval(() => {
        setOpenCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setOpen(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [phase, open]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const n = name.trim();
    if (n.length < 2) return setNotice("Tulis nama lengkap minimal 2 karakter.");
    if (needCode && code.trim().length < 2) return setNotice("Masukkan NRP kamu.");
    setNotice(null); setPhase("counting");
    const req = fetch("/api/announcement/check", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: n, code: needCode ? code.trim() : undefined })
    }).then(async (r) => ({ ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) })).catch(() => null);
    for (let i = 3; i >= 1; i--) { setCount(i); await sleep(900); }
    const out = await req;
    if (!out || !out.ok) {
      setPhase("idle");
      return setNotice(out?.status === 429 ? "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." : "Koneksi bermasalah. Coba lagi.");
    }
    if (out.d.status === "need_code") {
      setNeedCode(true); setPhase("idle");
      return setNotice("Ada lebih dari satu peserta dengan nama ini. Masukkan NRP kamu.");
    }
    if (out.d.status === "not_found") {
      setPhase("idle");
      return setNotice("Data tidak ditemukan. Periksa kembali nama lengkapmu sesuai data pendaftaran, lalu coba lagi.");
    }
    setRes({ ...out.d, name: out.d.name || n }); setOpen(false); setPhase("result");
  }
  function reset() { setPhase("idle"); setName(""); setCode(""); setNeedCode(false); setRes(null); setOpen(false); setNotice(null); }

  return (
    <div className="final-announcement"><main className="stage">
      <BackgroundDecorations />
      <div className="rays" aria-hidden="true" />

      <div className="wrap">
        {phase === "idle" && (
          <>
            {/* Banner Utama SRE */}
            <div className="hero-banner-wrapper">
              <div className="hero-banner-frame">
                <img
                  src="/sre-banner.jpg"
                  alt="Society of Renewable Energy"
                  className="hero-banner-img"
                  loading="eager"
                />
              </div>
            </div>

            {/* Badge Kategori & Judul */}
            <div className="badge-tag">
              <span className="badge-icon">⚡</span>
              <span>PENGUMUMAN SELEKSI RESMI</span>
            </div>

            <h1>{org.title}</h1>
            <p className="sub">{org.period} — Ketik nama lengkapmu untuk melihat hasil akhir wawancara.</p>

            {/* Panel Form Pencarian */}
            <form className="panel" onSubmit={submit} noValidate>
              {notice && <p className="notice" role="alert">{notice}</p>}

              <div className="field-group">
                <label htmlFor="nama">
                  <span className="label-icon">👤</span> Nama Lengkap
                </label>
                <input
                  id="nama"
                  className="field"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Masukkan nama lengkap kamu"
                  autoComplete="name"
                  maxLength={150}
                  enterKeyHint="search"
                />
              </div>

              {needCode && (
                <div className="field-group" style={{ marginTop: 14 }}>
                  <label htmlFor="kode">
                    <span className="label-icon">🔖</span> NRP
                  </label>
                  <input
                    id="kode"
                    className="field"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Contoh: 3122500001"
                    maxLength={30}
                    autoCapitalize="characters"
                  />
                </div>
              )}

              <button className="btn" type="submit">
                <span>Lihat Hasil Seleksi</span>
                <span className="btn-arrow" aria-hidden="true">→</span>
              </button>
            </form>

            {/* Tips & Informasi Keamanan */}
            <div className="info-card">
              <div className="info-row">
                <span className="info-icon">💡</span>
                <p><strong>Tips:</strong> Pastikan penulisan nama lengkap persis sesuai formulir pendaftaran.</p>
              </div>
            </div>
          </>
        )}

        {phase === "counting" && (
          <div className="count-card" role="status" aria-live="polite">
            <div className="hero-banner-wrapper" style={{ maxWidth: 280, margin: "0 auto 16px" }}>
              <div className="hero-banner-frame">
                <img src="/sre-banner.jpg" alt="SRE" className="hero-banner-img" />
              </div>
            </div>
            <p className="org" style={{ fontSize: "1.05rem" }}>Membuka hasil seleksi untuk</p>
            <p className="who" style={{ margin: "4px 0 12px" }}>{name.trim()}</p>
            <div className="count" key={count}>
              <span aria-label={`Hitung mundur ${count}`}>{count}</span>
            </div>
            <p className="sub" style={{ margin: 0, fontSize: "0.85rem" }}>Memverifikasi data pengumuman...</p>
          </div>
        )}

        {phase === "result" && res && (
          <>
            {open && res.result === "ACCEPTED" && <Confetti />}
            <div className={`flip ${open ? "open" : ""}`}>
              <div className="flip-in">
                {/* Bagian depan kartu sebelum terbuka (Amplop Resmi) */}
                <div
                  className="face front"
                  aria-hidden={open}
                  onClick={() => setOpen(true)}
                  style={{ cursor: "pointer" }}
                  title="Klik untuk langsung membuka amplop"
                  role="button"
                  tabIndex={open ? -1 : 0}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setOpen(true); }}
                >
                  <img src="/sre-banner.jpg" alt="" className="front-banner-mini" />
                  <div className="seal"><Bolt /></div>
                  <div className="front-title">SURAT KEPUTUSAN HASIL SELEKSI</div>
                  <div className="front-sub">{org.name}</div>
                  <span className="tag" style={{ marginTop: 10 }}>{org.period}</span>

                  {/* Indikator Hitung Mundur 5 Detik */}
                  <div className="envelope-timer">
                    <span className="envelope-timer-dot" />
                    <span>Membuka amplop dalam <strong>{openCountdown}</strong> detik...</span>
                  </div>
                  <span className="click-hint">Klik kartu untuk langsung membuka</span>
                </div>

                {/* Bagian isi hasil kelulusan */}
                <div className={`face back ${res.result === "ACCEPTED" ? "yes" : "no"}`} aria-live="polite" aria-hidden={!open}>
                  {res.isSample && <span className="tag">DATA CONTOH · BUKAN HASIL RESMI</span>}
                  <p className="who">{res.name}</p>
                  {res.result === "ACCEPTED" ? (
                    <>
                      <h2 className="big" ref={head} tabIndex={-1}>Selamat, kamu diterima!</h2>
                      {res.division && (
                        <div style={{ margin: "10px 0 16px" }}>
                          <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--ink)", opacity: 0.75, textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 5 }}>
                            Divisi Diterima
                          </span>
                          <span style={{ display: "inline-block", background: "var(--brand)", color: "#fff", fontWeight: 800, padding: "6px 18px", borderRadius: 99, fontSize: "1rem", boxShadow: "0 4px 14px rgba(31,170,107,0.35)" }}>
                            {res.division}
                          </span>
                        </div>
                      )}
                      <p>Kamu resmi menjadi bagian dari <strong>{org.name}</strong>. Selamat bergabung dan berkarya bersama untuk energi terbarukan!</p>
                      {res.link && <a className="btn green" href={res.link} target="_blank" rel="noopener noreferrer">Gabung Grup WhatsApp</a>}
                      {res.formLink && <a className="btn" style={{ marginTop: 10 }} href={res.formLink} target="_blank" rel="noopener noreferrer">Isi Formulir Lanjutan</a>}
                      {!res.link && !res.formLink && <p>Panitia akan segera menghubungimu untuk informasi selanjutnya.</p>}
                    </>
                  ) : (
                    <>
                      <h2 className="big" ref={head} tabIndex={-1}>Maaf, belum beruntung</h2>
                      <p>Terima kasih banyak sudah berani mendaftar dan meluangkan waktu serta tenaga untuk proses seleksi. Usahamu sangat kami hargai.</p>
                      <p>Ini bukan akhir. Teruslah belajar, berkembang, dan kami berharap bisa bertemu lagi di kesempatan berikutnya!</p>
                      {org.instagram && <a className="btn green" href={org.instagram} target="_blank" rel="noopener noreferrer">Ikuti Kegiatan {org.short}</a>}
                    </>
                  )}
                </div>
              </div>
            </div>
            <button className="btn ghost" onClick={reset} style={{ marginTop: 22 }}>
              ← Cari nama lain
            </button>
          </>
        )}
      </div>
    </main></div>
  );
}

