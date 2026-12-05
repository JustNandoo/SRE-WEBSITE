"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Poppins } from "next/font/google";
import localFont from "next/font/local";
import { FaEdit, FaLock, FaPlus, FaSearch, FaSpinner, FaSyncAlt, FaTimes, FaTrash } from "react-icons/fa";
import { createClient } from "@/lib/supabase/client";
import { finalDivisions, type FinalAcceptance } from "@/lib/finalAcceptance";
import { adminConfirm } from "@/lib/adminConfirm";
import FinalAnnouncementPanel from "@/app/components/admin/FinalAnnouncementPanel";

const poppins = Poppins({ variable: "--font-poppins", subsets: ["latin"], weight: ["300", "400", "500", "600", "700"] });
const akira = localFont({ src: "../../fonts/Akira.otf", variable: "--font-akira", display: "swap" });
const empty = { full_name: "", division: finalDivisions[0], study_program: "", cohort: "" };
const field = "w-full bg-white/5 border border-white/15 focus:border-[#fff0aa] px-4 py-3.5 text-sm text-white placeholder-white/30 focus:outline-none transition-colors disabled:opacity-40";
const label = "block text-[10px] text-[#fff0aa] font-semibold uppercase tracking-widest mb-2";
const secondary = "inline-flex items-center justify-center gap-2 px-4 py-3 bg-white/5 border border-white/15 hover:border-[#fff0aa] text-white/75 text-[10px] font-semibold uppercase tracking-widest transition-colors disabled:opacity-40";
const primary = "inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#fff0aa] border border-[#fff0aa] hover:bg-white text-[#012e21] text-[10px] font-semibold uppercase tracking-widest transition-colors disabled:opacity-40";
const names: Record<string, string> = { WEBDEV: "Web Development", FINANCE: "Finance", TREASURE: "Treasurer", EDU: "Education", PR: "Public Relations", CM: "Content Marketing", "GRAPHIC DESIGN": "Graphic Design", HR: "Human Resources", CRD: "Competition & Research", SECRETARY: "Secretary", "BRAND AMBASSADOR": "Brand Ambassador" };

