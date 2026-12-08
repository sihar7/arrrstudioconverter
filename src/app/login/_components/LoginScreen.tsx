"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, NavArrowLeft } from "iconoir-react";
import { useT } from "@/hooks/useT";
import Logo from "@/components/shared/Logo";
import TwoTone from "@/components/ui/TwoTone";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Petal, Rays, Squiggle } from "@/components/shared/Doodles";
import { withBase } from "@/Url/Url";
import { LangToggle, ThemeToggle } from "@/components/shared/PrefToggles";
import LoginActions, { type LoginErrKey } from "./LoginActions";
import DesktopLogin from "./DesktopLogin";

export default function LoginScreen() {
  const { t } = useT();
  const l = t.login;
  const params = useSearchParams();

  const rawNext = params.get("next") ?? "/converter";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/converter";
  const errKey = params.get("error") as LoginErrKey | null;

  return (
    <>
      {/* App desktop punya jendela login sendiri (DesktopLogin); layout web ini disembunyikan lewat varian desk: */}
      <DesktopLogin next={next} errKey={errKey} />
      {/* Web: satu kartu di tengah lembar krem — ilustrasi di kepala kartu, satu aksi utama (Discord) */}
      <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-paper desk:hidden">
        <Petal className="pointer-events-none absolute -left-24 top-[38%] -z-10 w-[240px] rotate-12 text-brand opacity-20 light:opacity-60 max-md:hidden" />
        <Petal className="pointer-events-none absolute -right-20 bottom-[-40px] -z-10 w-[220px] -rotate-12 text-brand opacity-20 light:opacity-60 max-md:hidden" />
        <Squiggle className="pointer-events-none absolute left-[12%] top-[18%] w-12 text-fg/40 max-lg:hidden" />

        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-full pr-3 text-[14px] font-medium text-fg-2 transition-colors hover:text-fg">
            <NavArrowLeft width={16} height={16} aria-hidden="true" /> {t.common.back}
          </Link>
          <div className="flex items-center gap-2">
            <LangToggle />
            <ThemeToggle />
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pb-12 pt-2 sm:px-6">
          <div className="rise w-full max-w-[440px] overflow-hidden rounded-[18px] bg-surface shadow-[var(--elev-3)]">
            <div className="relative isolate bg-hero px-8 pt-8">
              <Rays className="absolute left-6 top-5 w-6 text-hero-fg" />
              <div className="flex justify-center">
                <Logo />
              </div>
              <div className="relative mx-auto mt-4 w-full max-w-[180px] sm:max-w-[230px]">
                <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[14%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBase("/landing/ill/start.webp")}
                  alt=""
                  width={872}
                  height={900}
                  fetchPriority="high"
                  draggable={false}
                  className="mx-auto block h-auto w-full select-none"
                />
              </div>
            </div>

            <div className="px-6 pb-7 pt-7 sm:px-9 sm:pb-9">
              <h1 className="text-center font-display text-[32px] font-medium leading-tight tracking-[-0.035em]">
                <TwoTone text={l.title} />
              </h1>
              <p className="mx-auto mt-2.5 max-w-[34ch] text-center text-[15px] leading-relaxed text-fg-2">{l.sub}</p>

              <div className="mt-7">
                <LoginActions next={next} errKey={errKey} />
              </div>

              <div className="my-6 flex items-center gap-4 text-[12.5px] text-fg-3">
                <span className="h-px flex-1 bg-line" />
                {t.common.or}
                <span className="h-px flex-1 bg-line" />
              </div>

              <Link href="/converter" className={buttonClass("outline", "md", "w-full")}>
                {l.guest}
                <ArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>
        </main>

        <p className="px-6 pb-6 text-center text-[12.5px] leading-relaxed text-fg-3">{l.terms}</p>
      </div>
    </>
  );
}
