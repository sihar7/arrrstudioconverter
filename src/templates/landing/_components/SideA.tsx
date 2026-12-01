"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Link as LinkIcon, Play } from "iconoir-react";
import { useT } from "@/hooks/useT";
import { cn, formatDuration } from "@/lib/utils";

/**
 * Landing "Side A" (desain 2026-12-01): halaman dibaca seperti sisi A piringan —
 * hero = kolom tempel link (aksi utama) + gelombang suara besar yang berubah bentuk mengikuti preset,
 * isi = daftar lagu bernomor, dan bar transport menempel di bawah (posisi gulir = playhead).
 */

// ── Gelombang ────────────────────────────────────────────────────────────────────────────────
const BARS = 120;
const SONG_SEC = 204; // contoh lagu 3:24
const TIMELINE_SEC = 270; // lebar penuh = 4:30, supaya Slowed (4:00) masih muat

/** Amplop lagu contoh, deterministik (tanpa Math.random → server & client sama): intro · verse · chorus · outro */
function envelope(x: number) {
  const sections = 0.35 + 0.25 * Math.sin(x * Math.PI) + (x > 0.42 && x < 0.62 ? 0.25 : 0) + (x > 0.78 && x < 0.9 ? 0.2 : 0);
  const grain = 0.5 + 0.5 * Math.sin(x * 211.7) * Math.cos(x * 97.3);
  const fade = Math.min(1, x / 0.05) * Math.min(1, (1 - x) / 0.06);
  return Math.max(0.06, Math.min(1, sections * (0.55 + 0.45 * grain) * fade));
}

type PresetId = "orig" | "bypass" | "nightcore" | "slowed";
const PRESETS: { id: PresetId; speed: number; playback: number | null }[] = [
  { id: "orig", speed: 1, playback: null },
  { id: "bypass", speed: 1.4, playback: 0.7143 },
  { id: "nightcore", speed: 1.25, playback: null },
  { id: "slowed", speed: 0.85, playback: null },
];

function Waveform() {
  const { t } = useT();
  const w = t.sideA.wave;
  const [preset, setPreset] = useState<PresetId>("bypass");
  const [hover, setHover] = useState<number | null>(null);
  const p = PRESETS.find((x) => x.id === preset)!;
  const songLen = SONG_SEC / p.speed;
  const filled = songLen / TIMELINE_SEC; // bagian timeline yang berisi lagu

  // Tinggi tiap bar untuk preset aktif: lagu dipadatkan/direnggangkan ke `filled`, sisanya sunyi
  const heights = useMemo(
    () => Array.from({ length: BARS }, (_, i) => {
      const x = (i + 0.5) / BARS;
      // 3 desimal: server & browser menulis angka yang sama (tanpa hydration mismatch)
      return x <= filled ? Math.round(envelope(x / filled) * 1000) / 1000 : 0;
    }),
    [filled],
  );

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setHover(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)));
  };
  const head = hover ?? filled;
  const headSec = Math.min(head, filled) * TIMELINE_SEC;

  return (
    <div className="reveal">
      {/* Preset = radio; tiap pilihan mengubah bentuk & durasi gelombang di bawahnya */}
      <div role="radiogroup" aria-label={w.label} className="flex flex-wrap items-center gap-x-1 gap-y-2">
        {PRESETS.map((x) => {
          const on = x.id === preset;
          return (
            <button
              key={x.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPreset(x.id)}
              className={cn(
                "group relative h-10 cursor-pointer rounded-full px-4 text-[13.5px] font-semibold transition-[background-color,color,scale] duration-200 active:scale-[0.96]",
                on ? "bg-fg text-bg" : "text-fg-3 hover:bg-fg/[0.06] hover:text-fg",
              )}
            >
              {w.presets[x.id]}
              <span className={cn("ml-1.5 font-mono text-[11.5px] font-medium", on ? "text-bg/60" : "text-fg-3")}>{x.speed}×</span>
            </button>
          );
        })}
      </div>

      <div
        className="relative mt-6 h-[132px] cursor-crosshair touch-none select-none sm:h-[180px]"
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        aria-hidden="true"
      >
        <div className="absolute inset-0 flex items-center gap-[2px] sm:gap-[3px]">
          {heights.map((h, i) => {
            const x = (i + 0.5) / BARS;
            return (
              <span
                key={i}
                className={cn(
                  "w-full rounded-full transition-[scale,background-color] duration-500 ease-[var(--ease)] motion-reduce:transition-none",
                  h === 0 ? "bg-fg/[0.07]" : x <= head ? "bg-fg" : "bg-fg/30",
                )}
                style={{ height: "100%", scale: `1 ${Math.max(0.03, h)}`, transitionDelay: `${i * 3}ms` }}
              />
            );
          })}
        </div>
        {/* Playhead */}
        <span className="absolute inset-y-0 w-px bg-fg transition-[left] duration-150" style={{ left: `${head * 100}%` }}>
          <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded-full bg-fg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-bg">
            {formatDuration(headSec)}
          </span>
        </span>
      </div>

      {/* Fakta preset — satu baris, angka nyata */}
      <dl className="mt-5 flex flex-wrap items-baseline gap-x-8 gap-y-2 border-t border-[var(--hairline)] pt-4 text-[13.5px]">
        <div className="flex items-baseline gap-2">
          <dt className="text-fg-3">{w.length}</dt>
          <dd className="font-mono font-semibold tabular-nums text-fg">
            {formatDuration(SONG_SEC)} → {formatDuration(songLen)}
          </dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="text-fg-3">{w.inGame}</dt>
          <dd className="font-semibold text-fg">{p.playback ? `PlaybackSpeed ${p.playback}` : w.noSetting}</dd>
        </div>
        <p className="text-fg-3 sm:ml-auto">{w.notes[p.id]}</p>
      </dl>
    </div>
  );
}

