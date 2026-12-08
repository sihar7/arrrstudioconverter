"use client";

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, Plus, Upload, WarningTriangle } from "iconoir-react";
import { useAppSelector } from "@/store/hooks";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import TwoTone from "@/components/ui/TwoTone";
import CardBox from "@/components/shared/CardBox";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import { Curl, Petal, Rays } from "@/components/shared/Doodles";
import { Ill, StepMark } from "@/components/roblox/PaperBits";
import Button from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import { Input, Textarea } from "@/components/ui/Field";
import Segmented from "@/components/ui/Segmented";
import { ACCEPT, MAX_FILES, useFileUpload, type UploadSettings } from "../_hooks/useFileUpload";
import FileRow from "./FileRow";

/** Baris pengaturan (label kiri, kontrol kanan; HP bertumpuk) */
function Row({ label, hint, htmlFor, children }: { label: string; hint?: ReactNode; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-b border-line/70 py-5 md:grid-cols-[minmax(0,220px)_minmax(0,1fr)] md:gap-8 desk:py-3.5 desk:md:grid-cols-[180px_minmax(0,1fr)]">
      <div className="min-w-0">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-[15px] font-semibold text-fg desk:text-[13px]">
            {label}
          </label>
        ) : (
          <p className="text-[15px] font-semibold text-fg desk:text-[13px]">{label}</p>
        )}
        {hint && <p className="mt-1 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">{hint}</p>}
      </div>
      <div className="min-w-0 md:self-center">{children}</div>
    </div>
  );
}

/**
 * Upload file audio ke Roblox — alur 1 Pilih file (panel jatuhkan berilustrasi ala hero) → 2 Cek & atur
 * (tracklist + pengaturan bersama) → 3 Upload (bar aksi menempel di bawah, alasan bila belum bisa).
 * Logika kirim/upload ada di useFileUpload (tidak diubah).
 */
