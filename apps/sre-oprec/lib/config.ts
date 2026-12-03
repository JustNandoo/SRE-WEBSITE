// Konten organisasi — ganti di sini. Warna ada di app/globals.css (variabel :root).
export const ORG = {
  name: "Society of Renewable Energy (SRE) Pens",
  short: "SRE Pens",
  title: "Pengumuman Hasil Open Recruitment",
  period: "Open Recruitment 2026",
  instagram: "" // contoh: "https://instagram.com/srepens" (opsional, tampil di kartu belum lolos)
};
export const DEMO_MODE = process.env.DEMO_MODE === "true";

export const DIVISIONS = [
  "Competition, Research and Development",
  "Education",
  "Graphic Design",
  "Web Development",
  "Content Marketing",
  "Public Relation",
  "Human Resources",
  "Finance",
  "Treasure",
  "Secretary"
] as const;

export type Division = typeof DIVISIONS[number];
