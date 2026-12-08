"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Crown, Download, Globe, Hashtag, ListSelect, Lock, NavArrowDown, Pause, Refresh, Search, Trash, Undo, Xmark } from "iconoir-react";
import { useMeQuery } from "@/store/api/baseApi";
import { cn } from "@/lib/utils";
import { PLANS, cheapestPlan } from "@/lib/schemas/plans";
import { useT } from "@/hooks/useT";
import { useHydrated } from "@/hooks/useHydrated";
import { useConfirm } from "@/hooks/useConfirm";
import { useSelectMode } from "@/hooks/useSelectMode";
import SelectionDock from "@/components/shared/SelectionDock";
import { AccountPicker } from "@/components/shared/RobloxAccounts";
import PageLoader from "@/components/shared/PageLoader";
import Spinner from "@/components/ui/Spinner";
import Button, { ButtonLink } from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import { useLibrary } from "../_hooks/useLibrary";
import { parseIds } from "../_service/library.service";
import ExportDialog from "@/components/shared/ExportDialog";
import LibraryRow from "./LibraryRow";
import LoginLinks from "@/components/shared/LoginLinks";
import IllEmpty from "../../history/_components/IllEmpty";
import MoreMenu from "../../history/_components/MoreMenu";
import PageHero, { HeroStat, SEARCH_PILL } from "../../history/_components/PageHero";
import { FilterSelect } from "../../youtube/_components/SearchControls";

type LibFilter = "all" | "Approved" | "Reviewing" | "Rejected" | "archived";
const FILTERS: LibFilter[] = ["all", "Approved", "Reviewing", "Rejected", "archived"];