// ── Hero ─────────────────────────────────────────────────────────────────────────────────────
function Hero() {
  const { t } = useT();
  const s = t.sideA;
  const router = useRouter();
  const [link, setLink] = useState("");

  const go = (e: FormEvent) => {
    e.preventDefault();
    const v = link.trim();
    router.push(v ? `/converter?link=${encodeURIComponent(v)}` : "/converter");
  };

  return (
    <section data-track="0" className="relative pt-[calc(var(--nav-h)+48px)] sm:pt-[calc(var(--nav-h)+80px)]">
      <div className="mx-auto w-full max-w-[var(--wrap)] px-4 sm:px-8">
        <p className="rise font-mono text-[12px] tracking-[0.14em] text-fg-3">{s.label}</p>
        <h1 className="rise mt-5 max-w-[16ch] font-display text-[clamp(40px,6vw,84px)] font-semibold leading-[1.02] tracking-[-0.045em] [text-wrap:balance] [animation-delay:60ms]">
          {s.title}
        </h1>

        {/* Aksi utama: tempel link → langsung masuk antrean Converter */}
        <form onSubmit={go} className="rise mt-9 max-w-[720px] [animation-delay:120ms]">
          <label htmlFor="sidea-link" className="sr-only">
            {s.inputLabel}
          </label>
          <div className="group flex items-center gap-2 rounded-full border border-line bg-surface/80 p-1.5 pl-5 transition-[border-color,box-shadow] duration-200 focus-within:border-fg-3 focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent)_14%,transparent)] hover:border-line-2">
            <LinkIcon width={18} height={18} aria-hidden="true" className="shrink-0 text-fg-3 transition-colors group-focus-within:text-fg" />
            <input
              id="sidea-link"
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder={s.placeholder}
              className="h-12 min-w-0 flex-1 bg-transparent text-[16px] text-fg placeholder:text-fg-3 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-accent bg-[image:var(--sheen)] px-5 text-[15px] font-semibold text-on-accent transition-[scale,box-shadow] duration-150 hover:shadow-[var(--glow)] active:scale-[0.97]"
            >
              {s.cta}
              <ArrowRight width={16} height={16} aria-hidden="true" />
            </button>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 pl-5 text-[13px] text-fg-3">
            <span>{s.sources}</span>
            <Link href="/youtube" className="link-line inline-flex items-center gap-1 text-fg-2 hover:text-fg">
              <Play width={13} height={13} aria-hidden="true" /> {s.noLink}
            </Link>
          </p>
        </form>

        <div className="mt-12 sm:mt-14">
          <Waveform />
        </div>
      </div>
    </section>
  );
}

