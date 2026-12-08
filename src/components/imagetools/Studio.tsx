"use client";

import type { ReactNode } from "react";
import { ArrowLeft, MediaImagePlus, Settings } from "iconoir-react";
import { cn } from "@/lib/utils";
import TwoTone from "@/components/ui/TwoTone";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import DropZone from "@/components/shared/ImageDropZone";
import Fold, { Ill } from "./Fold";

/**
 * Bahan halaman alat "Studio Kertas" (Skybox, Hapus background, Upscale, GIF ke LED, Obfuscator):
 * - UploadHero : layar kosong = panel amber ala hero landing; seluruh panel menerima tarik-lepas.
 * - ToolTop    : kepala ringkas saat bekerja (judul + file + aksi ganti/hapus) — panel amber tidak diulang.
 * - Stage      : bidang pratinjau besar = fokus halaman.
 * - Drawer     : SATU laci "Atur sendiri" untuk semua opsi teknis.
 * - ActionBar  : bar aksi menempel di bawah layar — status (satu kalimat) + tombol utama.
 */

export function UploadHero({
  eyebrow,
  title,
  sub,
  cta,
  hint,
  onFiles,
  accept,
  multiple,
  ill = "icon-upload",
  extra,
  steps,
  busy,
}: {
  eyebrow: string;
  title: string;
  sub: string;
  cta: string;
  /** satu baris kecil di bawah tombol (format, privasi) */
  hint?: string;
  onFiles?: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  ill?: "icon-upload" | "smart" | "start" | "hero";
  /** tautan sekunder (mis. jalur lain) — di luar area klik unggah */
  extra?: ReactNode;
  /** "cara kerja" tiga langkah di bawah panel — garis amber pemisah ala baris angka landing */
  steps?: readonly string[];
  busy?: boolean;
}) {
  const big = ill !== "icon-upload";
  const body = (
    <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10 desk:gap-6">
      <div className="min-w-0">
        <p className="eyebrow !text-hero-fg-2 desk:hidden">{eyebrow}</p>
        <h1 className="relative mt-4 font-display text-[clamp(34px,4.6vw,60px)] font-medium leading-[1.1] tracking-[-0.04em] [text-wrap:balance] desk:mt-0 desk:text-[30px]">
          <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
          <TwoTone text={title} />
        </h1>
        <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.6] text-hero-fg-2 desk:mt-3 desk:text-[13.5px]">{sub}</p>
        <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 desk:mt-5">
          <span
            className={cn(
              "inline-flex h-[52px] items-center gap-2 rounded-full bg-hero-fg px-7 text-[16px] font-semibold text-hero transition-[translate,opacity] duration-150 group-hover:opacity-90 group-active:translate-y-px desk:h-10 desk:rounded-[8px] desk:px-5 desk:text-[14px]",
              busy && "opacity-60",
            )}
          >
            <MediaImagePlus width={20} height={20} aria-hidden="true" /> {cta}
          </span>
          {hint && <span className="text-[13.5px] text-hero-fg-2">{hint}</span>}
        </div>
      </div>
      <div className="relative isolate mx-auto -mb-10 w-full max-w-[380px] self-end max-md:max-w-[240px] sm:-mb-14 desk:-mb-7 desk:max-w-[220px]">
        <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[14%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
        <Ill
          name={ill}
          w={big ? 1000 : 192}
          h={big ? 800 : 192}
          className={cn("hero-float block w-full !bg-transparent !p-0", !big && "mx-auto w-[78%]")}
        />
      </div>
    </div>
  );

  return (
    <>
    <div className="rise relative isolate overflow-hidden rounded-[22px] bg-hero text-hero-fg desk:rounded-[14px]">
      <Petal className="pointer-events-none absolute -right-12 -top-14 -z-10 w-[190px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100 desk:w-[120px]" />
      <Curl className="pointer-events-none absolute bottom-6 left-[46%] w-12 text-hero-fg/50 max-md:hidden desk:hidden" />
      {onFiles ? (
        <DropZone
          label={cta}
          multiple={multiple}
          accept={accept}
          onFiles={onFiles}
          className="group block px-6 py-10 data-[over]:bg-[color-mix(in_oklab,var(--hero-fg)_8%,transparent)] sm:px-12 sm:py-14 desk:px-7 desk:py-7"
        >
          {body}
        </DropZone>
      ) : (
        <div className="px-6 py-10 sm:px-12 sm:py-14 desk:px-7 desk:py-7">{body}</div>
      )}
      {extra && <div className="relative flex flex-wrap gap-x-6 gap-y-2 border-t-[1.5px] border-hero-fg/15 bg-hero px-6 py-4 sm:px-12 desk:px-7 desk:py-3">{extra}</div>}
    </div>
    {steps && (
      <ol className="rise mt-10 grid gap-6 [animation-delay:90ms] sm:grid-cols-3 sm:gap-0 desk:mt-6">
        {steps.map((x, i) => (
          <li key={x} className={cn("flex gap-4 sm:px-8 sm:first:pl-0", i > 0 && "sm:border-l-[1.5px] sm:border-brand")}>
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-brand text-[14px] font-bold tabular-nums text-on-brand ring-[1.5px] ring-fg desk:size-6 desk:text-[12px]">
              {i + 1}
            </span>
            <p className="pt-1 text-[15px] leading-relaxed text-fg-2 desk:pt-0.5 desk:text-[13px]">{x}</p>
          </li>
        ))}
      </ol>
    )}
    </>
  );
}

