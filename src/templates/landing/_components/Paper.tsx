"use client";

import { Fragment, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppleMac, ArrowUpRight, Check, Windows } from "iconoir-react";
import { useT } from "@/hooks/useT";
import { withBase } from "@/Url/Url";
import { buttonClass } from "@/components/ui/buttonStyles";
import { cn } from "@/lib/utils";
import { Curl, Petal, Rays, Squiggle } from "@/components/shared/Doodles";

/**
 * Landing "Studio Kertas" (2026-12-09) — susunan mengikuti referensi landing e-learning amber/krem/tinta:
 * hero amber + ilustrasi · baris angka · seksi krem "pintar" · fitur (kartu tinta + 4 kartu) · preset di seksi tinta ·
 * "mudah mulai" · pita CTA amber · aplikasi desktop. Ilustrasi = PNG transparan (public/landing/ill), garis tinta;
 * di tema gelap diberi alas (busur amber di hero, lembar kertas di tempat lain) supaya garisnya tetap terbaca.
 */

type Tone = "ink" | "line" | "onbrand";

const ILL = (name: string) => withBase(`/landing/ill/${name}.webp`);

/** "{Kata}" di dalam string → pill aksen serif miring */
function Accent({ text, tone }: { text: string; tone?: Tone }) {
  const parts = text.split(/(\{[^}]+\})/);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("{") ? (
          <span key={i} className="accent-word" data-tone={tone}>
            {p.slice(1, -1)}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/** Judul multi-baris; tiap baris blok sendiri supaya patahan baris sama dengan desain */
function Lines({ lines, tone }: { lines: readonly string[]; tone?: Tone }) {
  return (
    <>
      {lines.map((l, i) => (
        <span key={i} className="block">
          <Accent text={l} tone={tone} />
        </span>
      ))}
    </>
  );
}

function Ill({ name, w, h, className, eager }: { name: string; w: number; h: number; className?: string; eager?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={ILL(name)}
      alt=""
      width={w}
      height={h}
      decoding="async"
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      className={cn("h-auto select-none", className)}
      draggable={false}
    />
  );
}

/* ── 1 · Hero ──────────────────────────────────────────────────────────────────────────────── */
function Hero() {
  const { t } = useT();
  const s = t.paper;
  const router = useRouter();
  const [link, setLink] = useState("");
  const go = (e: FormEvent) => {
    e.preventDefault();
    const v = link.trim();
    router.push(v ? `/converter?link=${encodeURIComponent(v)}` : "/converter");
  };

  return (
    <section className="relative isolate overflow-hidden bg-hero text-hero-fg">
      {/* Kelopak besar di tepi — sedikit lebih terang dari amber (terang) / amber tipis (gelap) */}
      <Petal className="pointer-events-none absolute -left-24 top-[46%] -z-10 w-[260px] rotate-12 text-[color-mix(in_oklab,var(--brand)_60%,#fff)] light:opacity-100 opacity-[0.07] max-md:hidden" />
      <Petal className="pointer-events-none absolute -right-16 top-[24%] -z-10 w-[220px] -rotate-6 text-[color-mix(in_oklab,var(--brand)_60%,#fff)] light:opacity-100 opacity-[0.07] max-md:hidden" />
      <Squiggle className="pointer-events-none absolute left-[7%] top-[52%] w-12 text-hero-fg/70 max-lg:hidden" />
      <Curl className="pointer-events-none absolute bottom-6 right-[9%] w-14 text-hero-fg/70 max-lg:hidden" />

      <div className="mx-auto grid max-w-[var(--wrap)] gap-8 px-5 pt-[calc(var(--nav-h)+40px)] sm:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:pt-[calc(var(--nav-h)+64px)]">
        <h1 className="rise font-display text-[clamp(42px,5.6vw,80px)] font-medium leading-[1.08] tracking-[-0.04em]">
          <span className="spark-mark block">{s.heroTitle[0]}</span>
          <span className="mt-1 block">
            <Accent text={s.heroTitle[1]} tone="ink" />
          </span>
        </h1>

        <div className="rise flex flex-col justify-center [animation-delay:90ms] lg:pt-4">
          <p className="max-w-[44ch] text-[16px] leading-[1.6] text-hero-fg-2">{s.heroSub}</p>
          {/* Aksi utama: tempel link → langsung masuk antrean Converter */}
          <form onSubmit={go} className="mt-7 max-w-[460px]">
            <label htmlFor="paper-link" className="sr-only">
              {s.linkLabel}
            </label>
            <div className="flex items-center gap-1.5 rounded-full border-[1.5px] border-hero-fg bg-transparent p-1 pl-5 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--hero-fg)_18%,transparent)] light:bg-[color-mix(in_oklab,var(--hero-bg)_70%,#fff)]">
              <input
                id="paper-link"
                type="text"
                inputMode="url"
                autoComplete="off"
                spellCheck={false}
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder={s.linkPlaceholder}
                className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-hero-fg placeholder:text-hero-fg-2/80 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-hero-fg px-5 text-[14.5px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px"
              >
                {s.linkCta}
                <ArrowUpRight width={15} height={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </form>
          <Link
            href="/youtube"
            className="link-line mt-4 self-start pl-5 text-[13.5px] font-medium text-hero-fg-2 hover:text-hero-fg"
          >
            {s.findOnYoutube}
          </Link>
        </div>
      </div>

      {/* Ilustrasi duduk di tepi bawah hero; di gelap ada busur matahari amber di belakangnya */}
      <div className="relative mx-auto mt-12 w-full max-w-[600px] px-5 lg:mt-14">
        <span
          aria-hidden="true"
          className="absolute inset-x-[8%] bottom-0 top-[18%] -z-10 rounded-t-full bg-[var(--hero-halo)]"
        />
        <Ill name="hero" w={947} h={768} eager className="hero-float mx-auto block w-full" />
      </div>
    </section>
  );
}

/* ── 2 · Angka ─────────────────────────────────────────────────────────────────────────────── */
function Stats() {
  const { t } = useT();
  return (
    <section className="bg-bg">
      <dl className="mx-auto grid max-w-[1040px] grid-cols-2 gap-y-10 px-5 py-14 sm:px-8 md:grid-cols-4 md:py-[72px]">
        {t.paper.stats.map((x, i) => (
          <div
            key={x.label}
            className={cn(
              "reveal flex flex-col items-center text-center",
              i > 0 && "md:border-l-[1.5px] md:border-brand",
              i % 2 === 1 && "max-md:border-l-[1.5px] max-md:border-brand",
            )}
            style={{ transitionDelay: `${i * 70}ms` }}
          >
            <dd className="font-display text-[clamp(34px,3.6vw,48px)] font-medium tabular-nums tracking-[-0.03em]">{x.value}</dd>
            <dt className="mt-1 text-[13px] text-fg-3">{x.label}</dt>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ── 3 · Konversi pintar ───────────────────────────────────────────────────────────────────── */
function Smart() {
  const { t } = useT();
  const s = t.paper;
  return (
    <section className="bg-paper">
      <div className="mx-auto grid max-w-[var(--wrap)] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-20 lg:py-28">
        <div className="reveal ill-plate">
          <Ill name="smart" w={1099} h={827} className="w-full" />
        </div>
        <div className="reveal [transition-delay:80ms]">
          <h2 className="font-display text-[clamp(34px,3.9vw,56px)] font-medium leading-[1.14] tracking-[-0.035em]">
            <Lines lines={s.smartTitle} />
          </h2>
          <p className="mt-6 max-w-[46ch] text-[16px] leading-[1.7] text-fg-2">{s.smartBody}</p>
        </div>
      </div>
    </section>
  );
}

/* ── 4 · Fitur ─────────────────────────────────────────────────────────────────────────────── */
const ICONS: Record<string, string> = { approve: "icon-approve", upload: "icon-upload", preview: "icon-preview", history: "icon-history" };

function FeatureCard({ f, delay }: { f: { icon: string; title: string; desc: string }; delay: number }) {
  return (
    <article
      className="reveal group rounded-[10px] bg-surface p-7 shadow-[var(--elev-2)] transition-[translate,box-shadow] duration-300 ease-[var(--ease)] hover:-translate-y-1 hover:shadow-[var(--elev-3)]"
      style={{ transitionDelay: `${delay}ms` }}
    >
      <span className="ill-plate ill-plate-sm inline-block">
        <Ill name={ICONS[f.icon]} w={192} h={192} className="size-16 transition-transform duration-500 ease-[var(--ease)] group-hover:-rotate-6" />
      </span>
      <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.015em]">{f.title}</h3>
      <p className="mt-2.5 text-[14px] leading-[1.65] text-fg-3">{f.desc}</p>
    </article>
  );
}

function Features() {
  const { t } = useT();
  const s = t.paper;
  const [first, ...rest] = s.features;
  return (
    <section className="bg-bg">
      <div className="mx-auto grid max-w-[1180px] gap-6 px-5 py-20 sm:px-8 md:grid-cols-3 lg:py-28">
        <div className="reveal relative flex flex-col justify-between gap-10 overflow-hidden rounded-[14px] bg-ink p-9 text-ink-fg md:col-span-2 lg:p-12">
          <Rays className="absolute left-7 top-6 w-6 text-brand" />
          <h2 className="font-display text-[clamp(30px,3.2vw,46px)] font-medium leading-[1.15] tracking-[-0.03em]">
            <Lines lines={s.featTitle} tone="line" />
          </h2>
          <Link href="/converter" className={buttonClass("brand", "md", "self-start")}>
            {s.featCta}
            <ArrowUpRight strokeWidth={2} aria-hidden="true" />
          </Link>
        </div>
        <FeatureCard f={first} delay={60} />
        {rest.map((f, i) => (
          <FeatureCard key={f.title} f={f} delay={i * 70} />
        ))}
      </div>
    </section>
  );
}

/* ── 5 · Preset populer (seksi tinta) ──────────────────────────────────────────────────────── */
function Presets() {
  const { t } = useT();
  const s = t.paper;
  const size: Record<string, [number, number]> = { tempo: [640, 565], songbook: [640, 514], chill: [640, 455] };
  return (
    <section className="bg-ink text-ink-fg">
      <div className="mx-auto max-w-[1180px] px-5 py-20 sm:px-8 lg:py-28">
        <h2 className="reveal text-center font-display text-[clamp(32px,3.6vw,52px)] font-medium tracking-[-0.035em]">
          <Accent text={s.presetsTitle} tone="line" />
        </h2>
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {s.presets.map((p, i) => (
            <li
              key={p.name}
              className="reveal group flex flex-col rounded-[10px] bg-surface p-5 text-fg shadow-[var(--elev-3)] transition-[translate] duration-300 ease-[var(--ease)] hover:-translate-y-1.5"
              style={{ transitionDelay: `${i * 80}ms` }}
            >
              <div className="ill-plate grid aspect-[4/3] place-items-center overflow-hidden rounded-[8px]">
                <Ill
                  name={`preset-${p.img}`}
                  w={size[p.img][0]}
                  h={size[p.img][1]}
                  className="max-h-full w-[88%] object-contain transition-transform duration-500 ease-[var(--ease)] group-hover:scale-[1.04]"
                />
              </div>
              <div className="mt-5 flex items-center justify-between gap-3 text-[12.5px] text-fg-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-fg">
                  <span aria-hidden="true" className="size-2 rounded-full bg-brand ring-[1.5px] ring-fg" />
                  {p.speed}
                </span>
                <span className="truncate">{p.note}</span>
              </div>
              <h3 className="mt-2.5 text-[19px] font-semibold tracking-[-0.015em]">{p.name}</h3>
              <Link href="/converter" className={buttonClass(i === 1 ? "brand" : "outline", "sm", "mt-5 self-start")}>
                {s.presetCta}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ── 6 · Mudah mulai ───────────────────────────────────────────────────────────────────────── */
function Start() {
  const { t } = useT();
  const s = t.paper;
  return (
    <section className="bg-bg">
      <div className="mx-auto grid max-w-[var(--wrap)] items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1fr] lg:gap-20 lg:py-28">
        <div className="reveal">
          <h2 className="font-display text-[clamp(34px,3.9vw,56px)] font-medium leading-[1.14] tracking-[-0.035em]">
            <Lines lines={s.startTitle} />
          </h2>
          <p className="mt-6 max-w-[44ch] text-[16px] leading-[1.7] text-fg-2">{s.startBody}</p>
          <ol className="mt-8 flex flex-col gap-4">
            {s.steps.map((step) => (
              <li key={step} className="flex items-center gap-3.5 text-[15px] font-medium">
                <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-on-brand ring-[1.5px] ring-fg">
                  <Check width={14} height={14} strokeWidth={2.4} />
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <div className="reveal ill-plate mx-auto w-full max-w-[520px] [transition-delay:80ms]">
          <Ill name="start" w={872} h={900} className="w-full" />
        </div>
      </div>
    </section>
  );
}

/* ── 7 · Pita CTA ──────────────────────────────────────────────────────────────────────────── */
function CtaBand() {
  const { t } = useT();
  const s = t.paper;
  return (
    // Pita amber menjembatani putih (atas) & krem (bawah), seperti referensi
    <section className="bg-[linear-gradient(var(--bg)_0_50%,var(--paper)_50%_100%)]">
      <div className="mx-auto max-w-[1180px] px-5 sm:px-8">
        <div className="reveal relative grid items-end gap-6 overflow-hidden rounded-[18px] bg-brand px-7 pt-10 text-on-brand ring-[1.5px] ring-[color-mix(in_oklab,var(--on-brand)_14%,transparent)] md:grid-cols-[1fr_1.05fr] md:px-14 md:pt-6">
          <Rays className="absolute right-7 top-5 w-8 text-on-brand" />
          <Ill name="cta" w={918} h={754} className="order-2 mx-auto w-full max-w-[440px] md:order-1" />
          <div className="order-1 pb-2 md:order-2 md:self-center md:pb-0">
            <h2 className="font-display text-[clamp(28px,3vw,42px)] font-medium leading-[1.15] tracking-[-0.03em]">
              <Accent text={s.ctaTitle} tone="onbrand" />
            </h2>
            <p className="mt-4 max-w-[38ch] text-[15px] leading-[1.6] text-on-brand-2">
              {s.ctaBody}
            </p>
            <Link
              href="/converter"
              className="state-layer mt-7 inline-flex h-11 items-center gap-2 rounded-full bg-on-brand px-6 text-[15px] font-semibold text-brand transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px"
            >
              {s.ctaButton}
              <ArrowUpRight width={17} height={17} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── 8 · Aplikasi desktop ──────────────────────────────────────────────────────────────────── */
function StoreButton({ Icon, top, bottom }: { Icon: typeof Windows; top: string; bottom: string }) {
  return (
    <Link
      href="/download"
      className="inline-flex h-[52px] items-center gap-3 rounded-[10px] bg-fg px-4 pr-5 text-bg transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--glow-strong)] active:translate-y-0"
    >
      <Icon width={24} height={24} aria-hidden="true" />
      <span className="flex flex-col text-left leading-none">
        <span className="text-[10.5px] opacity-75">{top}</span>
        <span className="mt-1 text-[16px] font-semibold tracking-[-0.01em]">{bottom}</span>
      </span>
    </Link>
  );
}

function DesktopApp() {
  const { t } = useT();
  const s = t.paper;
  return (
    <section className="relative isolate overflow-hidden bg-paper">
      <Petal className="pointer-events-none absolute -left-20 top-10 -z-10 w-[200px] rotate-12 text-brand-soft max-md:hidden" />
      <Petal className="pointer-events-none absolute -right-24 bottom-0 -z-10 w-[240px] -rotate-12 text-brand opacity-20 light:opacity-90 max-md:hidden" />
      <div className="mx-auto flex max-w-[var(--wrap)] flex-col items-center px-5 py-20 text-center sm:px-8 lg:py-24">
        <h2 className="reveal font-display text-[clamp(32px,3.6vw,52px)] font-medium leading-[1.15] tracking-[-0.035em]">
          <Lines lines={s.appTitle} />
        </h2>
        <div className="reveal mt-9 flex flex-wrap justify-center gap-3 [transition-delay:80ms]">
          <StoreButton Icon={Windows} {...s.appWindows} />
          <StoreButton Icon={AppleMac} {...s.appMac} />
        </div>
      </div>
    </section>
  );
}

export function PaperLanding(): ReactNode {
  return (
    <>
      <Hero />
      <Stats />
      <Smart />
      <Features />
      <Presets />
      <Start />
      <CtaBand />
      <DesktopApp />
    </>
  );
}
