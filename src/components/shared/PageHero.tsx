import type { ReactNode } from "react";
import TwoTone from "@/components/ui/TwoTone";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { withBase } from "@/Url/Url";
import { cn } from "@/lib/utils";

/**
 * Hero halaman "Studio Kertas" (pola hero landing): panel amber lebar — teks + aksi di kiri, ilustrasi garis tinta
 * duduk di tepi bawah kanan (gelap: busur matahari amber di belakangnya supaya garis tetap terbaca).
 * Untuk halaman yang butuh "sambutan" (Harga, Download); halaman kerja tetap memakai PageHeader yang ringkas.
 */
export default function PageHero({
  eyebrow,
  title,
  sub,
  ill,
  children,
  className,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  ill: { name: string; w: number; h: number };
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rise relative isolate grid overflow-hidden rounded-[18px] bg-hero text-hero-fg lg:grid-cols-[1.15fr_0.85fr] desk:rounded-[14px]",
        className,
      )}
    >
      <Petal className="pointer-events-none absolute -left-16 bottom-[-70px] -z-10 w-[190px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.07] light:opacity-100 max-md:hidden" />
      <Curl className="pointer-events-none absolute right-6 top-6 w-11 text-hero-fg/60 max-lg:hidden desk:hidden" />

      <div className="relative min-w-0 px-6 pb-2 pt-8 sm:px-10 sm:pt-11 lg:pb-11 desk:px-6 desk:pb-5 desk:pt-6">
        <div className="desk:hidden">
          <p className="eyebrow !text-hero-fg-2">{eyebrow}</p>
        </div>
        <h1 className="relative mt-4 font-display text-[clamp(28px,4.4vw,58px)] font-medium leading-[1.1] tracking-[-0.04em] [text-wrap:balance] desk:mt-0 desk:text-[28px] desk:tracking-[-0.03em]">
          <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
          <TwoTone text={title} />
        </h1>
        {sub && <p className="mt-4 max-w-[52ch] text-[15.5px] leading-[1.6] text-hero-fg-2 desk:mt-2 desk:text-[13.5px]">{sub}</p>}
        {children && <div className="mt-7 desk:mt-4">{children}</div>}
      </div>

      <div className="relative mx-auto mt-6 w-full max-w-[300px] self-end px-6 sm:max-w-[400px] lg:mt-0 lg:max-w-[440px] lg:pt-8 desk:max-w-[300px] desk:pt-4">
        <span aria-hidden="true" className="absolute inset-x-[10%] bottom-0 top-[16%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={withBase(`/landing/ill/${ill.name}.webp`)}
          alt=""
          width={ill.w}
          height={ill.h}
          decoding="async"
          fetchPriority="high"
          draggable={false}
          className="hero-float mx-auto block h-auto w-full select-none"
        />
      </div>
    </section>
  );
}
