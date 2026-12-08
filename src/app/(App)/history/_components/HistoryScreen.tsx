"use client";

import { useEffect, useMemo, useState } from "react";
import { withBase } from "@/Url/Url";
import dynamic from "next/dynamic";
import { ArrowUpRight, Download, Globe, ListSelect, Lock, Refresh, Search, Trash, Upload, Xmark } from "iconoir-react";
import { useHistoryQuery, useMeQuery } from "@/store/api/baseApi";
import { useAppSelector } from "@/store/hooks";
import { shortName } from "@/lib/shortName";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useSelectMode } from "@/hooks/useSelectMode";
import SelectionDock from "@/components/shared/SelectionDock";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import PageLoader from "@/components/shared/PageLoader";
import Button, { buttonClass } from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import HistoryRow from "./HistoryRow";
import IllEmpty from "./IllEmpty";
import MoreMenu from "./MoreMenu";
import PageHero, { HeroStat, SEARCH_PILL } from "./PageHero";
import { FilterSelect } from "../../youtube/_components/SearchControls";
import DeleteDialog from "./DeleteDialog";
import { useHistoryActions } from "../_hooks/useHistoryActions";
import { artistOf, coverUrlOf, genreOf, useHistoryCovers } from "../_hooks/useHistoryCovers";
import { coverAssetId } from "@/lib/coverDecal";
import type { ExportRow } from "@/lib/assetExport";
import { robloxPlayback } from "@/lib/robloxPlayback";
import { DEFAULT_OPTIONS } from "@/lib/schemas/convert.schema";
import {
  canGoPublic,
  canUploadItem,
  dayLabel,
  filterHistory,
  filterMatch,
  groupByDay,
  HISTORY_FILTERS,
  isFailed,
  needsCheck,
  quickMatch,
  type HistoryFilter,
  type QuickSelect,
} from "../_utils/helpers";
import type { HistoryItem } from "@/type/history";
import LoginLinks from "@/components/shared/LoginLinks";

const RobloxUploadDialog = dynamic(() => import("@/components/roblox/RobloxUploadDialog"), {
  ssr: false,
  loading: () => <PageLoader variant="inline" />,
});
const PermissionDialog = dynamic(() => import("./PermissionDialog"), {
  ssr: false,
});
const ExportDialog = dynamic(() => import("@/components/shared/ExportDialog"), {
  ssr: false,
});
const BulkUploadDialog = dynamic(() => import("./BulkUploadDialog"), {
  ssr: false,
});

/** Baris ekspor: hanya yang sudah punya asset ID di Roblox; artis & kategori dari katalog musik / judul */
/**
 * PlaybackSpeed di game — sama persis dengan chip "Di game: PlaybackSpeed …" di baris riwayat:
 * mode "Suara asli" + kecepatan diubah → 1/speed (mis. Roblox Bypass 1.4× → 0.7143); selain itu 1
 */
const playbackOf = (i: HistoryItem, restoreMode: boolean) => {
  const pb = robloxPlayback(i.options ?? DEFAULT_OPTIONS);
  return restoreMode && pb.speed !== 1 ? pb.restoreSpeed : 1;
};

const exportRows = (list: HistoryItem[], artists: Record<string, string | null>, genres: Record<string, string | null>, restoreMode: boolean): ExportRow[] =>
  list.flatMap((i) => {
    if (!i.roblox?.assetId) return [];
    const artist = artistOf(i, artists);
    return [
      {
        assetId: i.roblox.assetId,
        name: i.roblox.displayName || i.title,
        artist,
        genre: genreOf(i, genres, artist),
        coverId: coverAssetId(i.cover),
        playbackSpeed: playbackOf(i, restoreMode),
        at: i.roblox.uploadedAt || i.createdAt,
      },
    ];
  });

