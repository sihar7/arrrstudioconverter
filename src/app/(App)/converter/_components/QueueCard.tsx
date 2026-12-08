"use client";

import { useState } from "react";
import {
  Archive,
  Bell,
  BellNotification,
  Check,
  CloudUpload,
  KeyCommand,
  Refresh,
  Search,
  Trash,
  Xmark,
} from "iconoir-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  clearFinished,
  enqueue,
  isRunning,
  itemFailed,
  moveItem,
  removeItem,
  removeMany,
  type QueueItem,
} from "@/store/slices/converterSlice";
import { useToast } from "@/hooks/useToast";
import { cn, formatBytes, formatDuration } from "@/lib/utils";
import { withBase } from "@/Url/Url";
import { useT } from "@/hooks/useT";
import { useConfirm } from "@/hooks/useConfirm";
import CardBox from "@/components/shared/CardBox";
import { Accent } from "./SourceCard";
import EmptyState from "@/components/shared/EmptyState";
import Button, { buttonClass } from "@/components/ui/Button";
import IconButton from "@/components/ui/IconButton";
import Progress from "@/components/ui/Progress";
import QueueItemRow from "./QueueItemRow";
import { cancelJob, zipUrl } from "../_service/converter.service";
import { useCancel } from "../_hooks/useCancel";
import { useQueueTotals } from "./StatsBar";
import type { UploadBlock } from "@/type/roblox";

const PAGE = 60;

type Filter = "all" | "ready" | "running" | "done" | "error";
const FILTERS: Filter[] = ["all", "ready", "running", "done", "error"];

const matches = (i: QueueItem, f: Filter) =>
  f === "all" ||
  (f === "ready"
    ? i.status === "idle"
    : f === "running"
      ? isRunning(i.status)
      : i.status === f);

interface Props {
  playing: string | null;
  onTogglePlay: (item: QueueItem) => void;
  onUpload: (item: QueueItem) => void;
  onTrim: (item: QueueItem) => void;
  blockReason: (item: QueueItem) => UploadBlock;
  /** Item siap upload massal (urut antrean) */
  uploadableKeys: string[];
  /** Item yang bisa dipilih (hapus / upload) — semua yang tidak sedang berjalan */
  selectableKeys: string[];
  /** Pilihan, urut sesuai saat dipilih */
  selection: string[];
  /** Bagian pilihan yang bisa diupload ke Roblox */
  uploadSelection: string[];
  onToggleSelect: (key: string) => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  /** Buka dialog upload massal: pilihan kalau ada, kalau tidak semua yang siap */
  onUploadMany: () => void;
  onShowShortcuts: () => void;
  notify: { on: boolean; supported: boolean; toggle: () => void };
}

