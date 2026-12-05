# Pengumuman akhir SRE PENS

Branch implementasi: `codex/final-announcement`.
Pekerjaan Azkawdk (`2f64e96`) sudah digabungkan beserta riwayat commit-nya.
Tampilan dan animasi dari `apps/sre-oprec` diintegrasikan ke aplikasi utama.
Folder tersebut tetap menyimpan aplikasi asal; Vercel menjalankan workspace
`@sre-pens/frontend`, bukan aplikasi Prisma/MySQL asal.
Workspace aktif dibatasi ke frontend, backend, dan packages. Aplikasi asal
tidak ikut di-install atau menjalankan postinstall Prisma saat deployment utama.

## Fitur

- Halaman publik: `/announcement`, tanpa link tambahan di navbar.
- Endpoint pencarian: `POST /api/announcement/check`, body JSON `{"name":"Nama Lengkap"}`.
- Endpoint status: `GET /api/announcement/status`, tanpa mengekspos link grup.
- Menu superadmin: `/admin-sre/anggota-diterima`, di bawah Data Pendaftar.
- Kelola nama, divisi, prodi, angkatan; tambah, edit, hapus, cari, filter.
- Database penerimaan akhir terpisah dari status lolos berkas pada profile.
- Nama lengkap dicocokkan persis setelah normalisasi kapital, spasi, dan karakter
  tidak terlihat. Nama dalam daftar diterima berarti lolos; nama pendaftar yang
  tidak masuk daftar diterima berarti tidak lolos; nama yang tidak ditemukan
  di kedua daftar menghasilkan pesan "Data tidak ditemukan". Error database menghasilkan
  pesan gagal akses, bukan keputusan tidak lolos.
- Daftar lengkap dan perubahan data hanya tersedia untuk role `super-admin`
  melalui Row Level Security. Publik mendapat hasil satu pencarian nama.
- Panel **Pengumuman Akhir** di menu Anggota Diterima mengatur link grup WhatsApp
  dan rilis/tutup hasil wawancara. Link undangan valid wajib diisi sebelum rilis.
  Link hanya dikirim pada hasil ACCEPTED. Pengumuman yang ditutup tidak dapat
  dibaca lewat endpoint maupun RPC langsung.
- Halaman pengumuman memakai status terbaru pada server (tanpa cache). Tab yang
  sudah terbuka memeriksa ulang status setiap 20 detik dan saat kembali aktif.

## 1. Jalankan migrasi dan impor data

Buka project Supabase yang sama dengan website aktif, masuk **SQL Editor**,
buat query baru, salin SELURUH isi:

`apps/backend/supabase/migrations/20261205000000_final_acceptances.sql`

Klik **Run** sekali. Migrasi membuat tabel, izin, fungsi pencarian, serta memasukkan
37 nama dari `yangketerimasre.xlsx` (7 divisi). Jangan jalankan seed ulang setelah
superadmin mulai mengedit data. Jangan mengedit migration lama yang sudah diterapkan.
Migrasi ini mengasumsikan schema aplikasi dan migrasi keamanan user_roles sebelumnya
sudah terpasang di database website ini.

Verifikasi di SQL Editor:

```sql
select count(*) from public.final_acceptances; -- 37 saat impor awal
select division, count(*) from public.final_acceptances group by division order by division;
select public.check_final_acceptance('Zahra Aurelia Djanaid');
select public.check_final_acceptance('Nama Tes Tidak Terdaftar');
```

Hasil pertama ACCEPTED / WEBDEV, kedua NOT_FOUND (jika nama itu tidak terdaftar).
Untuk hasil REJECTED, uji nama dari tabel registrations yang tidak ada di final_acceptances.

### Kontrol rilis dan link WhatsApp

Setelah migration penerimaan awal, jalankan satu kali:

`apps/backend/supabase/migrations/20261205000001_final_announcement_settings.sql`

Migration ini mempertahankan data anggota dan membuat pengumuman tertutup secara
default. Login superadmin, buka **Anggota Diterima → Pengumuman Akhir**, isi link
undangan `https://chat.whatsapp.com/...`, lalu **Simpan link**. Ketika siap,
klik **Rilis pengumuman** dan konfirmasi. Untuk menutup lagi, klik **Tutup
pengumuman**. Pengaturan ini terpisah dari pengumuman lolos berkas pada profile.

Sebelum rilis, `check_final_acceptance` mengembalikan UNRELEASED untuk semua
nama; verifikasi ACCEPTED/REJECTED/NOT_FOUND di atas dilakukan setelah rilis.
Jangan menggunakan link contoh untuk pengumuman production.