export default function UploadScreen() {
  const { t, f } = useT();
  const U = t.fileUpload;
  const u = t.upload;
  const roblox = useAppSelector((s) => s.roblox);
  const up = useFileUpload();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const uid = useId();

  const [settings, setSettings] = useState<UploadSettings>(() => ({
    creatorType: roblox.creatorType,
    creatorId: roblox.creatorId,
    description: "",
    permission: roblox.defaultPermission,
    placeId: roblox.placeId,
  }));
  const set = (p: Partial<UploadSettings>) => setSettings((s) => ({ ...s, ...p }));

  const hasKey = Boolean(roblox.apiKey);
  const creatorOk = /^\d{1,20}$/.test(settings.creatorId);
  const placeOk = settings.permission !== "place" || /^\d{1,20}$/.test(settings.placeId);
  const ready = hasKey && creatorOk && placeOk;
  const pending = up.items.filter((i) => i.status === "idle" || i.status === "error").length;
  const doneCount = up.items.filter((i) => i.status === "done").length;
  const has = up.items.length > 0;
  const allDone = has && doneCount === up.items.length;

  // Bar aksi: satu kalimat status — alasan nonaktif / berjalan / selesai / siap
  const why = !hasKey ? U.whyNoKey : !creatorOk ? U.whyCreator : !placeOk ? U.whyPlace : null;
  const barText = up.busy ? U.busyNote : allDone ? U.allDoneSub : why ?? f(U.readyNote, { n: pending });

  // Pratinjau: satu elemen audio untuk semua baris
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  const togglePlay = (key: string, url: string) => {
    audio.current ??= new Audio();
    const a = audio.current;
    a.onended = () => setPlaying(null);
    if (playing === key) {
      a.pause();
      setPlaying(null);
      return;
    }
    a.src = url;
    void a.play().then(() => setPlaying(key)).catch(() => setPlaying(null));
  };
  const remove = (key: string) => {
    if (playing === key) {
      audio.current?.pause();
      setPlaying(null);
    }
    up.remove(key);
  };

  const onDrag = (e: DragEvent, kind: "enter" | "leave" | "over" | "drop") => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    if (kind === "enter") dragDepth.current++;
    if (kind === "leave") dragDepth.current--;
    if (kind === "drop") {
      dragDepth.current = 0;
      up.add(Array.from(e.dataTransfer.files));
    }
    setDragging(dragDepth.current > 0);
  };
  const pick = () => inputRef.current?.click();
  const submit = () => {
    if (ready && pending && !up.busy) void up.uploadAll(settings);
  };

  return (
    <div
      className="flex flex-col gap-14 pb-8 desk:gap-8"
      onDragEnter={(e) => onDrag(e, "enter")}
      onDragLeave={(e) => onDrag(e, "leave")}
      onDragOver={(e) => onDrag(e, "over")}
      onDrop={(e) => onDrag(e, "drop")}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={[...ACCEPT, "audio/mpeg", "audio/ogg", "audio/wav", "audio/flac"].join(",")}
        className="hidden"
        onChange={(e) => {
          if (e.target.files) up.add(Array.from(e.target.files));
          e.target.value = "";
        }}
      />

      {/* ── 1 · Pilih file: seluruh panel = area jatuhkan ─────────────────────────────── */}
      <section
        aria-labelledby={`${uid}-h1`}
        className={cn(
          "rise relative isolate grid items-center gap-8 overflow-hidden rounded-[18px] bg-hero text-hero-fg transition-[box-shadow] duration-200 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] desk:rounded-[14px]",
          has ? "px-6 py-7 sm:px-10 sm:py-8 desk:px-6 desk:py-5" : "px-6 py-9 sm:px-10 sm:py-12 desk:px-7 desk:py-7",
          dragging && "shadow-[inset_0_0_0_3px_var(--hero-fg)]",
        )}
      >
        <Petal className="pointer-events-none absolute -right-10 -top-12 -z-10 w-[160px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100" />
        <Curl className="pointer-events-none absolute bottom-5 left-[52%] w-10 text-hero-fg/50 max-lg:hidden desk:hidden" />
        {/* Garis putus-putus = tanda "lepas di sini" — hanya tampil saat file sedang ditarik */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-3 rounded-[12px] border-2 border-dashed border-hero-fg/70 transition-opacity duration-200",
            dragging ? "opacity-100" : "opacity-0",
          )}
        />
        <div className="min-w-0">
          <p className="flex items-center gap-2.5 text-[14px] font-semibold text-hero-fg-2 desk:text-[12.5px]">
            <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-hero-fg text-[13px] font-bold text-hero desk:size-6 desk:text-[12px]">
              1
            </span>
            {U.step1}
          </p>
          <h1
            id={`${uid}-h1`}
            className={cn(
              "relative mt-4 font-display font-medium leading-[1.12] tracking-[-0.04em] [text-wrap:balance] desk:mt-3",
              has ? "text-[clamp(28px,3vw,40px)] desk:text-[24px]" : "text-[clamp(32px,4.4vw,54px)] desk:text-[30px]",
            )}
          >
            <Rays className="absolute -left-5 -top-4 w-5 text-hero-fg max-sm:hidden desk:hidden" />
            {dragging ? U.dropActive : <TwoTone text={U.title} />}
          </h1>
          <p className="mt-3 max-w-[46ch] text-[15px] leading-relaxed text-hero-fg-2 desk:text-[13px]">{U.sub}</p>

          <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-3 desk:mt-5">
            <button
              type="button"
              onClick={pick}
              className="inline-flex h-[52px] cursor-pointer items-center gap-2 rounded-full bg-hero-fg px-7 text-[16px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px desk:h-10 desk:rounded-[8px] desk:px-5 desk:text-[13.5px]"
            >
              <Plus width={19} height={19} strokeWidth={2} aria-hidden="true" />
              {has ? U.addMore : U.pick}
            </button>
            <span className="text-[14px] text-hero-fg-2 max-sm:hidden desk:text-[12.5px]">
              {U.dropOr} {U.dropTitle.toLowerCase()}
            </span>
          </div>
          <p className="mt-4 text-[13px] text-hero-fg-2 desk:text-[12px]">{f(U.dropSub, { n: MAX_FILES })}</p>
        </div>

        <div className={cn("relative mx-auto w-full max-lg:hidden", has ? "max-w-[230px] desk:max-w-[160px]" : "max-w-[400px] desk:max-w-[250px]")}>
          <span aria-hidden="true" className="absolute inset-x-[6%] bottom-0 top-[16%] -z-10 rounded-t-full bg-[var(--hero-halo)]" />
          <Ill name="cta" w={918} h={754} eager className={cn("w-full transition-transform duration-300", dragging ? "-translate-y-2" : "hero-float")} />
        </div>
      </section>

      {/* ── 2 · Cek & atur: tracklist + pengaturan bersama ─────────────────────────────── */}
      <section aria-labelledby={`${uid}-h2`} className="rise flex flex-col">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex items-start gap-4">
            <StepMark n={2} done={allDone} />
            <div>
              <h2 id={`${uid}-h2`} className="font-display text-[clamp(26px,2.6vw,34px)] font-medium leading-tight tracking-[-0.035em] desk:text-[20px]">
                {U.step2}
              </h2>
              <p className="mt-1 text-[15px] text-fg-2 desk:text-[13px]">
                {has ? (
                  <>
                    {U.listSub} <span className="font-medium text-fg">{f(U.summary, { done: doneCount, total: up.items.length })}</span>
                  </>
                ) : (
                  U.whyNoFiles
                )}
              </p>
            </div>
          </div>
          {has && (
            <div className="flex flex-wrap items-center gap-1">
              {doneCount > 0 && (
                <Button size="sm" variant="subtle" onClick={() => up.clear(true)}>
                  {U.clearDone}
                </Button>
              )}
              <Button size="sm" variant="subtle" disabled={up.busy} onClick={() => up.clear(false)}>
                {U.clearAll}
              </Button>
            </div>
          )}
        </div>

        {/* Tracklist */}
        {has && (
          <CardBox as="div" className="mt-6 overflow-hidden desk:mt-4">
            <ul>
              {up.items.map((it, i) => (
                <FileRow
                  key={it.key}
                  index={i + 1}
                  item={it}
                  playing={playing === it.key}
                  canUpload={ready}
                  onPlay={() => togglePlay(it.key, it.url)}
                  onRename={(name) => up.rename(it.key, name)}
                  onUpload={() => void up.uploadSingle(it.key, settings)}
                  onRemove={() => remove(it.key)}
                />
              ))}
            </ul>
          </CardBox>
        )}

        {/* Pengaturan bersama — berlaku untuk semua file */}
        <div className="mt-8 flex flex-col border-t-[1.5px] border-fg desk:mt-5">
          {!hasKey && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 py-5 desk:py-3.5">
              <p className="flex items-start gap-2 text-[15px] font-medium text-fg desk:text-[13px]">
                <WarningTriangle width={18} height={18} className="mt-0.5 shrink-0 text-warn" aria-hidden="true" /> {u.needKey}
              </p>
              <Link href="/settings" className={buttonClass("outline", "sm")}>
                {t.converter.panel.setupKey} <ArrowUpRight aria-hidden="true" />
              </Link>
            </div>
          )}
          <Row label={U.target}>
            <AccountPicker align="left" className="w-fit" />
          </Row>
          <Row label={u.permission} hint={settings.permission === "place" ? u.permPlaceHint : settings.permission === "public" ? u.permPublicHint : undefined}>
            <Segmented
              label={u.permission}
              value={settings.permission}
              className="max-w-[420px]"
              options={[
                { value: "none", label: u.permNone },
                { value: "place", label: u.permPlace },
                { value: "public", label: u.permPublic },
              ]}
              onChange={(permission) => set({ permission })}
            />
          </Row>
          {settings.permission === "place" && (
            <Row label={u.placeId} htmlFor={`${uid}-place`}>
              <Input
                id={`${uid}-place`}
                inputMode="numeric"
                className="max-w-[320px] font-mono"
                aria-invalid={!placeOk || undefined}
                value={settings.placeId}
                onChange={(e) => set({ placeId: e.target.value.replace(/\D/g, "") })}
              />
            </Row>
          )}
          {/* Pemilik & deskripsi jarang diubah → dilipat; terbuka sendiri bila ID pemilik belum valid */}
          <details className="group border-b border-line/70" open={!creatorOk || undefined}>
            <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 [&::-webkit-details-marker]:hidden desk:min-h-11">
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-fg desk:text-[13px]">{U.advanced}</span>
                <span className="block truncate text-[13px] text-fg-3 desk:text-[12px]">
                  {settings.creatorType === "user" ? u.user : u.group} · <span className="font-mono">{settings.creatorId || "—"}</span>
                </span>
              </span>
              <span className="grid size-10 shrink-0 place-items-center rounded-full border-[1.5px] border-fg transition-transform duration-200 group-open:rotate-180 desk:size-8">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </span>
            </summary>
            <div className="flex flex-col gap-4 pb-6 desk:pb-4">
              <div className="grid gap-3 sm:grid-cols-[170px_minmax(0,1fr)]">
                <Segmented
                  label={u.creator}
                  value={settings.creatorType}
                  options={[
                    { value: "user", label: u.user },
                    { value: "group", label: u.group },
                  ]}
                  onChange={(creatorType) => set({ creatorType })}
                />
                <Input
                  aria-label={f(u.creatorId, { type: settings.creatorType === "user" ? u.user : u.group })}
                  placeholder={f(u.creatorId, { type: settings.creatorType === "user" ? u.user : u.group })}
                  inputMode="numeric"
                  className="font-mono"
                  aria-invalid={!creatorOk || undefined}
                  value={settings.creatorId}
                  onChange={(e) => set({ creatorId: e.target.value.replace(/\D/g, "") })}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor={`${uid}-desc`} className="text-[13px] font-semibold text-fg-2 desk:text-[12px]">
                  {u.description}
                </label>
                <Textarea id={`${uid}-desc`} rows={2} maxLength={1000} value={settings.description} onChange={(e) => set({ description: e.target.value })} />
              </div>
            </div>
          </details>
          <p className="pt-5 text-[13px] leading-relaxed text-fg-3 desk:text-[12px]">
            {u.rights} {u.reviewNote}
          </p>
        </div>
      </section>

      {/* ── 3 · Upload: bar aksi menempel di bawah (di atas tab bar HP) ─────────────────── */}
      {has && (
        <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] z-30 tabless:bottom-6 desk:bottom-[calc(var(--dock-h)+12px)]">
          <div className="flex items-center gap-3 rounded-[16px] bg-ink px-4 py-3 text-ink-fg shadow-[var(--elev-3)] sm:gap-4 sm:px-5 desk:rounded-[12px] desk:py-2.5">
            <StepMark n={3} done={allDone} className="max-sm:hidden ring-ink-fg" />
            <div className="min-w-0 flex-1" aria-live="polite">
              <p className="truncate text-[15px] font-semibold desk:text-[13px]">{allDone ? U.allDone : U.step3}</p>
              <p className={cn("text-[13px] leading-snug desk:text-[12px]", why && !allDone ? "text-brand" : "text-ink-fg-2")}>{barText}</p>
            </div>
            {allDone ? (
              <Link href="/history" className={buttonClass("brand", "md", "shrink-0")}>
                {U.openHistory} <ArrowUpRight aria-hidden="true" />
              </Link>
            ) : (
              <Button variant="brand" size="lg" className="shrink-0 max-sm:h-12 max-sm:px-5 max-sm:text-[15px]" disabled={!ready || !pending} loading={up.busy} icon={<Upload aria-hidden="true" />} onClick={submit}>
                {pending > 0 ? f(U.uploadN, { n: pending }) : U.uploadAll}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
