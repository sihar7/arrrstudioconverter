"use client";

import Footer from "@/app/(App)/layout/footer/Footer";
import { useReveal } from "./_hooks/useReveal";
import LandingNav from "./_components/LandingNav";
import { PaperLanding } from "./_components/Paper";

/**
 * Landing "Studio Kertas" (2026-12-09). Desain sebelumnya ("Side A": SideA.tsx + Compare/Faq di Sections.tsx)
 * masih ada di _components — rollback cukup mengganti isi <main> ini.
 */
export default function LandingPage() {
  useReveal();
  return (
    <>
      <LandingNav />
      <main id="main">
        <PaperLanding />
      </main>
      <Footer withTabBar />
    </>
  );
}
