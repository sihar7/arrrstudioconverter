import type { ReactNode } from "react";
import TwoTone from "@/components/ui/TwoTone";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";

/**
 * Kepala halaman "Studio Kertas": panel amber (gelap: tinta hangat) seperti hero referensi —
 * eyebrow bertitik · judul dengan kata aksen dalam pill · sub · aksi. Kelopak & coretan tangan di tepi (dekoratif).
 * App desktop: panel sama tapi rapat (judul 26px, sub satu baris).
 */
export default function PageHeader({ eyebrow, title, sub, actions }: { eyebrow: string; title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="rise relative z-10 mb-8 desk:mb-5">
      <div className="relative isolate flex flex-col gap-6 rounded-[18px] bg-hero px-6 py-8 text-hero-fg sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-11 desk:gap-4 desk:rounded-[14px] desk:px-6 desk:py-5">
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <Petal className="pointer-events-none absolute -right-10 -top-12 w-[150px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100 desk:w-[110px]" />
      </span>
        <Curl className="pointer-events-none absolute bottom-4 right-[34%] w-10 text-hero-fg/50 max-md:hidden desk:hidden" />
        <div className="min-w-0">
          {/* .eyebrow di luar layer Tailwind → disembunyikan lewat pembungkus, bukan utilitas di elemennya */}
          <div className="desk:hidden">
            <p className="eyebrow !text-hero-fg-2">{eyebrow}</p>
          </div>
          <h1 className="relative mt-4 font-display text-[clamp(32px,4.4vw,54px)] font-medium leading-[1.12] tracking-[-0.04em] [text-wrap:balance] desk:mt-0 desk:text-[26px] desk:leading-tight desk:tracking-[-0.025em]">
            <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
            <TwoTone text={title} />
          </h1>
          {sub && (
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-hero-fg-2 desk:mt-1.5 desk:max-w-2xl desk:truncate desk:text-[13px]">{sub}</p>
          )}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      </div>
    </div>
  );
}
