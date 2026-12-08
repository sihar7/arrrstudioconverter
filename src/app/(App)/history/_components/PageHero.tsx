import type { ReactNode } from "react";
import TwoTone from "@/components/ui/TwoTone";
import { Curl, Petal } from "@/components/shared/Doodles";
import { cn } from "@/lib/utils";

/**
 * Panel atas halaman app ala hero landing "Studio Kertas" (YouTube, Audio saya, Riwayat):
 * kiri = judul dengan kata aksen + satu kalimat, kanan = alat utama halaman (kolom cari / satu angka + satu aksi).
 * Terang = amber, gelap = tinta hangat. App desktop: rapat.
 */
export default function PageHero({
  title,
  sub,
  aside,
  foot,
  className,
}: {
  title: string;
  sub?: ReactNode;
  aside?: ReactNode;
  foot?: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rise relative z-10 isolate rounded-[22px] bg-hero text-hero-fg desk:rounded-[14px]", className)}>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <Petal className="pointer-events-none absolute -right-14 -top-16 w-[190px] rotate-12 text-[color-mix(in_oklab,var(--brand)_60%,#fff)] opacity-[0.07] light:opacity-100 desk:w-[120px]" />
      </span>
      <Curl className="pointer-events-none absolute bottom-5 left-[46%] w-12 text-hero-fg/50 max-lg:hidden desk:hidden" />
      <div className="grid gap-8 px-6 py-9 sm:px-10 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,500px)] lg:items-end lg:gap-14 desk:gap-6 desk:px-6 desk:py-6">
        <div className="min-w-0">
          <h1 className="spark-mark font-display text-[clamp(36px,4.6vw,60px)] font-medium leading-[1.08] tracking-[-0.04em] [text-wrap:balance] desk:text-[28px] desk:leading-tight">
            <TwoTone text={title} />
          </h1>
          {sub && <p className="mt-4 max-w-[46ch] text-[15.5px] leading-[1.6] text-hero-fg-2 desk:mt-2 desk:text-[13px]">{sub}</p>}
        </div>
        {aside && <div className="min-w-0">{aside}</div>}
      </div>
      {foot}
    </section>
  );
}

/** Ringkasan hero: SATU angka + label + SATU aksi, di atas garis tinta (pola baris angka landing) */
export function HeroStat({ value, label, action, extra }: { value: ReactNode; label: ReactNode; action?: ReactNode; extra?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 border-t-[1.5px] border-hero-fg/80 pt-5 desk:pt-3">
      <div className="min-w-0">
        <p className="font-display text-[clamp(44px,5vw,64px)] font-medium leading-none tabular-nums tracking-[-0.04em] desk:text-[34px]">{value}</p>
        <p className="mt-2 text-[14px] text-hero-fg-2 desk:mt-1 desk:text-[12.5px]">{label}</p>
      </div>
      {(action || extra) && (
        <div className="flex flex-wrap items-center gap-2.5">
          {extra}
          {action}
        </div>
      )}
    </div>
  );
}

/** Kolom cari pill (dipakai juga oleh Audio saya) */
export const SEARCH_PILL =
  "h-12 w-full rounded-full border-[1.5px] border-line bg-surface pl-11 pr-4 text-[15px] text-fg outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-fg-3 focus:border-fg focus:shadow-[0_0_0_4px_color-mix(in_oklab,var(--fg)_10%,transparent)] desk:h-9 desk:rounded-[9px] desk:pl-10 desk:text-[13px]";
