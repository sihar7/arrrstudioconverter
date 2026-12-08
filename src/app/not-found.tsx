import Link from "next/link";
import { ArrowUpRight } from "iconoir-react";
import Logo from "@/components/shared/Logo";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { buttonClass } from "@/components/ui/buttonStyles";
import { withBase } from "@/Url/Url";

/** 404 "Studio Kertas": lembar krem, ilustrasi di atas busur amber, satu aksi utama (Converter). Dwibahasa statis. */
export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-paper">
      <Petal className="pointer-events-none absolute -left-24 top-[30%] -z-10 w-[240px] rotate-12 text-brand opacity-20 light:opacity-60 max-md:hidden" />
      <Petal className="pointer-events-none absolute -right-20 bottom-[-40px] -z-10 w-[220px] -rotate-12 text-brand opacity-20 light:opacity-60 max-md:hidden" />
      <Curl className="pointer-events-none absolute right-[14%] top-[20%] w-14 text-fg/40 max-lg:hidden" />

      <header className="flex min-h-[76px] items-center px-5 sm:px-8">
        <Logo />
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        <div className="rise relative w-full max-w-[340px]">
          <span aria-hidden="true" className="absolute inset-x-[8%] bottom-0 top-[18%] -z-10 rounded-t-full bg-brand/80 light:bg-brand" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={withBase("/landing/ill/hero.webp")} alt="" width={947} height={768} draggable={false} className="mx-auto block h-auto w-full select-none" />
        </div>
        <h1 className="relative mt-10 font-display text-[clamp(34px,5vw,60px)] font-medium leading-[1.12] tracking-[-0.04em] [text-wrap:balance]">
          <Rays className="absolute -left-6 -top-4 w-5 text-fg max-sm:hidden" />
          Halaman ini <span className="accent-word" data-tone="ink">tidak ada</span>
        </h1>
        <p className="mt-4 max-w-[44ch] text-[15.5px] leading-relaxed text-fg-2">
          Tautannya mungkin salah ketik atau sudah dipindah. <span className="text-fg-3">· Page not found.</span>
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/converter" className={buttonClass("primary", "lg")}>
            Buka Converter
            <ArrowUpRight strokeWidth={2} aria-hidden="true" />
          </Link>
          <Link href="/" className={buttonClass("outline", "lg")}>
            Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
