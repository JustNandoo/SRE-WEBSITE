"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Poppins } from "next/font/google";
import localFont from "next/font/local";
import type { AnnouncementReleaseState } from "@/lib/finalAnnouncement";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--announcement-body" });
const akira = localFont({ src: "../../fonts/Akira.otf", variable: "--announcement-heading", display: "swap" });
type Org = { name: string; short: string; title: string; period: string; instagram?: string };
type Result = { name: string; result: "ACCEPTED" | "REJECTED"; division?: string | null; link?: string | null; formLink?: string | null };
type Phase = "idle" | "checking" | "sealed" | "revealing" | "result";
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

function Arrow({ back = false }: { back?: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" style={back ? { transform: "rotate(180deg)" } : undefined}><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" /></svg>;
}

function EnergyOrbit({ count }: { count?: number }) {
  const reduced = useReducedMotion();
  return <div className="energy-orbit" aria-hidden="true">
    <svg viewBox="0 0 240 240" fill="none">
      <circle className="orbit-outer" cx="120" cy="120" r="108" stroke="currentColor" strokeDasharray="2 16" />
      <circle className="orbit-middle" cx="120" cy="120" r="88" stroke="currentColor" strokeDasharray="100 30 6 30" />
      <circle cx="120" cy="120" r="70" stroke="currentColor" opacity=".2" />
      <g className="orbit-cross"><path d="M120 0v18M120 222v18M0 120h18M222 120h18" stroke="currentColor" /></g>
    </svg>
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={count ?? "mark"} initial={{ opacity: 0, y: reduced ? 0 : 16, filter: reduced ? "none" : "blur(5px)" }} animate={{ opacity: 1, y: 0, filter: reduced ? "none" : "blur(0px)" }} exit={{ opacity: 0, y: reduced ? 0 : -16 }} transition={{ duration: reduced ? .01 : .2 }}>
        {count ?? <svg viewBox="0 0 60 60" fill="none"><path d="M30 4v52M4 30h52M12 12l36 36M12 48l36-36" stroke="currentColor" strokeWidth="1.5" /></svg>}
      </motion.span>
    </AnimatePresence>
  </div>;
}

function Envelope({ opening }: { opening: boolean }) {
  return <div className={`decision-envelope ${opening ? "is-opening" : ""}`} aria-hidden="true">
    <div className="envelope-orbit envelope-orbit--one" />
    <div className="envelope-orbit envelope-orbit--two" />
    <div className="envelope-drawing">
      <div className="envelope-letter"><span /><span /><span /></div>
      <svg viewBox="0 0 320 200" fill="none">
        <path d="M1 1h318v198H1z" fill="#012e21" stroke="currentColor" />
        <path d="m1 199 159-104 159 104" fill="#032f23" stroke="currentColor" />
        <path d="M1 1v198M319 1v198" stroke="currentColor" />
      </svg>
      <svg className="envelope-flap" viewBox="0 0 320 200" fill="none"><path d="m1 1 159 106L319 1Z" fill="#073b2c" stroke="currentColor" /></svg>
      <div className="envelope-seal"><span>SRE</span></div>
    </div>
    <span className="envelope-scan" />
  </div>;
}

function Celebration() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let width = innerWidth, height = innerHeight, raf = 0;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const resize = () => {
      width = innerWidth; height = innerHeight;
      canvas.width = width * ratio; canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const colors = ["#fff0aa", "#d2bb70", "#f5f5ef", "#668c72"];
    const particles = Array.from({ length: innerWidth < 600 ? 100 : 180 }, (_, i) => {
      const left = i % 2 === 0;
      return { x: left ? -10 : width + 10, y: height * .66, vx: (left ? 1 : -1) * (3 + Math.random() * 9),
        vy: -8 - Math.random() * 12, angle: Math.random() * 6, spin: (Math.random() - .5) * .16,
        size: 3 + Math.random() * 6, delay: Math.floor(i / 60) * 850, color: colors[i % colors.length] };
    });
    const start = performance.now();
    let previous = start;
    const draw = (now: number) => {
      const elapsed = now - start;
      const delta = Math.min((now - previous) / 16.67, 2);
      previous = now;
      ctx.clearRect(0, 0, width, height);
      particles.forEach(p => {
        if (elapsed < p.delay) return;
        p.x += p.vx * delta; p.y += p.vy * delta;
        p.vy += .15 * delta; p.vx *= Math.pow(.994, delta); p.angle += p.spin * delta;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.globalAlpha = Math.min(1, Math.max(0, (8500 - elapsed) / 1800));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      });
      if (elapsed < 8500) raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="celebration-canvas" aria-hidden="true" />;
}

export default function Announcer({ org, initialReleaseState }: { org: Org; initialReleaseState: AnnouncementReleaseState }) {
  const [releaseState, setReleaseState] = useState(initialReleaseState);
  const [refreshing, setRefreshing] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [name, setName] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [count, setCount] = useState(3);
  const [countdown, setCountdown] = useState(4);
  const [result, setResult] = useState<Result | null>(null);
  const reducedMotion = useReducedMotion();
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const generation = useRef(0);
  const submitting = useRef(false);
  const statusRequest = useRef<AbortController | null>(null);

  const refreshReleaseState = useCallback(async () => {
    statusRequest.current?.abort();
    const controller = new AbortController();
    statusRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    setRefreshing(true);
    try {
      const response = await fetch("/api/announcement/status", { cache: "no-store", signal: controller.signal });
      const data = await response.json();
      if (statusRequest.current !== controller) return;
      const next: AnnouncementReleaseState = response.ok && ["released", "closed"].includes(data.state) ? data.state : "unavailable";
      setReleaseState(next);
      if (next !== "released") {
        generation.current++; request.current?.abort(); submitting.current = false;
        setPhase("idle"); setResult(null); setNotice(null);
      }
    } catch {
      if (statusRequest.current === controller) {
        setReleaseState("unavailable"); generation.current++; request.current?.abort();
        submitting.current = false; setPhase("idle"); setResult(null);
      }
    } finally {
      clearTimeout(timeout);
      if (statusRequest.current === controller) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(refreshReleaseState, 20000);
    const visible = () => { if (document.visibilityState === "visible") refreshReleaseState(); };
    document.addEventListener("visibilitychange", visible);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", visible); statusRequest.current?.abort(); statusRequest.current = null; };
  }, [refreshReleaseState]);

  useEffect(() => () => { generation.current++; request.current?.abort(); }, []);
  useEffect(() => {
    if (phase !== "checking") return;
    const timer = setInterval(() => setCount(value => Math.max(1, value - 1)), 700);
    return () => clearInterval(timer);
  }, [phase]);
  useEffect(() => {
    if (phase !== "sealed") return;
    const timer = setInterval(() => setCountdown(value => Math.max(0, value - 1)), 1000);
    const open = setTimeout(() => setPhase("revealing"), reducedMotion ? 1000 : 4000);
    return () => { clearInterval(timer); clearTimeout(open); };
  }, [phase, reducedMotion]);
  useEffect(() => {
    if (phase !== "revealing") return;
    const timer = setTimeout(() => setPhase("result"), reducedMotion ? 50 : 1000);
    return () => clearTimeout(timer);
  }, [phase, reducedMotion]);
  useEffect(() => {
    if (phase === "result") {
      window.scrollTo({ top: 0, behavior: "instant" });
      heading.current?.focus({ preventScroll: true });
    }
    if (phase === "idle" && notice) input.current?.focus({ preventScroll: true });
  }, [phase, notice]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (releaseState !== "released") return;
    if (submitting.current) return;
    const fullName = name.trim();
    if (fullName.length < 2) { setNotice("Tulis nama lengkap minimal 2 karakter."); input.current?.focus(); return; }
    submitting.current = true;
    const run = ++generation.current;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 14000);
    setNotice(null); setCount(3); setResult(null); setPhase("checking");
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
    const started = Date.now();
    try {
      const response = await fetch("/api/announcement/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: fullName }), signal: controller.signal });
      const data = await response.json();
      await pause(Math.max(0, (reducedMotion ? 150 : 2100) - (Date.now() - started)));
      if (run !== generation.current) return;
      if (data.status === "unreleased") {
        setReleaseState("closed"); setPhase("idle"); setResult(null); return;
      }
      if (!response.ok) throw new Error("request failed");
      if (data.status === "not_found") {
        setNotice("Data tidak ditemukan. Periksa kembali nama lengkapmu sesuai data pendaftaran, lalu coba lagi.");
        setPhase("idle"); return;
      }
      if (data.result !== "ACCEPTED" && data.result !== "REJECTED") throw new Error("invalid result");
      setResult({ ...data, name: data.name || fullName });
      setCountdown(4); setPhase("sealed");
    } catch {
      if (run === generation.current) { setNotice("Hasil belum dapat diakses. Periksa koneksimu dan coba kembali."); setPhase("idle"); }
    } finally { clearTimeout(timeout); if (run === generation.current) submitting.current = false; }
  }

  function reset() {
    generation.current++; request.current?.abort(); submitting.current = false;
    setPhase("idle"); setResult(null); setName(""); setNotice(null);
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
  }

  const transition = { duration: reducedMotion ? .01 : .45 };
  const panel = { initial: { opacity: 0, y: reducedMotion ? 0 : 18 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: reducedMotion ? 0 : -12 }, transition };
  const accepted = phase === "result" && result?.result === "ACCEPTED";

  return <div className={`final-announcement ${poppins.variable} ${akira.variable} ${reducedMotion ? "reduced-motion" : ""}`}>
    <section className={`announcement-stage ${accepted ? "is-accepted" : ""}`} aria-label="Pengumuman penerimaan anggota SRE PENS">
      <div className="announcement-backdrop" aria-hidden="true"><span /><span /><span /></div>
      {accepted && !reducedMotion && <Celebration />}
      <div className="announcement-shell">
        <div className="entry-masthead"><span>SRE PENS / OPEN RECRUITMENT</span><span>2026 — 2027</span></div>
        <AnimatePresence mode="wait" initial={false}>
          {releaseState !== "released" && <motion.section key="closed" className="entry" {...panel} aria-labelledby="announcement-closed-title">
            <header className="entry-header">
              <p className="entry-eyebrow">PENGUMUMAN HASIL WAWANCARA</p>
              <h1 id="announcement-closed-title" className="entry-title">{releaseState === "closed" ? <>BELUM<br /><span>DIRILIS.</span></> : <>BELUM<br /><span>TERSEDIA.</span></>}</h1>
              <p className="entry-description" role="status">{releaseState === "closed" ? "Pengumuman belum dirilis. Hasil penerimaan anggota SRE PENS akan tersedia di halaman ini setelah diumumkan oleh panitia." : "Pengumuman belum dapat diakses saat ini. Silakan periksa kembali beberapa saat lagi."}</p>
            </header>
            <button type="button" className="entry-submit" disabled={refreshing} onClick={refreshReleaseState}><span>{refreshing ? "Memeriksa pengumuman" : "Periksa pengumuman"}</span><Arrow /></button>
          </motion.section>}
          {releaseState === "released" && phase === "idle" && <motion.section key="entry" className="entry" aria-labelledby="announcement-title" {...panel} onAnimationComplete={() => { if (notice) input.current?.focus({ preventScroll: true }); }}>
            <header className="entry-header">
              <p className="entry-eyebrow">PENGUMUMAN AKHIR</p>
              <h1 id="announcement-title" className="entry-title">HASIL<br /><span>WAWANCARA.</span></h1>
              <p className="entry-description">Langkah berikutnya dimulai di sini. Masukkan nama lengkapmu untuk melihat hasil penerimaan anggota SRE PENS.</p>
            </header>
            <form className="entry-form" onSubmit={submit} noValidate>
              <div className="entry-label-row"><label htmlFor="nama"><span aria-hidden="true">01 /</span> Nama lengkap</label><span className="entry-required">Sesuai data pendaftaran</span></div>
              <input ref={input} id="nama" className="entry-input" value={name} onChange={event => setName(event.target.value)} placeholder="Tulis nama lengkapmu" autoComplete="name" maxLength={150} enterKeyHint="search" aria-describedby={notice ? "nama-notice nama-help" : "nama-help"} aria-invalid={notice?.startsWith("Data tidak ditemukan") || undefined} />
              {notice && <p id="nama-notice" className="entry-notice" role="alert">{notice}</p>}
              <button className="entry-submit" type="submit"><span>Lihat hasil seleksi</span><Arrow /></button>
              <p id="nama-help" className="entry-help">Gunakan nama lengkap yang tercantum pada formulir pendaftaran.</p>
            </form>
          </motion.section>}

          {phase === "checking" && <motion.section key="checking" className="verification" {...panel} aria-label="Memeriksa data pendaftaran">
            <div className="step-label"><span>01 / VERIFIKASI DATA</span><span>MOHON TUNGGU</span></div>
            <div className="verification-visual"><EnergyOrbit count={count} /></div>
            <p className="entry-eyebrow">MENYIAPKAN PENGUMUMAN UNTUK</p>
            <h2 className="participant-name">{name.trim()}</h2>
            <div className="verification-progress" aria-hidden="true"><span /></div>
            <p className="phase-description" role="status">Mencocokkan nama dengan data pendaftaran.</p>
          </motion.section>}

          {(phase === "sealed" || phase === "revealing") && <motion.section key="sealed" className={`sealed ${phase === "revealing" ? "is-revealing" : ""}`} {...panel} aria-label="Buka hasil seleksi">
            <div className="step-label"><span>02 / SURAT PENGUMUMAN</span><span>UNTUK {result?.name}</span></div>
            <div className="envelope-visual"><Envelope opening={phase === "revealing"} /></div>
            <p className="entry-eyebrow">HASIL SELEKSI TELAH TERSEDIA</p>
            <h2 className="phase-title">SATU LANGKAH<br /><span>LAGI.</span></h2>
            <p className="phase-description">Perjalananmu sampai di sini. Buka surat untuk melihat hasil akhirnya.</p>
            <button className="entry-submit" type="button" onClick={() => setPhase("revealing")} disabled={phase === "revealing"}><span>{phase === "revealing" ? "Membuka surat" : "Buka hasil sekarang"}</span><Arrow /></button>
            <p className="entry-help" role="status">{phase === "revealing" ? "Menampilkan hasil seleksi." : `Surat akan terbuka otomatis dalam ${countdown} detik.`}</p>
          </motion.section>}

          {phase === "result" && result && <motion.section key="result" className={`result-sheet ${accepted ? "result-sheet--accepted" : "result-sheet--rejected"}`} initial="hidden" animate="visible" exit={{ opacity: 0 }} onAnimationComplete={() => heading.current?.focus({ preventScroll: true })} variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: reducedMotion ? 0 : .14 } } }}>
            <motion.div className="step-label result-status" variants={{ hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0 } }}><span>03 / HASIL AKHIR</span><span>{accepted ? "DITERIMA" : "BELUM DITERIMA"}</span></motion.div>
            {accepted && <div className="result-emblem" aria-hidden="true"><EnergyOrbit /></div>}
            <motion.div className="result-title-block" variants={{ hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }}>
              <p className="entry-eyebrow">{accepted ? "BABAK BARU DIMULAI" : "TERIMA KASIH TELAH BERPROSES"}</p>
              <h2 className="phase-title result-title" ref={heading} tabIndex={-1}>{accepted ? <>SELAMAT<br /><span>BERGABUNG.</span></> : <>TETAP<br /><span>BERTUMBUH.</span></>}</h2>
            </motion.div>
            <motion.div className="result-identity" variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}>
              <span className="detail-label">NAMA LENGKAP</span><p className="participant-name">{result.name}</p>
              {accepted && result.division && <div className="division-placement"><span className="detail-label">DIVISI PENEMPATAN</span><strong>{result.division}</strong></div>}
            </motion.div>
            <motion.div className="result-message" variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}>
              {accepted ? <><p>Kamu lolos tahap wawancara dan resmi menjadi bagian dari <strong>{org.name}</strong>.</p><p>Mari bertukar gagasan, berkarya, dan mengambil peran dalam perjalanan energi terbarukan. Informasi selanjutnya akan disampaikan oleh panitia.</p></> : <><p>Saat ini kamu belum terpilih untuk bergabung sebagai anggota {org.short}.</p><p>Terima kasih atas waktu, gagasan, dan semangat yang kamu berikan selama seleksi. Semoga pengalaman ini menjadi bagian berharga dari perjalananmu. Sampai bertemu di kesempatan berikutnya.</p></>}
              {accepted && result.link && <a className="entry-submit" href={result.link} target="_blank" rel="noopener noreferrer"><span>Gabung grup anggota</span><Arrow /></a>}
              {accepted && result.formLink && <a className="entry-submit" href={result.formLink} target="_blank" rel="noopener noreferrer"><span>Isi formulir lanjutan</span><Arrow /></a>}
            </motion.div>
            <motion.div variants={{ hidden: { opacity: 0 }, visible: { opacity: 1 } }}><button type="button" className="return-link" onClick={reset}><Arrow back /><span>Kembali ke pencarian</span></button></motion.div>
          </motion.section>}
        </AnimatePresence>
        <footer className="entry-footer"><span>Society of Renewable Energy</span><span>PENS · Surabaya</span></footer>
      </div>
    </section>
  </div>;
}

