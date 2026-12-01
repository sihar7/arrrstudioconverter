"use client";

import Footer from "@/app/(App)/layout/footer/Footer";
import { useReveal } from "./_hooks/useReveal";
import LandingNav from "./_components/LandingNav";
import { SideAHero, SideATracklist, SideATransport } from "./_components/SideA";
import { Compare, Faq } from "./_components/Sections";

/**
 * Landing "Side A" (2026-12-01). Desain lama (Hero/Numbers/Features/Philosophy/Steps/DesktopSection/CtaBand)
 * masih ada di _components — kembali ke sana cukup mengganti isi <main> ini.
 * data-track = urutan "lagu" untuk bar transport (nama section yang sedang dibaca).
 */
export default function LandingPage() {
  useReveal();
  return (
    <>
      <LandingNav />
      <main id="main" className="pb-10">
        <SideAHero />
        <SideATracklist />
        <div data-track="2">
          <Compare />
        </div>
        <div data-track="3">
          <Faq />
        </div>
      </main>
      <SideATransport />
      <Footer withTabBar />
    </>
  );
}
