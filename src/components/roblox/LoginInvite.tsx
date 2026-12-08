"use client";

import type { ReactNode } from "react";
import { useMeQuery } from "@/store/api/baseApi";
import PageLoader from "@/components/shared/PageLoader";
import LoginLinks from "@/components/shared/LoginLinks";
import TwoTone from "@/components/ui/TwoTone";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { Ill } from "./PaperBits";

interface Props {
  eyebrow: string;
  title: string;
  loginTitle: string;
  loginSub: string;
  steps: readonly string[];
  next: string;
  ill: { name: string; w: number; h: number };
  children: ReactNode;
}

/**
 * Gate member untuk Upload & Spoof dengan gaya hero landing: panel amber berilustrasi, langkah 1–2–3 yang akan
 * dilalui, dan tombol masuk. Konten halaman baru di-mount setelah login terkonfirmasi (sama seperti MemberGate).
 */
export default function LoginInvite({ eyebrow, title, loginTitle, loginSub, steps, next, ill, children }: Props) {
  const { data: me, isLoading } = useMeQuery();
  if (isLoading) return <PageLoader />;
  if (me?.user) return <>{children}</>;

  return (
    <section className="rise relative isolate grid items-center gap-8 overflow-hidden rounded-[18px] bg-hero px-6 py-9 text-hero-fg sm:px-10 sm:py-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12 desk:rounded-[14px] desk:px-7 desk:py-8">
      <Petal className="pointer-events-none absolute -right-12 -top-14 -z-10 w-[170px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100" />
      <Curl className="pointer-events-none absolute bottom-6 left-[46%] w-10 text-hero-fg/50 max-lg:hidden" />
      <div className="min-w-0">
        <p className="eyebrow !text-hero-fg-2">{eyebrow}</p>
        <h1 className="relative mt-4 font-display text-[clamp(32px,4.4vw,54px)] font-medium leading-[1.12] tracking-[-0.04em] [text-wrap:balance] desk:text-[30px]">
          <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden" />
          <TwoTone text={title} />
        </h1>
        <p className="mt-6 text-[17px] font-semibold tracking-[-0.01em]">{loginTitle}</p>
        <p className="mt-1.5 max-w-[46ch] text-[15px] leading-relaxed text-hero-fg-2">{loginSub}</p>
        <ol className="mt-6 flex flex-col gap-3">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3 text-[15px] font-medium">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-hero-fg text-[13px] font-bold text-hero">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <div className="mt-8">
          <LoginLinks next={next} />
        </div>
      </div>
      <div className="relative mx-auto w-full max-w-[420px] max-lg:max-w-[260px]">
        <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[14%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
        <Ill name={ill.name} w={ill.w} h={ill.h} eager className="hero-float w-full" />
      </div>
    </section>
  );
}