/** Tautan sekunder di kaki UploadHero */
export function HeroLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="link-line min-h-11 cursor-pointer text-left text-[14px] font-semibold text-hero-fg hover:opacity-80 desk:min-h-8 desk:text-[13px]">
      {children}
    </button>
  );
}

/** Kepala ringkas saat bekerja */
export function ToolTop({ title, meta, actions, back }: { title: string; meta?: ReactNode; actions?: ReactNode; back?: { label: string; onClick: () => void } }) {
  return (
    <div className="rise mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 desk:mb-3">
      <div className="min-w-0">
        {back && (
          <button
            type="button"
            onClick={back.onClick}
            className="mb-2 inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-[14px] font-semibold text-fg-2 transition-colors hover:text-fg desk:min-h-7 desk:text-[13px]"
          >
            <ArrowLeft width={16} height={16} aria-hidden="true" /> {back.label}
          </button>
        )}
        <h1 className="font-display text-[clamp(28px,3vw,40px)] font-medium leading-[1.12] tracking-[-0.035em] [text-wrap:balance] desk:text-[22px]">
          <TwoTone text={title} />
        </h1>
        {meta && <div className="mt-2 min-w-0 text-[13.5px] tabular-nums text-fg-3 desk:mt-1 desk:text-[12.5px]">{meta}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Tombol "Ganti file" yang juga menerima tarik-lepas */
export function ReplaceButton({ label, onFiles, accept, disabled }: { label: string; onFiles: (files: File[]) => void; accept?: string; disabled?: boolean }) {
  return (
    <DropZone label={label} accept={accept} onFiles={onFiles} className={cn("rounded-full desk:rounded-[8px]", disabled && "pointer-events-none opacity-50")}>
      <span className={buttonClass("outline", "md")}>
        <MediaImagePlus width={18} height={18} /> {label}
      </span>
    </DropZone>
  );
}

/** Bidang pratinjau besar — lembar kertas berbingkai garis rambut */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={cn("rise rounded-[18px] bg-paper p-3 sm:p-5 desk:rounded-[12px] desk:p-3", className)}>
      {children}
    </section>
  );
}

/** Satu laci untuk semua opsi teknis */
export function Drawer({ title, meta, children, className }: { title: string; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("mt-5 rounded-[14px] border-[1.5px] border-line px-5 py-1.5 desk:mt-3 desk:rounded-[10px] desk:px-4", className)}>
      <Fold
        title={
          <span className="inline-flex items-center gap-2.5 text-[15px] text-fg desk:text-[13px]">
            <Settings width={18} height={18} aria-hidden="true" /> {title}
          </span>
        }
        meta={meta}
      >
        <div className="pb-4">{children}</div>
      </Fold>
    </div>
  );
}

/** Kelompok di dalam laci: judul kecil biasa (bukan eyebrow kapital) + isi */
export function DrawerGroup({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)}>
      <h3 className="text-[14px] font-semibold text-fg desk:text-[13px]">{title}</h3>
      {children}
    </div>
  );
}

/**
 * Bar aksi menempel di bawah layar: kiri = kontrol utama opsional, tengah = status satu kalimat, kanan = tombol.
 * HP: di atas tab bar bawah (76px), menumpuk jadi dua baris; app desktop: di atas transport bar.
 */
export function ActionBar({ lead, status, children }: { lead?: ReactNode; status?: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 mt-5 tabless:bottom-4 desk:bottom-[calc(var(--dock-h)+10px)] desk:mt-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[18px] border-[1.5px] border-fg bg-surface px-4 py-3 shadow-[var(--elev-3,0_12px_32px_rgba(0,0,0,0.18))] sm:px-5 desk:rounded-[10px] desk:border desk:py-2">
        {lead && <div className="min-w-0 max-sm:w-full">{lead}</div>}
        <div className="min-w-0 flex-1 max-sm:basis-full">{status}</div>
        <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:[&>*]:flex-1">{children}</div>
      </div>
    </div>
  );
}

/** Status satu kalimat di ActionBar */
export function Status({ tone = "muted", children }: { tone?: "muted" | "ok" | "warn" | "busy"; children: ReactNode }) {
  return (
    <p role="status" className={cn("flex items-center gap-2.5 text-[14px] leading-snug desk:text-[12.5px]", tone === "warn" ? "text-warn" : tone === "muted" ? "text-fg-3" : "text-fg-2")}>
      <span
        aria-hidden="true"
        className={cn(
          "size-2 shrink-0 rounded-full ring-[1.5px] ring-fg",
          tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : tone === "busy" ? "animate-pulse bg-brand" : "bg-transparent",
        )}
      />
      <span className="min-w-0">{children}</span>
    </p>
  );
}
