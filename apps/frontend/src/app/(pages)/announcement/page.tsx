import type { Metadata } from "next";
import Announcer from "@/app/components/announcement/Announcer";
import "@/app/components/announcement/announcement.css";

export const metadata: Metadata = {
  title: "Pengumuman Akhir SRE PENS 2026/2027",
  description: "Cek hasil wawancara dan penerimaan anggota SRE PENS.",
  robots: "noindex, nofollow",
};

export default function Page() {
  return <Announcer demo={false} org={{
    name: "Society of Renewable Energy (SRE) PENS",
    short: "SRE PENS",
    title: "Pengumuman Hasil Wawancara",
    period: "Penerimaan Anggota SRE PENS 2026/2027",
  }} />;
}
