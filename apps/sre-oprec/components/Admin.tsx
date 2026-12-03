"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { DIVISIONS } from "@/lib/config";

type Status = "ACCEPTED" | "REJECTED";
type P = { id: string; code: string; name: string; division?: string | null; status: Status; isSample: boolean };
type Form = { id?: string; name: string; code: string; division: string; status: Status };
const empty: Form = { name: "", code: "", division: "", status: "REJECTED" };

export default function Admin() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [items, setItems] = useState<P[]>([]);
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form>(empty);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; m: string } | null>(null);
  const [login, setLogin] = useState({ username: "", password: "" });

  const say = (t: "ok" | "err", m: string) => setMsg({ t, m });

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/participants", { cache: "no-store" });
      if (r.status === 401) return setAuthed(false);
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        setAuthed(true);
        say("err", data.error || "Gagal memuat data dari database. Pastikan MySQL XAMPP aktif dan tabel sudah dibuat (npm run db:push).");
        return;
      }
      setItems(data.items || []);
      setAuthed(true);
    } catch (e: any) {
      setAuthed(true);
      say("err", "Gagal menghubungi server: " + (e?.message || ""));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function call(url: string, method: string, body?: unknown) {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { say("err", d.error || "Terjadi kesalahan"); return null; }
    return d;
  }

  async function doLogin(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    const d = await call("/api/admin/login", "POST", login);
    if (d) { setMsg(null); setLogin({ username: "", password: "" }); load(); }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    const { id, ...body } = form;
    const d = id ? await call(`/api/admin/participants/${id}`, "PUT", body) : await call("/api/admin/participants", "POST", body);
    if (d) { say("ok", id ? "Data diperbarui." : "Peserta berhasil ditambahkan."); setForm(empty); load(); }
  }

  async function del(p: P) {
    if (!confirm(`Hapus ${p.name} (NRP: ${p.code})?`)) return;
    if (await call(`/api/admin/participants/${p.id}`, "DELETE")) { say("ok", "Data dihapus."); load(); }
  }

  async function delSamples() {
    if (!confirm("Hapus SEMUA data contoh?")) return;
    const d = await call("/api/admin/participants?samples=1", "DELETE");
    if (d) { say("ok", `${d.deleted} data contoh dihapus.`); load(); }
  }

  async function logout() { await fetch("/api/admin/logout", { method: "POST" }); setAuthed(false); setItems([]); }

  if (authed === null) return <main className="adm"><p>Memuat…</p></main>;
  if (!authed) return (
    <main className="adm"><div className="box" style={{ maxWidth: 380 }}>
      <h1>Admin Panitia</h1>
      <form className="card row" onSubmit={doLogin}>
        {msg && <p className="err" role="alert">{msg.m}</p>}
        <div><label htmlFor="u">Username</label><input id="u" className="field" autoComplete="username" value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} /></div>
        <div><label htmlFor="p">Password</label><input id="p" className="field" type="password" autoComplete="current-password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} /></div>
        <button className="btn green" type="submit">Masuk</button>
      </form>
    </div></main>
  );

  const shown = items.filter((p) => !q || (p.name + " " + p.code + " " + (p.division || "")).toLowerCase().includes(q.toLowerCase()));
  const acc = items.filter((p) => p.status === "ACCEPTED").length;
  const sampleCount = items.filter((p) => p.isSample).length;

  return (
    <main className="adm"><div className="box">
      <div className="bar">
        <h1>Admin Panitia</h1>
        <button className="btn ghost sm" style={{ color: "var(--ink)", borderColor: "var(--ink)" }} onClick={logout}>Keluar</button>
      </div>
      <p>{items.length} peserta · {acc} lolos · {items.length - acc} belum lolos{sampleCount ? ` · ${sampleCount} data contoh` : ""}</p>
      {msg && <p className={msg.t} role="status">{msg.m}</p>}

      {/* Formulir Tambah / Ubah Peserta */}
      <form className="card row cols" onSubmit={save}>
        <div>
          <label htmlFor="n">Nama lengkap</label>
          <input
            id="n"
            className="field"
            placeholder="Nama mahasiswa"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            minLength={2}
            maxLength={100}
          />
        </div>
        <div>
          <label htmlFor="c">NRP</label>
          <input
            id="c"
            className="field"
            placeholder="Contoh: 3122500001"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            required
            maxLength={30}
          />
        </div>
        <div>
          <label htmlFor="d">Divisi</label>
          <select
            id="d"
            className="field"
            value={form.division}
            onChange={(e) => setForm({ ...form, division: e.target.value })}
          >
            <option value="">Pilih Divisi...</option>
            {DIVISIONS.map((div) => (
              <option key={div} value={div}>{div}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="s">Status</label>
          <select
            id="s"
            className="field"
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value as Status })}
          >
            <option value="ACCEPTED">Lolos</option>
            <option value="REJECTED">Belum lolos</option>
          </select>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
          <button className="btn green" type="submit">{form.id ? "Simpan" : "Tambah"}</button>
          {form.id && <button className="btn ghost" type="button" style={{ color: "var(--ink)", borderColor: "var(--ink)" }} onClick={() => setForm(empty)}>Batal</button>}
        </div>
      </form>

      {/* Tabel Daftar Peserta */}
      <div className="card">
        <div className="bar" style={{ marginBottom: 12 }}>
          <input
            className="field"
            style={{ maxWidth: 360 }}
            placeholder="Cari nama, NRP, atau divisi..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Cari peserta"
          />
          {sampleCount > 0 && <button className="btn danger sm" onClick={delSamples}>Hapus semua data contoh</button>}
        </div>

        <div className="tblwrap"><table className="tbl">
          <thead>
            <tr>
              <th>Nama</th>
              <th>NRP</th>
              <th>Divisi</th>
              <th>Status</th>
              <th style={{ textAlign: "right" }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td>{p.name} {p.isSample && <span className="pill s">CONTOH</span>}</td>
                <td><strong>{p.code}</strong></td>
                <td>
                  {p.division ? (
                    <span className="pill" style={{ background: "#d9ecff", color: "#00478f" }}>
                      {p.division}
                    </span>
                  ) : (
                    <span style={{ color: "#888" }}>-</span>
                  )}
                </td>
                <td><span className={`pill ${p.status === "ACCEPTED" ? "" : "r"}`}>{p.status === "ACCEPTED" ? "Lolos" : "Belum lolos"}</span></td>
                <td style={{ whiteSpace: "nowrap", textAlign: "right" }}>
                  <button
                    className="btn green sm"
                    onClick={() => {
                      setForm({ id: p.id, name: p.name, code: p.code, division: p.division || "", status: p.status });
                      scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Ubah
                  </button>{" "}
                  <button className="btn danger sm" onClick={() => del(p)}>Hapus</button>
                </td>
              </tr>
            ))}
            {shown.length === 0 && (
              <tr>
                <td colSpan={5} style={{ textAlign: "center", padding: "24px 8px" }}>
                  Belum ada data. Tambah peserta melalui formulir di atas.
                </td>
              </tr>
            )}
          </tbody>
        </table></div>
      </div>
    </div></main>
  );
}
