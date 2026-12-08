"use client";

import { forwardRef, useMemo, useState } from "react";
import {
  HelpCircle,
  Link as LinkIcon,
  Lock,
  PasteClipboard,
  Plus,
  Table2Columns,
  Xmark,
} from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setAutoConvert } from "@/store/slices/converterSlice";
import { useHydrated } from "@/hooks/useHydrated";
import Spinner from "@/components/ui/Spinner";
import { Curl, Petal } from "@/components/shared/Doodles";
import IconButton from "@/components/ui/IconButton";
import { SwitchTrack } from "@/components/ui/Switch";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import type { useAddSource } from "../_hooks/useAddSource";
import { parseLinks, type ParsedLink } from "../_utils/helpers";
import Kbd from "./Kbd";

const MAX_CHIPS = 6;

/** Chip satu link hasil deteksi: jenis · id; duplikat & bukan-YouTube diberi tanda */
function LinkChip({ link }: { link: ParsedLink }) {
  const { t } = useT();
  const c = t.converter;
  const bad = link.kind === "invalid";
  return (
    <li
      title={link.dup ? `${link.raw} — ${c.inQueue}` : link.raw}
      className={cn(
        "rise inline-flex h-7 max-w-full items-center gap-1.5 rounded-full border-[1.5px] px-2.5 text-[12px] [animation-duration:.25s]",
        bad
          ? "border-err/60 text-err"
          : link.dup
            ? "border-hero-fg/30 text-hero-fg-2"
            : "border-hero-fg/60 text-hero-fg",
      )}
    >
      <span className="font-semibold">{c.linkKinds[link.kind]}</span>
      {!bad && (
        <span className="truncate font-mono text-[11px] opacity-75">
          {link.id}
        </span>
      )}
      {link.dup && <span className="text-[11px]">· {c.inQueue}</span>}
    </li>
  );
}