## 2. Jalankan lokal dengan database aplikasi

Dari root repository:

```sh
npm ci
npm run dev:frontend
```

Pastikan `apps/frontend/.env.local` sudah berisi URL dan anon/publishable key
Supabase milik project yang menerima migrasi. Buka:

- `http://localhost:3000/announcement`
- `http://localhost:3000/admin-sre/login`, login akun superadmin, lalu
  buka menu **Anggota Diterima**.

Uji anggota sementara: tambah nama, cek lolos di pengumuman, ubah divisi dan
cek lagi, lalu hapus anggota sementara. Jika namanya tercatat sebagai pendaftar,
hasil menjadi tidak lolos; jika tidak tercatat, tampil "Data tidak ditemukan".
Perubahan berlaku langsung; tidak perlu rebuild atau deploy ulang untuk edit data.

## 3. Gabungkan ke branch production

Periksa dan commit perubahan di branch implementasi jika belum di-commit:

```sh
git status
git switch codex/final-announcement
git log -3 --oneline
git fetch origin
git switch production
git merge --ff-only origin/production
git merge --no-ff codex/final-announcement
npm ci
npm run build
git push origin production
```

Branch implementasi berasal dari kode main/pendaftaran-security terbaru dan sudah
berisi pekerjaan Azkawdk. Merge ke production turut membawa commit main yang
sebelumnya belum masuk production. Jika ada konflik karena branch remote berubah,
selesaikan konflik dan ulangi build sebelum push; jangan gunakan force push.

## 4. Deployment Vercel

Di project Vercel website yang sudah ada:

- **Settings → Git → Production Branch:** `production`.
- **Root Directory:** `apps/frontend`.
- Aktifkan akses source di luar Root Directory bila Vercel menawarkannya,
  karena frontend memakai `packages/shared-types` dari root monorepo.
- **Framework:** Next.js.
- Build Command: `npm run build` (pada workspace frontend).
- Install Command: gunakan default npm agar workspace dan root lockfile terbaca.
- Output Directory: default Next.js, jangan diarahkan manual ke folder root.
- Environment Variables **Production**:
  `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  (atau `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) dari project yang sama.

Jika project Vercel yang ada sudah berhasil build dari root monorepo, pertahankan
konfigurasi tersebut: root build script sudah meneruskan ke frontend. Jangan
mengganti konfigurasi hosting yang bekerja tanpa perlu.

Push production akan memicu deployment jika Git integration aktif. Periksa
**Deployments** sampai berstatus **Ready**. Jika tidak terpicu, deploy commit
production dari dashboard. Tidak perlu memasang DATABASE_URL, Prisma,
ADMIN_PASSWORD, atau service-role key untuk fitur terintegrasi ini.

## 5. Verifikasi setelah deploy

Kunjungi `https://DOMAIN-WEBSITE/announcement`, tes nama terdaftar dan nama
tidak ada (data tidak ditemukan), serta pendaftar yang tidak diterima (tidak lolos).
Login superadmin dan periksa 37 data awal sebelum mulai mengedit.
Pastikan menu tidak muncul untuk staf/p-level dan navbar publik tidak memiliki
link announcement baru. Halaman profile tetap untuk hasil lolos berkas.

## Pengujian yang telah dilakukan

- Build Next.js dan TypeScript.
- Migrasi asli dijalankan di PostgreSQL 17 lokal terpisah.
- 37 baris seed, 7 divisi, normalisasi nama, nama tidak ada, nama parsial,
  duplikasi, CRUD superadmin, penolakan akses anon dan p-level.
- Uji HTTP endpoint dan tampilan browser untuk hasil diterima/tidak lolos,
  menggunakan adapter RPC lokal yang menjalankan fungsi asli PostgreSQL.
- Jalankan migration yang dibutuhkan sebelum deployment kode terkait.
- Tes kontrol rilis di `tests/final-announcement-settings.sql` mencakup URL wajib,
  penolakan URL palsu, izin role, penutupan hasil, dan distribusi link hanya ke
  peserta diterima.
- CRUD, filter, pencarian, modal, simpan link, rilis dan tutup juga diuji lewat UI
  lokal dengan adapter Supabase khusus pengujian yang menggunakan PostgreSQL
  disposable. Tidak ada akun atau data tes yang ditambahkan ke production.

Tes SQL mandiri tersedia di `tests/final-acceptances.sql`. Jalankan hanya di
database PostgreSQL disposable yang baru, sebagai user yang dapat membuat role.
Tes tidak boleh dijalankan terhadap database production.