export default function FinalAcceptancesPage() {
  const [access, setAccess] = useState<"loading" | "allowed" | "denied">("loading");
  const [items, setItems] = useState<FinalAcceptance[]>([]);
  const [search, setSearch] = useState("");
  const [division, setDivision] = useState("");
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await createClient().from("final_acceptances").select("id,full_name,division,study_program,cohort").order("full_name");
      if (error) throw error;
      setItems(data || []); return true;
    } catch { setNotice({ error: true, text: "Gagal memuat anggota diterima. Periksa koneksi, lalu muat ulang." }); return false; }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const client = createClient();
        const { data: { user } } = await client.auth.getUser();
        if (!user) { if (active) setAccess("denied"); return; }
        const { data, error } = await client.from("user_roles").select("role").eq("id", user.id).single();
        if (!active) return;
        if (error || data?.role !== "super-admin") return setAccess("denied");
        setAccess("allowed"); await load();
      } catch { if (active) setAccess("denied"); }
    })();
    return () => { active = false; };
  }, [load]);
  useEffect(() => {
    if (formOpen && !dialog.current?.open) dialog.current?.showModal();
    if (!formOpen && dialog.current?.open) dialog.current.close();
  }, [formOpen, access]);

  const divisions = useMemo(() => [...new Set([...finalDivisions, ...items.map(i => i.division)])].sort(), [items]);
  const counts = useMemo(() => items.reduce<Record<string, number>>((all, item) => { all[item.division] = (all[item.division] || 0) + 1; return all; }, {}), [items]);
  const filtered = items.filter(item => (!division || item.division === division) &&
    [item.full_name, item.division, names[item.division] || "", item.study_program, String(item.cohort || "")].join(" ").toLowerCase().includes(search.trim().toLowerCase()));

  function openForm(item?: FinalAcceptance) {
    setNotice(null); setEditing(item?.id || null);
    setForm(item ? { full_name: item.full_name, division: item.division, study_program: item.study_program, cohort: item.cohort?.toString() || "" } : empty);
    setFormOpen(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setNotice(null);
    const payload = {
      full_name: form.full_name.normalize("NFKC").replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim().replace(/\s+/g, " "),
      division: form.division.trim(), study_program: form.study_program.trim(), cohort: form.cohort ? Number(form.cohort) : null,
    };
    try {
      const query = createClient().from("final_acceptances");
      const { error } = editing ? await query.update(payload).eq("id", editing).select("id").single() : await query.insert(payload).select("id").single();
      if (error) { setNotice({ error: true, text: error.code === "23505" ? "Nama ini sudah ada di daftar penerimaan." : "Gagal menyimpan data anggota." }); return; }
      setFormOpen(false);
      if (await load()) setNotice({ error: false, text: "Data anggota berhasil disimpan." });
    } catch { setNotice({ error: true, text: "Koneksi bermasalah. Silakan coba lagi." }); }
    finally { setBusy(false); }
  }

  async function remove(item: FinalAcceptance) {
    if (busy || !(await adminConfirm("Hapus anggota diterima?", item.full_name + " akan dihapus dari daftar penerimaan akhir. Hasil pengumumannya akan mengikuti data pendaftar."))) return;
    setBusy(true); setNotice(null);
    try {
      const { error } = await createClient().from("final_acceptances").delete().eq("id", item.id).select("id").single();
      if (error) throw error;
      if (await load()) setNotice({ error: false, text: "Anggota dihapus dari daftar penerimaan akhir." });
    } catch { setNotice({ error: true, text: "Gagal menghapus anggota. Silakan coba lagi." }); }
    finally { setBusy(false); }
  }

  if (access === "loading") return <p className="p-8 text-white/50 text-xs uppercase tracking-widest" role="status"><FaSpinner className="inline animate-spin mr-2" /> Memeriksa akses</p>;
  if (access === "denied") return <div className="p-8 border border-white/10 bg-[#012e21] text-white/70 text-sm" role="alert"><FaLock className="inline mr-3 text-[#fff0aa]" /> Hanya superadmin yang dapat mengelola penerimaan akhir.</div>;

  return <div className={`space-y-8 ${poppins.variable} ${akira.variable} font-poppins text-white`}>
    <header className="flex flex-col xl:flex-row xl:items-center justify-between gap-6 p-6 md:p-8 bg-[#012e21] border border-white/15">
      <div><p className="text-[10px] text-[#fff0aa] uppercase tracking-[.2em] font-semibold mb-3">Open Recruitment / Penerimaan Akhir</p><h1 className="font-akira text-2xl sm:text-3xl uppercase tracking-tight">Anggota Diterima</h1><p className="text-xs text-white/60 leading-relaxed mt-3 max-w-xl">Kelola kelulusan wawancara, penempatan divisi, dan publikasi pengumuman anggota SRE PENS.</p></div>
      <div className="flex flex-wrap gap-3"><button type="button" className={secondary} onClick={load} disabled={loading || busy}><FaSyncAlt className={loading ? "animate-spin" : ""} /> Muat ulang</button><button type="button" className={primary} onClick={() => openForm()} disabled={busy}><FaPlus /> Tambah anggota</button></div>
    </header>

    <FinalAnnouncementPanel />

    {notice && !formOpen && <p role={notice.error ? "alert" : "status"} className={`p-4 border-l-2 bg-white/5 text-xs ${notice.error ? "border-red-300 text-red-300" : "border-[#fff0aa] text-[#fff0aa]"}`}>{notice.text}</p>}
    <div className="grid grid-cols-2 gap-4 md:gap-6">{[{ title: "Anggota diterima", count: items.length }, { title: "Divisi penempatan", count: Object.keys(counts).length }].map(stat => <div key={stat.title} className="bg-[#012e21] border border-white/10 p-5 md:p-6"><p className="text-[10px] uppercase tracking-widest text-white/45 font-semibold">{stat.title}</p><p className="font-akira text-2xl text-[#fff0aa] mt-3">{stat.count}</p></div>)}</div>

    <section aria-label="Filter anggota" className="space-y-5">
      <div><p className={label}>Filter divisi</p><div className="flex flex-wrap gap-2">{[{ id: "", title: "Semua divisi", count: items.length }, ...Object.keys(counts).sort().map(id => ({ id, title: names[id] || id, count: counts[id] }))].map(filter => <button key={filter.id} type="button" aria-pressed={division === filter.id} onClick={() => setDivision(filter.id)} className={`flex items-center gap-2 border px-3 py-2.5 text-[10px] uppercase tracking-wider font-semibold transition-colors ${division === filter.id ? "bg-[#fff0aa] border-[#fff0aa] text-[#012e21]" : "bg-white/5 border-white/15 text-white/65 hover:border-[#fff0aa] hover:text-white"}`}>{filter.title}<span className={`px-1.5 py-0.5 text-[9px] ${division === filter.id ? "bg-[#012e21]/10" : "bg-white/10"}`}>{filter.count}</span></button>)}</div></div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div className="relative w-full sm:max-w-md"><FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35" size={12} /><input className={field + " pl-10"} aria-label="Cari anggota" placeholder="Cari nama, prodi, atau angkatan..." value={search} onChange={event => setSearch(event.target.value)} /></div><span className="text-[10px] uppercase tracking-wider text-white/40">{filtered.length} dari {items.length} anggota</span></div>
    </section>

    <section aria-label="Daftar anggota diterima" className="border border-white/10 bg-[#011f16] p-4 md:p-6">
      <div className="overflow-x-auto"><table className="w-full text-left text-xs sm:text-sm border-collapse">
        <thead><tr className="bg-white/5 border-b border-white/10 text-[#fff0aa] text-[10px] uppercase tracking-wider">{["Nama lengkap", "Divisi", "Program studi", "Angkatan", "Aksi"].map(title => <th className={`py-4 px-4 font-semibold ${title === "Aksi" ? "text-right" : ""}`} key={title}>{title}</th>)}</tr></thead>
        <tbody className="divide-y divide-white/5">{filtered.map(item => <tr key={item.id} className="hover:bg-white/5 transition-colors"><td className="p-4 min-w-48 font-medium">{item.full_name}</td><td className="p-4"><span className="text-[#fff0aa] text-xs">{names[item.division] || item.division}</span></td><td className="p-4 min-w-44 text-white/60">{item.study_program || "—"}</td><td className="p-4 text-white/60">{item.cohort || "—"}</td><td className="p-4"><div className="flex justify-end gap-2"><button type="button" disabled={busy} aria-label={"Edit " + item.full_name} title="Edit anggota" onClick={() => openForm(item)} className="p-2.5 border border-white/15 bg-white/5 hover:border-[#fff0aa] text-[#fff0aa] transition-colors disabled:opacity-40"><FaEdit size={12} /></button><button type="button" disabled={busy} aria-label={"Hapus " + item.full_name} title="Hapus anggota" onClick={() => remove(item)} className="p-2.5 border border-red-400/20 bg-red-400/5 hover:bg-red-400/15 text-red-300 transition-colors disabled:opacity-40"><FaTrash size={11} /></button></div></td></tr>)}</tbody>
      </table></div>
      {!filtered.length && <p className="p-10 text-center text-white/40 text-xs" role="status">{loading ? "Memuat data anggota..." : "Tidak ada anggota yang sesuai dengan pencarian."}</p>}
    </section>

    <dialog ref={dialog} aria-labelledby="member-dialog-title" onCancel={event => { event.preventDefault(); if (!busy) setFormOpen(false); }} className="fixed inset-0 m-auto w-[92vw] max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#012e21] border border-white/20 text-white p-0 backdrop:bg-black/75">
      <form onSubmit={save} className="p-6 md:p-8 font-poppins">
        <div className="flex justify-between items-start gap-4 border-b border-white/10 pb-5 mb-6"><div><p className="text-[10px] text-[#fff0aa] uppercase tracking-widest mb-2">Penerimaan akhir</p><h2 id="member-dialog-title" className="font-akira text-lg uppercase">{editing ? "Edit anggota" : "Tambah anggota"}</h2></div><button type="button" aria-label="Tutup form anggota" className="p-2 text-white/50 hover:text-white disabled:opacity-30" disabled={busy} onClick={() => setFormOpen(false)}><FaTimes /></button></div>
        {notice && formOpen && <p role="alert" className="mb-5 text-xs text-red-300 border-l-2 border-red-300 pl-3">{notice.text}</p>}
        <div className="grid sm:grid-cols-2 gap-5">
          <label><span className={label}>Nama lengkap</span><input autoFocus className={field} required minLength={2} maxLength={150} disabled={busy} value={form.full_name} onChange={event => setForm({ ...form, full_name: event.target.value })} /></label>
          <label><span className={label}>Divisi penempatan</span><select className={field + " bg-[#012e21]"} required disabled={busy} value={form.division} onChange={event => setForm({ ...form, division: event.target.value })}>{divisions.map(id => <option key={id} value={id} className="bg-[#012e21]">{names[id] || id}</option>)}</select></label>
          <label><span className={label}>Program studi</span><input className={field} maxLength={200} disabled={busy} value={form.study_program} onChange={event => setForm({ ...form, study_program: event.target.value })} /></label>
          <label><span className={label}>Angkatan</span><input className={field} type="number" min={2000} max={2100} disabled={busy} value={form.cohort} onChange={event => setForm({ ...form, cohort: event.target.value })} /></label>
        </div>
        <div className="flex justify-end gap-3 mt-8 pt-5 border-t border-white/10"><button type="button" className={secondary} disabled={busy} onClick={() => setFormOpen(false)}>Batal</button><button type="submit" className={primary} disabled={busy}>{busy ? <FaSpinner className="animate-spin" /> : <FaPlus />}{busy ? "Menyimpan" : "Simpan anggota"}</button></div>
      </form>
    </dialog>
  </div>;
}
