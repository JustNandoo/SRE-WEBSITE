"use client";

import { useCallback, useEffect, useState } from "react";
import { FaBullhorn, FaExternalLinkAlt, FaLock, FaLockOpen, FaSave, FaSpinner, FaSyncAlt } from "react-icons/fa";
import { createClient } from "@/lib/supabase/client";
import { isWhatsAppInvite, type FinalAnnouncementSettings } from "@/lib/finalAnnouncement";
import { adminConfirm } from "@/lib/adminConfirm";

export default function FinalAnnouncementPanel() {
  const [settings, setSettings] = useState<FinalAnnouncementSettings | null>(null);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await createClient().from("final_announcement_settings").select("*").eq("id", 1).single();
      if (error) throw error;
      setSettings(data); setUrl(data.whatsapp_url || "");
    } catch {
      setNotice({ error: true, text: "Pengaturan pengumuman belum dapat dimuat. Pastikan migrasi final_announcement_settings sudah dijalankan." });
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  async function save(release?: boolean) {
    if (!settings || saving) return;
    const closing = release === false;
    if (!closing && !isWhatsAppInvite(url)) {
      setNotice({ error: true, text: "Masukkan link undangan grup WhatsApp yang valid, diawali https://chat.whatsapp.com/." }); return;
    }
    if (release !== undefined && !(await adminConfirm(
      release ? "Rilis pengumuman akhir?" : "Tutup pengumuman akhir?",
      release ? "Hasil wawancara akan dapat dilihat oleh peserta. Peserta yang diterima akan mendapat akses ke grup WhatsApp yang diisi." : "Halaman publik akan menampilkan pengumuman belum dirilis dan pengecekan hasil akan ditutup."
    ))) return;
    setSaving(true); setNotice(null);
    try {
      const patch = closing ? { released: false } : release === true ? { released: true, whatsapp_url: url.trim() } : { whatsapp_url: url.trim() };
      const { data, error } = await createClient().from("final_announcement_settings").update(patch).eq("id", 1).select("*").single();
      if (error) throw error;
      setSettings(data);
      if (!closing) setUrl(data.whatsapp_url || "");
      setNotice({ error: false, text: release === true ? "Pengumuman akhir sudah dirilis." : closing ? "Pengumuman akhir sudah ditutup." : "Link grup WhatsApp tersimpan." });
    } catch { setNotice({ error: true, text: "Perubahan gagal disimpan. Periksa link dan akses superadmin, lalu coba kembali." }); }
    finally { setSaving(false); }
  }

  const released = !!settings?.released;
  const dirty = url.trim() !== (settings?.whatsapp_url || "");
  const input = "w-full bg-white/5 border border-white/15 focus:border-[#fff0aa] px-4 py-3.5 text-sm text-white placeholder-white/30 focus:outline-none transition-colors disabled:opacity-40";
  const secondary = "inline-flex items-center justify-center gap-2 px-4 py-3 border border-white/20 bg-white/5 hover:border-[#fff0aa] text-white/80 text-[10px] font-semibold uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed";

  return <section aria-labelledby="final-announcement-panel-title" className="bg-[#012e21] border border-white/15 p-6 md:p-8">
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 mb-6 border-b border-white/10">
      <div><p className="text-[10px] text-[#fff0aa] uppercase tracking-[.2em] mb-2">Publikasi hasil wawancara</p><h2 id="final-announcement-panel-title" className="font-akira text-lg uppercase tracking-tight">Pengumuman Akhir</h2></div>
      <span className={`self-start inline-flex items-center gap-2 border px-3 py-2 text-[10px] font-semibold uppercase tracking-widest ${released ? "text-emerald-300 border-emerald-400/30 bg-emerald-400/5" : "text-[#fff0aa] border-[#fff0aa]/30 bg-[#fff0aa]/5"}`}>{released ? <FaLockOpen /> : <FaLock />}{loading ? "Memuat status" : !settings ? "Belum tersedia" : released ? "Sudah dirilis" : "Belum dirilis"}</span>
    </div>
    <div className="grid lg:grid-cols-[1fr_1.4fr] gap-7 lg:gap-12">
      <div className="text-xs text-white/60 leading-relaxed space-y-4">
        <p>Atur kapan peserta dapat membuka hasil akhir. Saat ditutup, halaman pengumuman menampilkan pesan bahwa hasil belum dirilis.</p>
        <p>Link grup WhatsApp wajib diisi sebelum rilis. Link hanya ditampilkan kepada peserta yang diterima.</p>
        <a href="/announcement" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[#fff0aa] text-[10px] font-semibold uppercase tracking-widest">Lihat halaman pengumuman <FaExternalLinkAlt size={10} /></a>
      </div>
      <form onSubmit={event => { event.preventDefault(); save(); }} className="space-y-4">
        <div><label htmlFor="final-whatsapp-url" className="block text-[10px] text-[#fff0aa] font-semibold uppercase tracking-widest mb-2">Link grup WhatsApp <span className="text-white/40 ml-1">Wajib</span></label>
          <input id="final-whatsapp-url" type="url" required maxLength={512} className={input} value={url} onChange={event => setUrl(event.target.value)} placeholder="https://chat.whatsapp.com/..." disabled={!settings || saving} aria-describedby="final-whatsapp-help" />
          <p id="final-whatsapp-help" className="text-[10px] text-white/40 mt-2 leading-relaxed">Gunakan tautan undangan grup, bukan nomor WhatsApp pribadi.</p>
          {dirty && settings && <p className="text-[10px] text-[#fff0aa] mt-2">Ada perubahan link yang belum disimpan.</p>}
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={secondary} disabled={!settings || saving || !isWhatsAppInvite(url)}>{saving ? <FaSpinner className="animate-spin" /> : <FaSave />} Simpan link</button>
          <button type="button" onClick={() => save(!released)} disabled={!settings || saving || (!released && !isWhatsAppInvite(url))} className={`inline-flex items-center justify-center gap-2 px-5 py-3 text-[10px] font-semibold uppercase tracking-widest transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${released ? "border border-red-400/30 bg-red-400/5 text-red-300 hover:bg-red-400/10" : "border border-[#fff0aa] bg-[#fff0aa] text-[#012e21] hover:bg-white"}`}>{saving ? <FaSpinner className="animate-spin" /> : released ? <FaLock /> : <FaBullhorn />}{released ? "Tutup pengumuman" : "Rilis pengumuman"}</button>
          {!settings && !loading && <button type="button" className={secondary} onClick={load}><FaSyncAlt /> Coba lagi</button>}
        </div>
      </form>
    </div>
    {notice && <p role={notice.error ? "alert" : "status"} className={`mt-6 border-l-2 pl-4 text-xs leading-relaxed ${notice.error ? "border-red-300 text-red-300" : "border-[#fff0aa] text-[#fff0aa]"}`}>{notice.text}</p>}
  </section>;
}