export default function QueueCard({
  playing,
  onTogglePlay,
  onUpload,
  onTrim,
  blockReason,
  uploadableKeys,
  selectableKeys,
  selection,
  uploadSelection,
  onToggleSelect,
  onSelectAll,
  onClearSelection,
  onUploadMany,
  onShowShortcuts,
  notify,
}: Props) {
  const items = useAppSelector((s) => s.converter.items);
  const dispatch = useAppDispatch();
  const { t, f } = useT();
  const toast = useToast();
  /** Batalkan: item kembali "Siap" seketika (runner menghentikan polling), server menghentikan job di latar */
  const cancel = (item: QueueItem) => {
    if (item.jobId) void cancelJob(item.jobId).catch(() => {});
    dispatch(itemFailed({ key: item.key, error: "", reset: true }));
    toast(f(t.converter.canceled, { title: item.title }), "info");
  };
  const [confirm, confirmDialog] = useConfirm();
  const c = t.converter;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  // Impor file bisa ratusan lagu → render bertahap supaya halaman tetap ringan (DOM tidak membengkak)
  const [limit, setLimit] = useState(PAGE);

  const counts = Object.fromEntries(
    FILTERS.map((k) => [k, items.filter((i) => matches(i, k)).length]),
  ) as Record<Filter, number>;
  // Filter yang kosongnya karena item habis → kembali ke "Semua" otomatis
  const active = counts[filter] ? filter : "all";
  const q = query.trim().toLowerCase();
  const shown = items.filter(
    (i) =>
      matches(i, active) &&
      (!q ||
        i.title.toLowerCase().includes(q) ||
        i.author.toLowerCase().includes(q)),
  );

  const ready = items.filter(
    (i) => i.status === "idle" || i.status === "error",
  ).length;
  const totals = useQueueTotals();
  // Filter status baru berguna bila antrean berisi lebih dari satu jenis status
  const showFilters =
    FILTERS.filter((k) => k !== "all" && counts[k] > 0).length >= 2;
  const failedKeys = items
    .filter((i) => i.status === "error")
    .map((i) => i.key);
  const doneIds = items
    .filter((i) => i.status === "done" && i.result)
    .map((i) => i.result!.fileId);
  const finished = items.some(
    (i) => i.status === "done" || i.status === "error",
  );

  // Ringkasan batch: item yang sudah dikirim (bukan idle)
  const started = items.filter((i) => i.status !== "idle");
  const running = started.filter((i) => isRunning(i.status)).length;
  const cancelMany = useCancel();
  const cancelAll = async () => {
    if (!(await confirm(f(c.cancelAllConfirm, { n: running })))) return;
    toast(f(c.canceledMany, { n: cancelMany() }), "info");
  };
  const doneCount = started.filter((i) => i.status === "done").length;
  const cta: "empty" | "convert" | "running" | "upload" | "done" = !items.length
    ? "empty"
    : ready > 0
      ? "convert"
      : running > 0
        ? "running"
        : uploadableKeys.length > 0 && selection.length === 0
          ? "upload"
          : "done";
  const batchPct = started.length
    ? started.reduce(
        (sum, i) =>
          sum +
          (i.status === "done" || i.status === "error"
            ? 100
            : isRunning(i.status)
              ? i.progress
              : 0),
        0,
      ) / started.length
    : 0;

  const selIndex = new Map(selection.map((k, i) => [k, i + 1]));
  const selectable = new Set(selectableKeys);
  // Hapus semua: item yang sedang berjalan tetap dibiarkan (removeMany melewatinya)
  const removable = items.filter((i) => !isRunning(i.status)).map((i) => i.key);
  const removeAll = async () => {
    if (await confirm(f(c.removeAllConfirm, { n: removable.length }))) {
      dispatch(removeMany(removable));
      onClearSelection();
    }
  };
  const selectedFileIds = items
    .filter((i) => selIndex.has(i.key) && i.result)
    .map((i) => i.result!.fileId);
  const order = new Map(items.map((i, n) => [i.key, n]));

  return (
    <section
      aria-labelledby="queue-title"
      className="rise [animation-delay:120ms]"
    >
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2
            id="queue-title"
            className="font-display text-[clamp(26px,3vw,36px)] font-medium leading-[1.15] tracking-[-0.035em] desk:text-[20px]"
          >
            <Accent text={c.flow.queueTitle} tone="ink" />
          </h2>
        </div>
        <div className="flex items-center gap-1">
          <IconButton
            label={c.shortcuts}
            size="sm"
            icon={<KeyCommand width={18} height={18} />}
            onClick={onShowShortcuts}
            className="hidden md:inline-flex desk:hidden"
          />
          {notify.supported && (
            <IconButton
              label={notify.on ? c.notifyOn : c.notifyOff}
              size="sm"
              active={notify.on}
              aria-pressed={notify.on}
              icon={
                notify.on ? (
                  <BellNotification width={18} height={18} />
                ) : (
                  <Bell width={18} height={18} />
                )
              }
              onClick={notify.toggle}
            />
          )}
        </div>
      </div>

      {/* Pembungkus kartu + bar aksi: batas atas bar menempel = atas daftar (tidak menutupi judul) */}
      <div className="mt-5 desk:mt-3">
        <CardBox as="div" className="overflow-clip">
          {items.length > 0 && (
            <>
              {/* Toolbar: filter status (garis bawah) + cari */}
              {(showFilters || items.length > 4) && (
                <div className="flex flex-col gap-3 border-b border-line/70 px-5 pt-1 md:flex-row md:items-center md:justify-between desk:px-4">
                  <div
                    role="tablist"
                    aria-label={c.queue}
                    className="thin-scroll -mx-2 flex overflow-x-auto"
                  >
                    {FILTERS.filter(
                      (k) => showFilters && (k === "all" || counts[k] > 0),
                    ).map((k) => (
                      <button
                        key={k}
                        type="button"
                        role="tab"
                        aria-selected={active === k}
                        onClick={() => setFilter(k)}
                        className={cn(
                          "state-layer relative flex h-11 shrink-0 cursor-pointer items-center gap-1.5 px-2.5 text-[13px] font-semibold transition-colors disabled:cursor-default disabled:opacity-35",
                          active === k
                            ? "text-fg"
                            : "text-fg-3 hover:text-fg-2",
                        )}
                      >
                        {c.filters[k]}
                        <span
                          className={cn(
                            "font-mono text-[11px] tabular-nums",
                            k === "error" && counts.error
                              ? "text-err"
                              : "text-fg-3",
                          )}
                        >
                          {counts[k]}
                        </span>
                        <span
                          aria-hidden="true"
                          className={cn(
                            "absolute inset-x-2 bottom-0 h-0.5 bg-accent transition-transform duration-300 ease-[var(--ease)]",
                            active === k ? "scale-x-100" : "scale-x-0",
                          )}
                        />
                      </button>
                    ))}
                  </div>
                  {items.length > 4 && (
                    <label className="relative mb-3 flex items-center md:mb-0 md:w-60">
                      <Search
                        width={16}
                        height={16}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3 text-fg-3"
                      />
                      <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={c.search}
                        aria-label={c.search}
                        className="h-10 w-full rounded-s border border-line bg-bg/40 pl-9 pr-3 text-[14px] text-fg placeholder:text-fg-3 transition-colors hover:border-line-2 focus:border-fg-3 focus:outline-none"
                      />
                    </label>
                  )}
                </div>
              )}

              {/* Progres batch + aksi massal sekunder (aksi utama ada di atas) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line/70 px-5 py-2.5 desk:px-4">
                {started.length > 0 ? (
                  <div className="flex min-w-[200px] flex-1 items-center gap-3 text-[12.5px]">
                    {/* 1 lagu → gelombang di barisnya sudah jadi progres, bar batch tidak perlu (tidak dobel) */}
                    {started.length > 1 && (
                      <Progress
                        value={batchPct}
                        tone={
                          running === 0 && !failedKeys.length ? "ok" : "accent"
                        }
                        label={f(c.batchDone, {
                          done: doneCount,
                          total: started.length,
                        })}
                      />
                    )}
                    {running > 0 && (
                      <span className="hidden shrink-0 items-center gap-1.5 text-fg-2 sm:flex">
                        <span
                          aria-hidden="true"
                          className="size-1.5 animate-pulse rounded-full bg-accent"
                        />
                        {f(c.batchRunning, { n: running })}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="flex-1 text-[12.5px] text-fg-3">
                    {selectableKeys.length > 1 ? c.pickHint : null}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-1">
                  {failedKeys.length > 0 && (
                    <Button
                      size="sm"
                      variant="subtle"
                      className="h-9 px-3 text-err"
                      icon={<Refresh width={14} height={14} />}
                      onClick={() => dispatch(enqueue(failedKeys))}
                    >
                      {f(c.retryFailed, { n: failedKeys.length })}
                    </Button>
                  )}
                  {doneIds.length >= 2 && (
                    <a
                      href={zipUrl(doneIds)}
                      className={buttonClass("subtle", "sm", "h-9 px-3")}
                    >
                      <Archive width={14} height={14} /> {c.zip}
                    </a>
                  )}
                  {/* Upload massal jadi aksi utama saat tidak ada yang perlu di-convert; di sini hanya selama convert masih tersisa */}
                  {uploadableKeys.length > 0 &&
                    selection.length === 0 &&
                    cta !== "upload" && (
                      <Button
                        size="sm"
                        variant="subtle"
                        className="h-9 px-3"
                        icon={<CloudUpload width={14} height={14} />}
                        onClick={onUploadMany}
                      >
                        {f(c.uploadAll, { n: uploadableKeys.length })}
                      </Button>
                    )}
                  {finished && (
                    <Button
                      size="sm"
                      variant="subtle"
                      className="h-9 px-3"
                      icon={<Trash width={14} height={14} />}
                      onClick={() => dispatch(clearFinished())}
                    >
                      {c.clearDone}
                    </Button>
                  )}
                  {removable.length > 1 && selection.length === 0 && (
                    <Button
                      size="sm"
                      variant="subtle"
                      className="h-9 px-3 text-err"
                      icon={<Trash width={14} height={14} />}
                      onClick={() => void removeAll()}
                    >
                      {c.removeAll}
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}

          {items.length === 0 ? (
            // Kosong: ilustrasi + satu kalimat + satu tombol ke kolom link
            <div className="flex flex-col items-center px-5 pb-10 pt-8 text-center desk:pb-6 desk:pt-5">
              <div className="ill-plate w-[220px] desk:w-[140px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={withBase("/landing/ill/start.webp")}
                  alt=""
                  width={440}
                  height={330}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="h-auto w-full select-none"
                />
              </div>
              <p className="mt-4 font-display text-[18px] font-semibold tracking-[-0.015em] text-fg desk:text-[15px]">
                {c.emptyTitle}
              </p>
              <p className="mt-1.5 max-w-sm text-[14px] leading-relaxed text-fg-2 desk:text-[12.5px]">
                {c.emptySub}
              </p>
              <Button
                size="sm"
                variant="outline"
                className="mt-5 h-11 sm:h-9 desk:h-8"
                onClick={() => {
                  const el = document.getElementById("source-input");
                  el?.scrollIntoView({ behavior: "smooth", block: "center" });
                  el?.focus({ preventScroll: true });
                }}
              >
                {c.emptyCta}
              </Button>
            </div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={<Search width={22} height={22} />}
              title={c.noMatch}
              sub={c.noMatchSub}
              action={
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Xmark width={14} height={14} />}
                  onClick={() => {
                    setQuery("");
                    setFilter("all");
                  }}
                >
                  {c.filters.all}
                </Button>
              }
            />
          ) : (
            <>
              {/* Daftar rata (pemisah tipis), bukan kartu di dalam kartu */}
              <ul className="flex flex-col divide-y divide-line/60">
                {shown.slice(0, limit).map((item) => {
                  const n = order.get(item.key)!;
                  return (
                    <QueueItemRow
                      key={item.key}
                      item={item}
                      playing={Boolean(
                        item.result && playing === item.result.fileId,
                      )}
                      uploadBlock={blockReason(item)}
                      selectable={selectable.has(item.key)}
                      selectIndex={selIndex.get(item.key) ?? null}
                      canMoveUp={n > 0}
                      canMoveDown={n < items.length - 1}
                      onSelect={() => onToggleSelect(item.key)}
                      onConvert={() => dispatch(enqueue([item.key]))}
                      onRemove={() => dispatch(removeItem(item.key))}
                      onCancel={() => cancel(item)}
                      onMove={(dir) =>
                        dispatch(moveItem({ key: item.key, dir }))
                      }
                      onTogglePlay={() => onTogglePlay(item)}
                      onUpload={() => onUpload(item)}
                      onTrim={() => onTrim(item)}
                    />
                  );
                })}
              </ul>
              {shown.length > limit && (
                <div className="flex justify-center px-5 pb-3">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setLimit((n) => n + PAGE)}
                  >
                    {`${c.showMore} (${shown.length - limit})`}
                  </Button>
                </div>
              )}
              {(q || active !== "all") && shown.length > 1 && (
                <div className="flex justify-end border-t border-line/70 px-5 py-2">
                  <Button
                    size="sm"
                    variant="subtle"
                    className="h-9 px-3"
                    icon={<Trash width={14} height={14} />}
                    onClick={() =>
                      dispatch(removeMany(shown.map((i) => i.key)))
                    }
                  >
                    {c.removeFiltered}
                  </Button>
                </div>
              )}
            </>
          )}
        </CardBox>

        {/* Bar aksi utama — menempel di bawah layar selama antrean terlihat; satu tombol dengan state jelas:
          kosong (nonaktif + alasan) → Convert n → sedang berjalan → Upload n ke Roblox → selesai.
          Saat ada pilihan, dock pilihan menggantikannya. */}
        {selection.length === 0 && (
          <div className="sticky bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 mt-3 tabless:bottom-6 desk:bottom-[calc(var(--dock-h)+12px)]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-ink p-2 pl-5 text-ink-fg shadow-[var(--elev-3)] desk:rounded-[10px] desk:pl-4">
              <p
                className="min-w-0 flex-1 py-1 text-[13.5px] leading-snug text-ink-fg-2 desk:text-[12.5px]"
                aria-live="polite"
              >
                {cta === "empty"
                  ? c.flow.emptyReason
                  : started.length > 0
                    ? `${f(c.batchDone, { done: doneCount, total: started.length })} · ${f(c.flow.totals, { n: totals.count, duration: formatDuration(totals.seconds), size: formatBytes(totals.bytes) })}`
                    : f(c.flow.totals, {
                        n: totals.count,
                        duration: formatDuration(totals.seconds),
                        size: formatBytes(totals.bytes),
                      })}
              </p>
              <div className="flex w-full items-center gap-2 sm:w-auto">
                {running > 1 && (
                  <Button
                    size="sm"
                    variant="subtle"
                    icon={<Xmark width={14} height={14} />}
                    onClick={() => void cancelAll()}
                    className="h-11 text-ink-fg-2 hover:text-ink-fg sm:h-9 desk:h-8"
                  >
                    {f(c.cancelAll, { n: running })}
                  </Button>
                )}
                {cta === "empty" || cta === "convert" ? (
                  // App desktop: Convert ada di transport bar bawah → tidak diulang di sini
                  <Button
                    size="md"
                    variant="brand"
                    disabled={cta === "empty"}
                    onClick={() => dispatch(enqueue())}
                    className="h-11 flex-1 sm:flex-none sm:min-w-40 desk:hidden"
                  >
                    {cta === "empty"
                      ? c.convert
                      : f(c.convertAll, { n: ready })}
                  </Button>
                ) : cta === "running" ? (
                  <Button
                    size="md"
                    variant="brand"
                    loading
                    disabled
                    className="h-11 flex-1 sm:flex-none sm:min-w-40 desk:h-9"
                  >
                    {c.flow.running}
                  </Button>
                ) : cta === "upload" ? (
                  <Button
                    size="md"
                    variant="brand"
                    icon={<CloudUpload width={18} height={18} />}
                    onClick={onUploadMany}
                    className="h-11 flex-1 sm:flex-none desk:h-9"
                  >
                    {f(c.uploadAll, { n: uploadableKeys.length })}
                  </Button>
                ) : (
                  <span className="inline-flex h-11 items-center gap-2 text-[14px] font-semibold text-ink-fg desk:h-9 desk:text-[13px]">
                    <Check
                      width={18}
                      height={18}
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />{" "}
                    {c.flow.allDone}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Dock aksi pilihan — menempel di bawah layar selama antrean terlihat (di atas tab bar HP) */}
        {selection.length > 0 && (
          <div className="sticky bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 px-3 pb-3 tabless:bottom-6 desk:bottom-[calc(var(--dock-h)+16px)]">
            <div
              role="region"
              aria-label={c.pickBar}
              className="dock-in flex items-center gap-1.5 rounded-full border border-line bg-[var(--glass)] p-1.5 pl-4 shadow-[var(--shadow)] backdrop-blur-xl backdrop-saturate-150"
            >
              <span
                aria-live="polite"
                className="shrink-0 font-mono text-[13px] font-semibold tabular-nums text-fg"
              >
                {f(c.picked, { n: selection.length })}
              </span>
              {selection.length < selectableKeys.length && (
                <button
                  type="button"
                  onClick={onSelectAll}
                  className="state-layer h-10 shrink-0 cursor-pointer rounded-full px-3 text-[13px] font-medium text-fg-2 transition-colors hover:text-fg"
                >
                  {f(c.pickAll, { n: selectableKeys.length })}
                </button>
              )}
              <span className="flex-1" />
              {selectedFileIds.length >= 2 && (
                <a
                  href={zipUrl(selectedFileIds)}
                  aria-label={c.zip}
                  title={c.zip}
                  className={buttonClass(
                    "ghost",
                    "sm",
                    "hidden sm:inline-flex",
                  )}
                >
                  <Archive width={14} height={14} /> {c.zip}
                </a>
              )}
              <IconButton
                label={c.pickClear}
                size="sm"
                icon={<Xmark width={16} height={16} />}
                onClick={onClearSelection}
              />
              <Button
                size="sm"
                variant={uploadSelection.length ? "subtle" : "danger"}
                icon={<Trash width={15} height={15} />}
                onClick={() => {
                  dispatch(removeMany(selection));
                  onClearSelection();
                }}
                className={cn(uploadSelection.length > 0 && "text-err")}
              >
                {f(c.removeSelected, { n: selection.length })}
              </Button>
              {uploadSelection.length > 0 && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={<CloudUpload width={16} height={16} />}
                  onClick={onUploadMany}
                >
                  {f(c.uploadSelected, { n: uploadSelection.length })}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
      {confirmDialog}
    </section>
  );
}
