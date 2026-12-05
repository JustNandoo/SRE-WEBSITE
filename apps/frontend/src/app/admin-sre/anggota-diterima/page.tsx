"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { finalDivisions, type FinalAcceptance } from "@/lib/finalAcceptance";

const empty = { full_name: "", division: finalDivisions[0], study_program: "", cohort: "" };
const field = "w-full rounded-xl border border-white/20 bg-[#012e21] px-4 py-3 text-white";

export default function FinalAcceptancesPage() {
  const [access, setAccess] = useState<"loading" | "allowed" | "denied">("loading");
  const [items, setItems] = useState<FinalAcceptance[]>([]);
  const [search, setSearch] = useState("");
  const [division, setDivision] = useState("");
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await createClient().from("final_acceptances")
      .select("id,full_name,division,study_program,cohort").order("full_name");
    if (error) setNotice("Gagal memuat penerimaan akhir. Pastikan migrasi database telah dijalankan.");
    else setItems(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const client = createClient();
        const { data: { user } } = await client.auth.getUser();
        if (!user) return setAccess("denied");
        const { data, error } = await client.from("user_roles").select("role").eq("id", user.id).single();
        if (error || data?.role !== "super-admin") return setAccess("denied");
        setAccess("allowed");
        await load();
      } catch {
        setAccess("denied");
      }
    })();
  }, [load]);

  const divisions = useMemo(() => [...new Set([...finalDivisions, ...items.map(i => i.division)])].sort(), [items]);
  const filtered = items.filter(i =>
    (!division || i.division === division) &&
    [i.full_name, i.division, i.study_program, String(i.cohort || "")].join(" ").toLowerCase().includes(search.toLowerCase())
  );

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    const payload = {
      full_name: form.full_name.normalize("NFKC").replace(/[\u200B-\u200D\u2060\uFEFF]/g, "").trim().replace(/\s+/g, " "),
      division: form.division.trim(),
      study_program: form.study_program.trim(),
      cohort: form.cohort ? Number(form.cohort) : null,
    };
    try {
      const query = createClient().from("final_acceptances");
      // select memastikan aksi yang ditolak RLS tidak terlihat sebagai berhasil.
      const { error } = editing
        ? await query.update(payload).eq("id", editing).select("id").single()
        : await query.insert(payload).select("id").single();
      if (error) {
        setNotice(error.code === "23505" ? "Nama ini sudah ada dalam daftar penerimaan." : "Gagal menyimpan data penerimaan.");
      } else {
        setForm(empty); setEditing(null);
        await load();
        setNotice("Data tersimpan. Hasil di /announcement langsung mengikuti perubahan ini.");
      }
    } catch { setNotice("Koneksi bermasalah. Coba lagi."); }
    finally { setBusy(false); }
  }

  async function remove(item: FinalAcceptance) {
    if (!window.confirm("Hapus " + item.full_name + " dari anggota diterima? Hasil berikutnya akan mengikuti data pendaftar.")) return;
    setBusy(true);
    try {
      const { error } = await createClient().from("final_acceptances").delete().eq("id", item.id).select("id").single();
      if (error) setNotice("Gagal menghapus data.");
      else {
        if (editing === item.id) { setEditing(null); setForm(empty); }
        await load();
        setNotice("Data dihapus dari daftar penerimaan akhir.");
      }
    } catch { setNotice("Koneksi bermasalah. Coba lagi."); }
    finally { setBusy(false); }
  }

  if (access === "loading") return <p className="p-8 text-white" role="status">Memeriksa akses...</p>;
  if (access === "denied") return <p className="p-8 text-white" role="alert">Hanya superadmin yang dapat mengelola penerimaan akhir.</p>;

  return (
    <div className="p-5 md:p-10 text-white max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold">Anggota Diterima</h1>
      <p className="mt-3 text-white/60">Kelulusan akhir wawancara dan penempatan divisi anggota SRE PENS. Nama yang tercantum di sini dinyatakan lolos melalui /announcement.</p>
      <p className="my-5 text-[#fff0aa]">{items.length} anggota diterima · {new Set(items.map(i => i.division)).size} divisi</p>
      {notice && <p role="status" className="my-5 p-4 border border-[#fff0aa]/40 rounded-xl text-[#fff0aa]">{notice}</p>}
      <form onSubmit={save} className="p-5 border border-white/15 rounded-2xl space-y-4 mb-8">
        <h2 className="font-semibold text-xl">{editing ? "Edit anggota" : "Tambah anggota diterima"}</h2>
        <div className="grid md:grid-cols-2 gap-4">
          <label>Nama lengkap<input className={field} required minLength={2} maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label>
          <label>Divisi<select className={field} required value={form.division} onChange={e => setForm({ ...form, division: e.target.value })}>{divisions.map(d => <option key={d}>{d}</option>)}</select></label>
          <label>Program studi<input className={field} maxLength={200} value={form.study_program} onChange={e => setForm({ ...form, study_program: e.target.value })} /></label>
          <label>Angkatan<input className={field} type="number" min={2000} max={2100} value={form.cohort} onChange={e => setForm({ ...form, cohort: e.target.value })} /></label>
        </div>
        <button disabled={busy} className="px-5 py-3 rounded-full bg-[#fff0aa] text-[#012e21] font-bold disabled:opacity-50">{busy ? "Menyimpan..." : editing ? "Simpan perubahan" : "Tambah anggota"}</button>
        {editing && <button type="button" disabled={busy} className="ml-5" onClick={() => { setEditing(null); setForm(empty); }}>Batal edit</button>}
      </form>
      <div className="flex flex-wrap gap-4 mb-5">
        <input className={field + " md:!w-80"} aria-label="Cari anggota" placeholder="Cari nama, prodi, atau angkatan..." value={search} onChange={e => setSearch(e.target.value)} />
        <select className={field + " md:!w-64"} aria-label="Filter divisi" value={division} onChange={e => setDivision(e.target.value)}><option value="">Semua divisi</option>{divisions.map(d => <option key={d}>{d}</option>)}</select>
        <button type="button" disabled={busy || loading} onClick={load}>Muat ulang</button>
      </div>
      <div className="overflow-x-auto border border-white/15 rounded-xl">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/5"><tr>{["Nama lengkap", "Divisi", "Program studi", "Angkatan", "Aksi"].map(h => <th className="p-4" key={h}>{h}</th>)}</tr></thead>
          <tbody>{filtered.map(item => <tr key={item.id} className="border-t border-white/10">
            <td className="p-4 font-semibold">{item.full_name}</td><td className="p-4 text-[#fff0aa]">{item.division}</td><td className="p-4">{item.study_program || "—"}</td><td className="p-4">{item.cohort || "—"}</td>
            <td className="p-4 whitespace-nowrap"><button disabled={busy} onClick={() => { setEditing(item.id); setForm({ full_name: item.full_name, division: item.division, study_program: item.study_program, cohort: item.cohort?.toString() || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edit</button><button disabled={busy} className="ml-5 text-red-300" onClick={() => remove(item)}>Hapus</button></td>
          </tr>)}</tbody>
        </table>
        {!filtered.length && <p className="p-6 text-white/60">{loading ? "Memuat data..." : "Tidak ada anggota yang sesuai."}</p>}
      </div>
    </div>
  );
}
