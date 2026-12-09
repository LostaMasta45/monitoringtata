import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import { ComingSoonHero } from "@/components/coming-soon-hero";

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
  variable: "--font-instrument-sans",
});

export const metadata: Metadata = {
  title: "Segera Hadir | AJM",
  description:
    "Website utama AJM sedang disiapkan dan akan segera hadir. Sementara itu, pantau progres proyek secara langsung di Portal Progres.",
};

export default function Home() {
  return <ComingSoonHero fontClassName={instrumentSans.variable} />;
}