export default function LibraryScreen() {
  const { t, f } = useT();
  const L = t.library;
  const hydrated = useHydrated();
  const { data: me, isLoading: meLoading } = useMeQuery();
  const lib = useLibrary();
  const [confirm, confirmDialog] = useConfirm();
  const removeSelected = async () => {
    const ids = [...lib.selected];
    if (ids.length && (await confirm(f(L.archiveConfirm, { n: ids.length })))) void lib.archive(ids, true);
  };
  const [query, setQuery] = useState("");
  const [manual, setManual] = useState("");
  const [placeId, setPlaceId] = useState<string | null>(null);
  const place = placeId ?? lib.savedPlace;

  const [filter, setFilter] = useState<LibFilter>("all");
  const [exportOpen, setExportOpen] = useState(false);
  // Tempel asset ID (opsi teknis, dilipat)
  const [manualOpen, setManualOpen] = useState(false);
  // Arsip disembunyikan kecuali tab "Arsip" dipilih
  const counts = useMemo(() => {
    const c: Record<LibFilter, number> = {
      all: 0,
      Approved: 0,
      Reviewing: 0,
      Rejected: 0,
      archived: 0,
    };
    for (const a of lib.assets) {
      if (a.archived) c.archived++;
      else {
        c.all++;
        if (a.state === "Approved" || a.state === "Reviewing" || a.state === "Rejected") c[a.state]++;
      }
    }
    return c;
  }, [lib.assets]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lib.assets.filter((a) => {
      if (filter === "archived" ? !a.archived : a.archived) return false;
      if (filter !== "all" && filter !== "archived" && a.state !== filter) return false;
      return !q || a.assetId.includes(q) || Boolean(a.name?.toLowerCase().includes(q));
    });
  }, [lib.assets, query, filter]);
  // Hanya yang terlihat & memang diarsip yang dipulihkan (pilihan bisa tersisa dari tab lain)
  const restoreSelected = () => {
    const ids = shown.filter((a) => a.archived && lib.selected.has(a.assetId)).map((a) => a.assetId);
    if (ids.length) void lib.archive(ids, false);
  };
  const selectedAssets = useMemo(() => lib.assets.filter((a) => lib.selected.has(a.assetId)), [lib.assets, lib.selected]);

  // Mode pilih tanpa checkbox (sama dengan Riwayat) — pilihan disimpan di useLibrary untuk izin/arsip massal
  const shownIds = useMemo(() => shown.map((a) => a.assetId), [shown]);
  const sel = useSelectMode(shownIds, [lib.selected, lib.setSelected], exportOpen);
  const pickCount = shown.filter((a) => lib.selected.has(a.assetId)).length;
  const manualIds = parseIds(manual);

  // Infinite scroll ala YouTube: sentinel di dasar daftar, halaman berikut dimuat ~600px sebelum terlihat
  const loadMore = useRef(() => {});
  useEffect(() => {
    loadMore.current = () => {
      if (lib.nextToken && !lib.loading && !lib.autoFailed) void lib.load({ more: true });
    };
  });
  const observer = useRef<IntersectionObserver | null>(null);
  const sentinel = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    observer.current = new IntersectionObserver(([e]) => e.isIntersecting && loadMore.current(), { rootMargin: "600px 0px" });
    observer.current.observe(el);
  }, []);

  if (!hydrated || meLoading) return <PageLoader />;

  const hero = (aside?: ReactNode) => <PageHero title={L.title} sub={L.sub} aside={aside} />;

  if (!me?.user) {
    return (
      <div className="flex flex-col gap-10 desk:gap-5">
        {hero()}
        <IllEmpty ill="icon-upload" title={t.history.loginTitle} sub={t.history.loginSub} action={<LoginLinks next="/library" />} />
      </div>
    );
  }

  // Audio saya khusus plan tertentu (Pro+) — server juga menolak dengan 403 PLAN_REQUIRED
  if (PLANS[me.plan?.id ?? "free"].library === "off") {
    const need = t.plan.names[cheapestPlan((p) => p.library !== "off")];
    return (
      <div className="flex flex-col gap-10 desk:gap-5">
        {hero()}
        <IllEmpty
          ill="icon-approve"
          title={f(t.plan.locked, { plan: need })}
          sub={L.lockedSub}
          action={
            <ButtonLink href="/pricing" variant="primary" size="lg" icon={<Crown aria-hidden="true" />}>
              {f(t.pricing.switchTo, { plan: need })}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  if (!lib.ready) {
    return (
      <div className="flex flex-col gap-10 desk:gap-5">
        {hero()}
        <IllEmpty
          ill="icon-preview"
          title={L.needKeyTitle}
          sub={L.needKeySub}
          action={
            <ButtonLink href="/settings" variant="primary" size="lg">
              {t.converter.panel.setupKey}
            </ButtonLink>
          }
        />
      </div>
    );
  }

  const fullLib = PLANS[me.plan?.id ?? "free"].library === "full";
  const fullPlan = t.plan.names[cheapestPlan((p) => p.library === "full")];
  const loaded = lib.assets.length > 0;
  // Aksi utama hero: muat (ulang) — saat "Muat semua" berjalan berganti jadi Berhenti
  const mainAction =
    lib.loadingAll != null ? (
      <Button variant="primary" icon={<Pause aria-hidden="true" />} onClick={lib.stopLoadAll}>
        {f(L.loadingAll, { n: lib.loadingAll })} · {L.stop}
      </Button>
    ) : lib.ownerType === "user" ? (
      <Button data-lib-load variant="primary" loading={lib.loading} icon={<Refresh aria-hidden="true" />} onClick={() => lib.load()}>
        {lib.loading ? L.loading : loaded ? L.reload : L.load}
      </Button>
    ) : null;
  const filterOptions = Object.fromEntries(
    FILTERS.filter((k) => k === "all" || k === filter || counts[k]).map((k) => [k, `${L.filters[k]} · ${counts[k]}`]),
  ) as Record<string, string>;

  const manualForm = (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!manualIds.length) return;
        void lib.load({ assetIds: manualIds }).then(() => setManual(""));
      }}
    >
      <input
        aria-label={L.manualLabel}
        placeholder={L.manualPlaceholder}
        value={manual}
        onChange={(e) => setManual(e.target.value)}
        className={cn(SEARCH_PILL, "min-w-0 flex-1 pl-5 font-mono text-[13.5px] desk:pl-3")}
      />
      <Button type="submit" variant="outline" disabled={!manualIds.length || lib.loading} className="h-12 desk:h-9">
        {L.manualLoad}
        {manualIds.length > 0 && <span className="tabular-nums">{manualIds.length}</span>}
      </Button>
    </form>
  );

  return (
    <div className={cn("flex flex-col gap-10 pb-24 desk:gap-5", sel.selecting && "pb-44")}>
      {/* Belum dimuat → hero cukup pemilih akun; ajakan "Muat" ada sekali di keadaan kosong di bawah (tidak dobel) */}
      {hero(
        loaded || lib.loadingAll != null ? (
          <HeroStat value={lib.assets.length} label={L.heroCount} extra={<AccountPicker />} action={mainAction} />
        ) : (
          <div className="flex lg:justify-end">
            <AccountPicker />
          </div>
        ),
      )}

      {!loaded ? (
        lib.loading ? (
          <PageLoader variant="inline" />
        ) : (
          <div className="flex flex-col items-center">
            <IllEmpty
              ill="icon-upload"
              title={L.emptyTitle}
              sub={L.emptyLoadSub}
              action={
                <>
                  {lib.ownerType === "user" && (
                    <Button data-lib-load variant="primary" size="lg" icon={<Refresh aria-hidden="true" />} onClick={() => lib.load()}>
                      {L.load}
                    </Button>
                  )}
                  <Button variant="outline" size="lg" aria-expanded={manualOpen} onClick={() => setManualOpen((v) => !v)}>
                    {L.manualToggle}
                  </Button>
                </>
              }
            />
            {manualOpen && (
              <div className="fade-swap -mt-4 w-full max-w-xl">
                {manualForm}
                <p className="mt-2 px-2 text-[12.5px] text-fg-3">{L.manualHint}</p>
              </div>
            )}
          </div>
        )
      ) : (
        <section className="rise flex flex-col [animation-delay:80ms]">
          {/* Satu baris alat: cari · tampilkan · pilih · lainnya (muat semua, ekspor, tempel ID) */}
          <div className="flex flex-wrap items-center gap-2 pb-4 desk:pb-3">
            <label className="relative min-w-0 flex-1 basis-full md:basis-auto">
              <span className="sr-only">{L.search}</span>
              <Search width={17} height={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              <input type="search" placeholder={L.search} value={query} onChange={(e) => setQuery(e.target.value)} className={SEARCH_PILL} />
            </label>
            <FilterSelect label={L.show} value={filter} options={filterOptions} changed={filter !== "all"} onPick={(v) => setFilter(v as LibFilter)} />
            <Button
              data-select-toggle
              variant={sel.selecting ? "primary" : "ghost"}
              icon={sel.selecting ? <Xmark aria-hidden="true" /> : <ListSelect aria-hidden="true" />}
              onClick={() => (sel.selecting ? sel.exit() : sel.start())}
              aria-pressed={sel.selecting}
              className="ml-auto md:ml-0"
            >
              {sel.selecting ? L.selectDone : L.select}
            </Button>
            {!sel.selecting &&
              (fullLib ? (
                <Button variant="outline" icon={<Download aria-hidden="true" />} onClick={() => setExportOpen(true)}>
                  {L.export}
                </Button>
              ) : (
                <ButtonLink href="/pricing" variant="outline" icon={<Lock aria-hidden="true" />} title={fullPlan}>
                  {L.export}
                </ButtonLink>
              ))}
            <MoreMenu
              label={L.more}
              items={[
                lib.ownerType === "user" &&
                  lib.loadingAll == null &&
                  (fullLib
                    ? {
                        key: "all",
                        label: L.loadAll,
                        icon: <Refresh aria-hidden="true" />,
                        disabled: lib.loading,
                        onClick: () => void lib.loadAll(),
                      }
                    : {
                        key: "all",
                        label: L.loadAll,
                        hint: fullPlan,
                        icon: <Lock aria-hidden="true" />,
                        href: "/pricing",
                      }),
                {
                  key: "manual",
                  label: L.manualToggle,
                  icon: <Hashtag aria-hidden="true" />,
                  onClick: () => setManualOpen((v) => !v),
                },
              ]}
            />
          </div>
          {manualOpen && (
            <div className="fade-swap pb-4">
              {manualForm}
              <p className="mt-2 px-2 text-[12.5px] text-fg-3">{L.manualHint}</p>
            </div>
          )}
          {sel.selecting && <p className="fade-swap pb-3 text-[13px] text-fg-3 max-sm:hidden">{L.selectHint}</p>}

          {/* Tracklist: garis tinta di atas, baris dipisah garis rambut */}
          <ul className="border-t-[1.5px] border-fg">
            {shown.map((a) => (
              <LibraryRow
                key={a.assetId}
                asset={a}
                selecting={sel.selecting}
                selected={lib.selected.has(a.assetId)}
                notOwner={a.creatorId != null && (a.creatorType !== lib.ownerType || a.creatorId !== lib.ownerId)}
                grant={lib.grants[a.assetId]}
                restoring={lib.archiving}
                onPick={(shift) => (sel.selecting ? sel.toggle(a.assetId, shift) : sel.start(a.assetId))}
                onLongPress={() => sel.start(a.assetId)}
                onRestore={() => lib.archive([a.assetId], false)}
              />
            ))}
          </ul>
          {shown.length === 0 && <p className="px-6 py-14 text-center text-[14.5px] text-fg-2">{t.history.noResult}</p>}
          {lib.nextToken && (
            // key = jumlah aset → sentinel dipasang ulang tiap halaman masuk, jadi tetap memicu kalau masih terlihat
            <div key={lib.assets.length} ref={sentinel} className="flex h-16 items-center justify-center text-fg-3">
              {lib.loading ? (
                <Spinner />
              ) : (
                lib.autoFailed && (
                  // Halaman lanjutan gagal → scroll otomatis dijeda, ulang manual
                  <Button size="sm" variant="ghost" onClick={() => void lib.load({ more: true })}>
                    {L.loadMore}
                  </Button>
                )
              )}
              {!lib.autoFailed && <span className="sr-only">{L.loadMore}</span>}
            </div>
          )}

          {/* Catatan Roblox dilipat (bukan paragraf aturan yang dipajang) */}
          <details className="group mt-8 rounded-[14px] bg-paper px-5 py-1 desk:mt-5 desk:px-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold text-fg desk:min-h-10 desk:text-[12.5px] [&::-webkit-details-marker]:hidden">
              {L.notesTitle}
              <NavArrowDown width={16} height={16} aria-hidden="true" className="text-fg-3 transition-transform duration-200 group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-[13.5px] leading-relaxed text-fg-2 desk:text-[12.5px]">
              {L.publicNote} {L.archiveNote}
            </p>
          </details>
        </section>
      )}

      {confirmDialog}
      <ExportDialog open={exportOpen} onClose={() => setExportOpen(false)} shown={shown} selected={selectedAssets} partial={Boolean(lib.nextToken)} />

      {/* Dock aksi massal (mode pilih) — pengganti checkbox + bar lama */}
      <SelectionDock
        open={sel.selecting}
        count={pickCount}
        label={pickCount ? t.common.pickedWord : t.common.tapToSelect}
        onExit={sel.exit}
        quick={[
          {
            key: "all",
            label: L.selectAllShown,
            n: shown.length,
            onClick: () => sel.pick(shownIds),
          },
          ...(["Approved", "Reviewing", "Rejected"] as const).map((k) => {
            const ids = shown.filter((a) => a.state === k).map((a) => a.assetId);
            return {
              key: k,
              label: L.filters[k],
              n: ids.length,
              onClick: () => sel.pick(ids),
            };
          }),
        ]}
      >
        {fullLib && (
          <Button size="sm" variant="outline" disabled={!pickCount} icon={<Download />} onClick={() => setExportOpen(true)}>
            {L.export}
          </Button>
        )}
        <Button size="sm" variant="tonal" disabled={!pickCount} loading={lib.granting} icon={<Globe />} onClick={() => lib.grant("public")}>
          {L.makePublic}
        </Button>
        {filter === "archived" ? (
          // Tab Arsip: pulihkan massal (mis. pilih "Disetujui" lalu Pulihkan)
          <Button size="sm" variant="tonal" disabled={!pickCount} loading={lib.archiving} icon={<Undo />} onClick={restoreSelected}>
            {L.restore}
          </Button>
        ) : (
          <Button size="sm" variant="danger" disabled={!pickCount} loading={lib.archiving} icon={<Trash />} onClick={removeSelected}>
            {L.archive}
          </Button>
        )}
        <form
          className="flex min-w-0 basis-full gap-2 sm:basis-auto"
          onSubmit={(e) => {
            e.preventDefault();
            if (pickCount && /^\d{1,20}$/.test(place)) void lib.grant("place", place);
          }}
        >
          <input
            aria-label={L.placeId}
            placeholder={L.placeId}
            inputMode="numeric"
            value={place}
            onChange={(e) => setPlaceId(e.target.value.replace(/\D/g, ""))}
            className={cn(inputClass, "h-9 min-w-0 flex-1 rounded-full font-mono text-[13px] sm:w-36")}
          />
          <Button type="submit" size="sm" variant="primary" loading={lib.granting} disabled={!pickCount || !/^\d{1,20}$/.test(place)}>
            {lib.granting ? L.granting : L.grantPlace}
          </Button>
        </form>
      </SelectionDock>
    </div>
  );
}