// ── Daftar lagu ──────────────────────────────────────────────────────────────────────────────
function Tracklist() {
  const { t } = useT();
  const s = t.sideA;
  const hrefs = ["/converter", "/converter", "/settings", "/library", "/download"];
  return (
    <section data-track="1" className="mx-auto mt-28 w-full max-w-[var(--wrap)] px-4 sm:mt-36 sm:px-8">
      <div className="reveal flex items-baseline justify-between gap-6 border-b border-line pb-4">
        <h2 className="font-display text-[clamp(26px,3vw,36px)] font-semibold tracking-[-0.03em]">{s.listTitle}</h2>
        <span className="font-mono text-[12px] text-fg-3">{s.listMeta}</span>
      </div>
      <ol>
        {s.tracks.map((tr, i) => (
          <li key={tr.title} className="reveal" style={{ transitionDelay: `${i * 60}ms` }}>
            <Link
              href={hrefs[i] ?? "/converter"}
              className="group relative grid grid-cols-[44px_1fr] items-baseline gap-x-4 gap-y-1 border-b border-[var(--hairline)] py-6 transition-colors sm:grid-cols-[72px_1fr_auto] sm:py-7"
            >
              {/* Sorotan baris: garis "progres" menyapu dari kiri saat di-hover */}
              <span
                aria-hidden="true"
                className="absolute bottom-[-1px] left-0 h-px w-full origin-left scale-x-0 bg-fg transition-transform duration-500 ease-[var(--ease)] group-hover:scale-x-100 motion-reduce:transition-none"
              />
              <span className="font-mono text-[13px] tabular-nums text-fg-3 transition-colors group-hover:text-fg">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block font-display text-[clamp(20px,2.2vw,28px)] font-semibold tracking-[-0.02em] transition-transform duration-300 ease-[var(--ease)] group-hover:translate-x-1.5">
                  {tr.title}
                </span>
                <span className="mt-1.5 block max-w-[60ch] text-[15px] leading-relaxed text-fg-2">{tr.desc}</span>
              </span>
              <span className="col-start-2 font-mono text-[12.5px] text-fg-3 sm:col-start-auto sm:text-right">{tr.meta}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

// ── Bar transport (menempel di bawah) ───────────────────────────────────────────────────────
function Transport() {
  const { t } = useT();
  const s = t.sideA;
  const [progress, setProgress] = useState(0);
  const [track, setTrack] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    const read = () => {
      raf.current = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
      // Track aktif = section bertanda data-track terakhir yang sudah melewati tengah layar
      let cur = 0;
      document.querySelectorAll<HTMLElement>("[data-track]").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.5) cur = Number(el.dataset.track) || 0;
      });
      setTrack(cur);
    };
    const onScroll = () => {
      if (!raf.current) raf.current = requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    // Layar lebar saja (≥ 1280px), di tengah: banner cookie di kiri & deck toast di kanan tetap lega
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-40 hidden w-[420px] -translate-x-1/2 xl:block desk:hidden">
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-line/70 bg-[var(--glass)] py-1.5 pl-4 pr-1.5 shadow-[var(--shadow)] backdrop-blur-xl">
        <span className="font-mono text-[11.5px] tabular-nums text-fg-3">{String(track + 1).padStart(2, "0")}</span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{s.trackNames[track] ?? s.trackNames[0]}</p>
          <div className="mt-1 h-[3px] overflow-hidden rounded-full bg-fg/[0.1]">
            <div className="h-full origin-left rounded-full bg-fg" style={{ transform: `scaleX(${progress})` }} />
          </div>
        </div>
        <Link
          href="/converter"
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-accent bg-[image:var(--sheen)] px-4 text-[13.5px] font-semibold text-on-accent transition-[scale] duration-150 active:scale-[0.96]"
        >
          {s.openConverter}
          <ArrowRight width={14} height={14} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export { Hero as SideAHero, Tracklist as SideATracklist, Transport as SideATransport };