/** "{Kata}" di dalam string → pill aksen serif miring (satu per judul) */
export function Accent({
  text,
  tone,
}: {
  text: string;
  tone?: "ink" | "line" | "onbrand";
}) {
  return (
    <>
      {text.split(/(\{[^}]+\})/).map((p, i) =>
        p.startsWith("{") ? (
          <span key={i} className="accent-word" data-tone={tone}>
            {p.slice(1, -1)}
          </span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

/** Panel input ala hero landing: judul · kolom link pill lebar + tombol tinta · aksi kecil di bawah; menerima drag & drop */
interface Props {
  src: ReturnType<typeof useAddSource>;
  /** Buka impor file (CSV / Excel); file = hasil drag & drop */
  onImport: (file?: File | null) => void;
  /** plan belum termasuk impor file → ikon gembok */
  importLocked: boolean;
  onTour: () => void;
}

/** File tabel yang di-drop ke kolom link → dialog impor (bukan ditempel sebagai teks) */
const isSheet = (f: File) => /\.(csv|tsv|txt|xlsx|xls|json)$/i.test(f.name);

const SourceCard = forwardRef<HTMLTextAreaElement, Props>(function SourceCard(
  { src, onImport, importLocked, onTour },
  ref,
) {
  const { t, f } = useT();
  const c = t.converter;
  const dispatch = useAppDispatch();
  const hydrated = useHydrated();
  const storedAuto = useAppSelector((s) => s.converter.autoConvert);
  const autoConvert = hydrated && storedAuto;
  const items = useAppSelector((s) => s.converter.items);
  const [drag, setDrag] = useState(false);

  const queued = useMemo(
    () =>
      new Set(
        items
          .filter((i) => i.status !== "done" && i.status !== "error")
          .map((i) => i.videoId),
      ),
    [items],
  );
  const links = useMemo(
    () => parseLinks(src.value, queued),
    [src.value, queued],
  );
  const addable = links.filter((l) => l.kind !== "invalid" && !l.dup).length;

  const append = (text: string) =>
    src.setValue((v) => (v.trim() ? `${v.trimEnd()}\n${text}` : text));
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) append(text);
    } catch {
      /* izin clipboard ditolak — user bisa tempel manual */
    }
  };
  const small =
    "state-layer inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-[13.5px] font-semibold text-hero-fg-2 transition-colors hover:text-hero-fg desk:h-8 desk:px-2 desk:text-[12.5px]";

  return (
    <section className="rise relative z-10 isolate rounded-[18px] bg-hero px-5 pb-6 pt-8 text-hero-fg sm:px-10 sm:pb-8 sm:pt-11 desk:rounded-[14px] desk:px-6 desk:pb-4 desk:pt-5">
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]">
        <Petal className="pointer-events-none absolute -right-12 -top-14 w-[170px] rotate-12 text-[color-mix(in_oklab,var(--brand)_55%,#fff)] opacity-[0.08] light:opacity-100 desk:w-[110px]" />
      </span>
      <Curl className="pointer-events-none absolute bottom-5 right-[6%] w-10 text-hero-fg/50 max-lg:hidden desk:hidden" />

      <div className="mx-auto max-w-[760px] text-center desk:max-w-none desk:text-left">
        <div className="desk:hidden">
          <p className="eyebrow justify-center !text-hero-fg-2">{c.eyebrow}</p>
        </div>
        <h1 className="mt-4 font-display text-[clamp(30px,4.2vw,52px)] font-medium leading-[1.14] tracking-[-0.04em] [text-wrap:balance] desk:mt-0 desk:text-[24px] desk:tracking-[-0.025em]">
          <Accent text={c.flow.heroTitle} tone="ink" />
        </h1>
        <p className="mx-auto mt-3 max-w-[52ch] text-[15px] leading-relaxed text-hero-fg-2 desk:mx-0 desk:mt-1 desk:text-[13px]">
          {c.sub}
        </p>

        <form
          className="mt-7 text-left desk:mt-4"
          onSubmit={(e) => {
            e.preventDefault();
            void src.submit();
          }}
        >
          {/* Kolom link: pill bergaris tinta yang tumbuh saat banyak baris; tombol tinta "Tambah" di dalamnya */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const file = e.dataTransfer.files[0];
              if (file && isSheet(file)) {
                onImport(file);
                return;
              }
              const text =
                e.dataTransfer.getData("text/uri-list") ||
                e.dataTransfer.getData("text/plain");
              if (text) append(text);
            }}
            className={cn(
              "flex items-end gap-2 rounded-[28px] border-[1.5px] p-1.5 pl-5 transition-[box-shadow,background-color,border-color] duration-200 desk:rounded-[10px] desk:pl-3",
              "bg-[color-mix(in_oklab,var(--hero-bg)_55%,#000)] focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--hero-fg)_18%,transparent)] light:bg-[color-mix(in_oklab,var(--hero-bg)_70%,#fff)]",
              src.error
                ? "border-err"
                : drag
                  ? "border-hero-fg border-dashed"
                  : "border-hero-fg",
            )}
          >
            <LinkIcon
              width={18}
              height={18}
              aria-hidden="true"
              className="mb-[15px] shrink-0 text-hero-fg-2 max-sm:hidden desk:mb-[9px]"
            />
            <textarea
              ref={ref}
              id="source-input"
              aria-label={c.composerTitle}
              aria-describedby="source-status"
              aria-invalid={Boolean(src.error)}
              rows={1}
              value={src.value}
              onChange={(e) => {
                src.setValue(e.target.value);
                if (src.error) src.setError(null);
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.ctrlKey &&
                  !e.metaKey
                ) {
                  e.preventDefault();
                  void src.submit();
                }
              }}
              placeholder={drag ? c.dropHere : c.sourcePlaceholder}
              spellCheck={false}
              autoComplete="off"
              className="thin-scroll max-h-40 min-h-11 w-full flex-1 resize-none self-center bg-transparent py-2.5 text-[16px] leading-6 text-hero-fg [field-sizing:content] placeholder:text-hero-fg-2/80 desk:min-h-8 desk:py-1 desk:text-[14px]"
              // Cincin fokus ada di wadah (focus-within) — outline global ditimpa agar tidak dobel
              style={{ outline: "none" }}
            />
            {src.value && (
              <IconButton
                label={c.clearInput}
                size="sm"
                icon={<Xmark width={16} height={16} />}
                onClick={() => src.setValue("")}
                className="mb-1 text-hero-fg-2 hover:text-hero-fg"
              />
            )}
            <button
              type="submit"
              disabled={!addable || src.busy}
              aria-busy={src.busy}
              className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-hero-fg px-5 text-[14.5px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 desk:h-8 desk:rounded-[7px] desk:px-3.5 desk:text-[13px]"
            >
              {src.busy ? (
                <Spinner className="size-4" />
              ) : (
                <Plus
                  width={16}
                  height={16}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              )}
              {src.busy
                ? c.adding
                : addable > 1
                  ? `${c.add} ${addable}`
                  : c.add}
            </button>
          </div>

          {/* Deteksi langsung: tiap link jadi chip; kosong = sumber yang didukung (satu baris) */}
          <div
            id="source-status"
            aria-live="polite"
            className="mt-3 min-h-6 px-2 desk:mt-2 desk:px-0"
          >
            {src.error ? (
              <p className="text-[13.5px] font-medium text-err" role="alert">
                {src.error}
              </p>
            ) : links.length > 0 ? (
              <ul className="flex flex-wrap justify-center gap-1.5 desk:justify-start">
                {links.slice(0, MAX_CHIPS).map((l) => (
                  <LinkChip key={l.raw} link={l} />
                ))}
                {links.length > MAX_CHIPS && (
                  <li className="inline-flex h-7 items-center px-1 text-[12px] text-hero-fg-2">
                    {f(c.moreLinks, { n: links.length - MAX_CHIPS })}
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-center text-[13px] leading-relaxed text-hero-fg-2 desk:text-left desk:text-[12px]">
                {c.sourceHelp}
              </p>
            )}
          </div>

          {src.suggestion && (
            <div className="rise mx-auto mt-3 flex max-w-[560px] items-center gap-3 rounded-full border-[1.5px] border-hero-fg py-1 pl-5 pr-1">
              <p className="flex-1 text-[13.5px] text-hero-fg">
                {c.playlistFound}
              </p>
              <button
                type="button"
                onClick={src.addPlaylist}
                disabled={src.loadingPlaylist}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-hero-fg px-4 text-[13px] font-semibold text-hero disabled:opacity-50"
              >
                {src.loadingPlaylist && <Spinner className="size-3.5" />}
                {c.addPlaylist}
              </button>
              <IconButton
                label={t.common.close}
                size="sm"
                icon={<Xmark width={16} height={16} />}
                onClick={src.dismissSuggestion}
                className="text-hero-fg-2"
              />
            </div>
          )}

          {/* Aksi kecil: teks + ikon, bukan tombol-tombol kotak */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1 gap-y-0 desk:mt-1 desk:justify-start">
            <button type="button" onClick={paste} className={small}>
              <PasteClipboard width={16} height={16} aria-hidden="true" />{" "}
              {c.paste}
            </button>
            <button
              type="button"
              onClick={() => onImport(null)}
              title={c.importer.openHint}
              className={small}
            >
              {importLocked ? (
                <Lock width={15} height={15} aria-hidden="true" />
              ) : (
                <Table2Columns width={16} height={16} aria-hidden="true" />
              )}
              {c.importer.open}
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={autoConvert}
              title={c.autoConvertHint}
              onClick={() => dispatch(setAutoConvert(!autoConvert))}
              className={cn(small, "group", autoConvert && "text-hero-fg")}
            >
              <SwitchTrack on={autoConvert} size="sm" />
              {c.autoConvert}
            </button>
            <button
              type="button"
              onClick={onTour}
              className={cn(small, "desk:hidden")}
            >
              <HelpCircle width={16} height={16} aria-hidden="true" />{" "}
              {c.tour.open}
            </button>
          </div>
          <p className="mt-1 hidden items-center justify-center gap-1.5 text-[12px] text-hero-fg-2 lg:flex desk:!hidden">
            <Kbd>Enter</Kbd> {c.add.toLowerCase()}{" "}
            <span className="mx-1 opacity-50">·</span>
            <Kbd>Ctrl</Kbd>
            <Kbd>V</Kbd> {c.pasteAnywhere.replace(/^Ctrl\+V\s*/, "")}
          </p>
        </form>
      </div>
    </section>
  );
});

export default SourceCard;