function ListSkeleton() {
  return (
    <ul aria-hidden="true" className="border-t-[1.5px] border-fg">
      {[0, 1, 2, 3].map((i) => (
        <li key={i} className="flex items-center gap-4 border-b border-[var(--hairline)] px-2 py-4 sm:px-3">
          <Skeleton className="size-14 shrink-0 sm:size-16" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-6 w-40" />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function HistoryScreen() {
  const { t, f, lang } = useT();
  const h = t.history;
  const { data: me, isLoading: meLoading } = useMeQuery();
  const loggedIn = Boolean(me?.user);
  const { data, isLoading, isFetching, refetch } = useHistoryQuery(undefined, {
    skip: !loggedIn,
  });
  const roblox = useAppSelector((s) => s.roblox);
  // Sama dengan chip PlaybackSpeed di baris riwayat (ikut ke file ekspor)
  const restoreMode = useAppSelector((s) => s.converter.robloxMode === "restore");
  const actions = useHistoryActions();

  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [query, setQuery] = useState("");
  const [uploadFor, setUploadFor] = useState<HistoryItem | null>(null);
  // Izin pakai: satu entri (tombol baris) atau banyak (mode pilih)
  const [permFor, setPermFor] = useState<HistoryItem[] | null>(null);
  const [toDelete, setToDelete] = useState<HistoryItem[] | null>(null);
  // true = dialog "Hapus semua riwayat" (bersih total, file hasil di server ikut dihapus bila dipilih)
  const [wipeAll, setWipeAll] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  // Upload massal: daftar dikunci saat dialog dibuka (pilihan bisa berubah setelah riwayat dimuat ulang)
  const [bulkFor, setBulkFor] = useState<{
    items: HistoryItem[];
    skipped: number;
  } | null>(null);

  const items = useMemo(() => data?.items ?? [], [data]);
  const counts = useMemo(
    () => Object.fromEntries(HISTORY_FILTERS.map((k) => [k, items.filter(filterMatch[k]).length])) as Record<HistoryFilter, number>,
    [items],
  );
  // Tab yang jadi kosong (mis. semua yang gagal sudah dihapus) → tampil sebagai Semua
  const active: HistoryFilter = counts[filter] ? filter : "all";
  const shown = useMemo(() => filterHistory(items, active, query), [items, active, query]);
  const failedItems = useMemo(() => items.filter(isFailed), [items]);
  const groups = useMemo(() => groupByDay(shown), [shown]);
  const publicCandidates = useMemo(() => items.filter(canGoPublic), [items]);
  const pendingCount = useMemo(() => items.filter(needsCheck).length, [items]);
  const hasRoblox = items.some((i) => i.roblox);
  const hasAsset = items.some((i) => i.roblox?.assetId);
  const { covers, artists, genres } = useHistoryCovers(items);
  // Mode pilih (tanpa checkbox): klik kartu = pilih, Shift+klik = rentang, tekan lama di HP = masuk mode
  const shownIds = useMemo(() => shown.map((i) => i.id), [shown]);
  const sel = useSelectMode(shownIds, undefined, Boolean(toDelete || bulkFor));
  const { selecting, picked } = sel;
  // Pilihan yang sudah tidak ada (terhapus / tersaring) otomatis gugur
  const selected = useMemo(() => shown.filter((i) => picked.has(i.id)), [shown, picked]);
  const uploadable = useMemo(() => selected.filter(canUploadItem), [selected]);

  // Cek status senyap tiap 60 dtk selama ada yang direview / izin menunggu (mis. publik setelah Disetujui)
  const { checkAll } = actions;
  useEffect(() => {
    if (!pendingCount || !roblox.apiKey) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void checkAll(items, true);
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [pendingCount, roblox.apiKey, items, checkAll]);

  const confirmDelete = async (archive: boolean, files: boolean) => {
    if (!toDelete) return;
    const ok = await actions.removeMany(toDelete, archive, files);
    if (!ok) return;
    setToDelete(null);
    setWipeAll(false);
    sel.pick(selected.filter((i) => !toDelete.includes(i)).map((i) => i.id));
  };

  if (meLoading) return <PageLoader />;

  if (!loggedIn) {
    return (
      <div className="flex flex-col gap-10 desk:gap-5">
        <PageHero title={h.title} sub={h.sub} />
        <IllEmpty ill="icon-history" title={h.loginTitle} sub={h.loginSub} action={<LoginLinks next="/history" />} />
      </div>
    );
  }

  const quickOptions: QuickSelect[] = ["all", "expired", "local", "rejected"];
  const readyCount = items.filter(canUploadItem).length;
  // Pilihan "Tampilkan": hanya status yang ada isinya, jumlahnya ikut di label
  const filterOptions = Object.fromEntries(
    HISTORY_FILTERS.filter((k) => k === "all" || counts[k]).map((k) => [k, `${h.statusTabs[k]} · ${counts[k]}`]),
  ) as Record<string, string>;

  return (
    <div className={cn("flex flex-col gap-10 desk:gap-5", selecting && "pb-36")}>
      <PageHero
        title={h.title}
        sub={h.sub}
        aside={
          !isLoading && items.length === 0 ? (
            <div className="flex lg:justify-end">
              <AccountPicker />
            </div>
          ) : (
            <HeroStat
              value={isLoading ? "—" : items.length}
              label={readyCount ? f(h.heroReady, { n: readyCount }) : h.heroCount}
              extra={<AccountPicker />}
              action={
                hasRoblox ? (
                  <Button variant="primary" loading={actions.checking} icon={<Refresh aria-hidden="true" />} onClick={() => actions.checkAll(items)}>
                    {actions.checking ? h.checking : h.checkStatus}
                  </Button>
                ) : (
                  <a href={withBase("/converter")} className={buttonClass("primary")}>
                    {h.newConvert}
                    <ArrowUpRight aria-hidden="true" />
                  </a>
                )
              }
            />
          )
        }
      />

      {isLoading ? (
        <ListSkeleton />
      ) : items.length === 0 ? (
        <IllEmpty
          ill="start"
          wide
          title={h.emptyTitle}
          sub={h.emptySub}
          action={
            <a href={withBase("/converter")} className={buttonClass("primary", "lg")}>
              {h.newConvert}
              <ArrowUpRight aria-hidden="true" />
            </a>
          }
        />
      ) : (
        <section className="rise flex flex-col [animation-delay:80ms]">
          {/* Satu baris alat: cari · tampilkan (filter status) · pilih · lainnya */}
          <div className="flex flex-wrap items-center gap-2 pb-4 desk:pb-3">
            <label className="relative min-w-0 flex-1 basis-full md:basis-auto">
              <span className="sr-only">{h.search}</span>
              <Search width={17} height={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <input type="search" placeholder={h.search} value={query} onChange={(e) => setQuery(e.target.value)} className={SEARCH_PILL} />
            </label>
            <FilterSelect label={h.show} value={active} options={filterOptions} changed={active !== "all"} onPick={(v) => setFilter(v as HistoryFilter)} />
            <Button
              data-select-toggle
              variant={selecting ? "primary" : "ghost"}
              icon={selecting ? <Xmark aria-hidden="true" /> : <ListSelect aria-hidden="true" />}
              onClick={() => (selecting ? sel.exit() : sel.start())}
              aria-pressed={selecting}
              className="ml-auto md:ml-0"
            >
              {selecting ? h.selectDone : h.select}
            </Button>
            {hasAsset && !selecting && (
              <Button variant="outline" icon={<Download aria-hidden="true" />} onClick={() => setExportOpen(true)}>
                {h.export}
              </Button>
            )}
            <MoreMenu
              label={h.more}
              items={[
                publicCandidates.length > 0 && {
                  key: "public",
                  label: h.publicBulk,
                  hint: publicCandidates.length,
                  icon: <Globe aria-hidden="true" />,
                  disabled: actions.publishing,
                  onClick: () => void actions.publishMany(publicCandidates),
                },
                failedItems.length > 0 &&
                  !selecting && {
                    key: "failed",
                    label: h.statusTabs.failed,
                    hint: failedItems.length,
                    icon: <Trash aria-hidden="true" />,
                    danger: true,
                    onClick: () => setToDelete(failedItems),
                  },
                !selecting && {
                  key: "wipe",
                  label: h.deleteAll,
                  hint: items.length,
                  icon: <Trash aria-hidden="true" />,
                  danger: true,
                  onClick: () => {
                    setWipeAll(true);
                    setToDelete(items);
                  },
                },
              ]}
            />
          </div>

          {selecting && <p className="fade-swap pb-3 text-[13px] text-fg-3 max-sm:hidden">{h.selectHint}</p>}

          {/* Tracklist: garis tinta di atas, baris dipisah garis rambut, dikelompokkan per hari */}
          <div aria-busy={isFetching} className={cn("border-t-[1.5px] border-fg transition-opacity", isFetching && "opacity-70")}>
            {shown.length === 0 ? (
              <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
                <p className="text-[14.5px] text-fg-2">{h.noResult}</p>
                <Button size="sm" variant="ghost" onClick={() => (setQuery(""), setFilter("all"))}>
                  {h.filterAll}
                </Button>
              </div>
            ) : (
              groups.map((g) => (
                <section key={g.day} aria-label={dayLabel(g.day, t, lang)}>
                  <h2 className="flex items-baseline gap-2 px-1 pb-1 pt-6 text-[13px] font-semibold text-fg-2 desk:pt-4 desk:text-[12px]">
                    {dayLabel(g.day, t, lang)}
                    <span className="font-normal tabular-nums text-fg-3">{g.items.length}</span>
                  </h2>
                  <ul>
                    {g.items.map((item) => (
                      <HistoryRow
                        key={item.id}
                        item={item}
                        coverUrl={coverUrlOf(item, covers)}
                        coverBusy={actions.coverBusy.includes(item.id)}
                        selecting={selecting}
                        selected={picked.has(item.id)}
                        onToggle={(shift) => sel.toggle(item.id, shift)}
                        onLongPress={() => sel.start(item.id)}
                        onUpload={() => setUploadFor(item)}
                        onPermission={() => setPermFor([item])}
                        onUploadCover={() => actions.uploadCover(item, coverUrlOf(item, covers))}
                        onDelete={() => setToDelete([item])}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
        </section>
      )}

      {/* Dock aksi mode pilih — melayang di atas tab bar HP */}
      <SelectionDock
        open={selecting}
        count={selected.length}
        label={selected.length ? t.common.pickedWord : t.common.tapToSelect}
        onExit={sel.exit}
        quick={quickOptions.map((q) => {
          const ids = shown.filter(quickMatch[q]).map((i) => i.id);
          return {
            key: q,
            label: h.quick[q],
            n: ids.length,
            onClick: () => sel.pick(ids),
          };
        })}
      >
        <Button
          variant="outline"
          size="sm"
          disabled={!selected.some((i) => i.roblox?.assetId)}
          onClick={() => setExportOpen(true)}
          icon={<Download aria-hidden="true" />}
        >
          {h.export}
          {selected.some((i) => i.roblox?.assetId) && <span className="font-mono opacity-70">{selected.filter((i) => i.roblox?.assetId).length}</span>}
        </Button>
        <Button
          variant="primary"
          size="sm"
          disabled={!uploadable.length}
          onClick={() =>
            setBulkFor({
              items: uploadable,
              skipped: selected.length - uploadable.length,
            })
          }
          icon={<Upload aria-hidden="true" />}
        >
          {h.bulk.action}
          {uploadable.length > 0 && <span className="font-mono opacity-70">{uploadable.length}</span>}
        </Button>
        <Button
          variant="tonal"
          size="sm"
          disabled={!selected.some((i) => i.roblox?.assetId)}
          onClick={() => setPermFor(selected.filter((i) => i.roblox?.assetId))}
          icon={<Lock aria-hidden="true" />}
        >
          {h.setPermission}
        </Button>
        <Button variant="danger" size="sm" disabled={!selected.length} onClick={() => setToDelete(selected)} icon={<Trash aria-hidden="true" />}>
          {h.deleteSelected}
        </Button>
      </SelectionDock>

      <DeleteDialog
        all={wipeAll}
        items={toDelete}
        hasKey={Boolean(roblox.apiKey)}
        busy={actions.deleting}
        onClose={() => (setToDelete(null), setWipeAll(false))}
        onConfirm={confirmDelete}
      />

      {uploadFor && (
        <RobloxUploadDialog
          title={uploadFor.title}
          cover={coverUrlOf(uploadFor, covers) ?? uploadFor.thumbnail}
          videoId={uploadFor.videoId}
          block={!roblox.apiKey || !roblox.creatorId ? "key" : null}
          initial={{
            displayName: shortName(uploadFor.title),
            description: "",
            creatorType: roblox.creatorType,
            creatorId: roblox.creatorId,
            permission: roblox.defaultPermission,
            placeId: roblox.placeId,
            uploadCover: roblox.uploadCover,
          }}
          onClose={() => setUploadFor(null)}
          onSubmit={async (form) => {
            const ok = await actions.upload(uploadFor, form, coverUrlOf(uploadFor, covers));
            if (ok) void refetch();
            return ok;
          }}
        />
      )}
      {bulkFor && (
        <BulkUploadDialog
          items={bulkFor.items}
          skipped={bulkFor.skipped}
          needKey={!roblox.apiKey || !roblox.creatorId}
          initial={{
            creatorType: roblox.creatorType,
            creatorId: roblox.creatorId,
            permission: roblox.defaultPermission,
            placeId: roblox.placeId,
            uploadCover: roblox.uploadCover,
          }}
          upload={(item, form) => actions.uploadQuiet(item, form, coverUrlOf(item, covers))}
          onFinished={() => {
            actions.refresh();
            sel.exit();
          }}
          onClose={() => setBulkFor(null)}
        />
      )}
      {exportOpen && (
        <ExportDialog
          open
          onClose={() => setExportOpen(false)}
          shown={exportRows(shown, artists, genres, restoreMode)}
          selected={exportRows(selected, artists, genres, restoreMode)}
          withCover
          fileBase="riwayat-roblox"
        />
      )}
      {permFor && (
        <PermissionDialog
          entries={permFor}
          onClose={() => setPermFor(null)}
          onApply={(mode, target) => (permFor.length === 1 ? actions.setPermission(permFor[0], mode, target) : actions.grantMany(permFor, mode, target))}
        />
      )}
    </div>
  );
}
