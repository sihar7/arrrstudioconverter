"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkSolid,
  Check,
  ClockRotateRight,
  Compass,
  Link,
  OpenNewWindow,
  Play,
  Plus,
  Refresh,
  Search,
  Trash,
  Xmark,
} from "iconoir-react";
import { useT } from "@/hooks/useT";
import { useAppSelector } from "@/store/hooks";
import { useToast } from "@/hooks/useToast";
import { cn, copyText, formatDuration } from "@/lib/utils";
import { withBase } from "@/Url/Url";
import { useYtLibrary, ytLibrary, type WatchedVideo } from "@/lib/ytLibrary";
import Button from "@/components/ui/Button";
import { buttonClass } from "@/components/ui/buttonStyles";
import IconButton from "@/components/ui/IconButton";
import Skeleton from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import PageHero from "../../history/_components/PageHero";
import IllEmpty from "../../history/_components/IllEmpty";
import { useQuickAdd } from "../_hooks/useQuickAdd";
import { useRelated } from "../_hooks/useRelated";
import { useSuggest } from "../_hooks/useSuggest";
import { useYoutubeSearch } from "../_hooks/useYoutubeSearch";
import { DEFAULT_FILTERS, type SearchFilters, type SearchVersion, type SearchVideo } from "../_types/youtube.type";
import { FilterSelect } from "./SearchControls";
import { searchLink } from "../../converter/_utils/helpers";
import { YT_SEARCH_EVENT } from "../../layout/desktop/nav";

/**
 * YouTube versi web: YouTube melarang situsnya ditanam (iframe youtube.com diblokir), jadi web memakai
 * pencarian sendiri (BE /api/youtube/search) + pemutar embed resmi. Fitur sama dengan app desktop:
 * cari → putar → "Tambah ke antrean". Tempel link langsung juga bisa.
 * Tab: Jelajah (cari) · Untukmu (video terkait dari selera) · Riwayat tonton · Tonton nanti — pustaka per perangkat.
 */

type View = "explore" | "forYou" | "history" | "later";

export default function WebYoutube() {
  const { t, f } = useT();
  const y = t.youtube;
  const fl = y.filters;
  const toast = useToast();
  const lib = useYtLibrary();
  const { query, items, pages, hasMore, loading, loadingMore, error, search, loadMore, filters, setFilters } = useYoutubeSearch();
  const { add, addVideo, busy } = useQuickAdd();
  // Judul hasil memakai label chip ("Lagu barat viral"), bukan kata kunci mentahnya
  const labelOf = (q: string) => [...y.chips, ...y.genres].find(([, k]) => k === q)?.[0] ?? q;
  const [view, setView] = useState<View>("explore");
  const [input, setInput] = useState("");
  const [playing, setPlaying] = useState<SearchVideo | null>(null);
  // Saran ketikan: tampil saat kolom fokus. Kolom kosong → pencarian terakhir; mengetik → saran YouTube
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typing = input.trim().length > 0;
  const suggestions = useSuggest(input, suggestOpen && !searchLink(input));
  const recentMode = !typing;
  const list = recentMode ? lib.searches : suggestions;
  const showSuggest = suggestOpen && list.length > 0;

  // Pilihan jelajah terakhir (chip/genre). Kolom dikosongkan setelah mencari → otomatis kembali ke sini tanpa klik Cari
  const browse = useRef<string>(y.chips[0][1]);
  // Salinan state untuk label dropdown "Ide" (ref tidak boleh dibaca saat render)
  const [browsed, setBrowsed] = useState<string>(y.chips[0][1]);
  useEffect(() => {
    if (view !== "explore" || input.trim() || !query || query === browse.current) return;
    // jeda singkat: menghapus cepat huruf demi huruf tidak memicu pencarian berkali-kali
    const id = setTimeout(() => void search(browse.current), 250);
    return () => clearTimeout(id);
  }, [view, input, query, search]);

  // Sentinel di dasar daftar (pola sama dengan Audio saya)
  const more = useRef(loadMore);
  useEffect(() => {
    more.current = loadMore;
  });
  const observer = useRef<IntersectionObserver | null>(null);
  const sentinel = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el) return;
    observer.current = new IntersectionObserver(([e]) => e.isIntersecting && void more.current(true), { rootMargin: "600px 0px" });
    observer.current.observe(el);
  }, []);

  // Pertama dibuka: ?q= (command palette) → Jelajah; sudah punya selera → Untukmu; lainnya → Jelajah "Lagu viral"
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q")?.trim();
    // URL & localStorage baru bisa dibaca setelah hydrate (halaman statis) → sekali saat mount, bukan state turunan
    if (q) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setInput(q);
      void search(q);
    } else if (ytLibrary.get().seeds.length) setView("forYou");
    else void search(browse.current);
    // hanya sekali saat halaman dibuka
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Masuk tab Jelajah tanpa hasil (mis. pertama kali dari Untukmu) → muat pilihan jelajah
  const goView = (v: View) => {
    setView(v);
    if (v === "explore" && !query) void search(browse.current);
  };

  const runSearch = useCallback(
    (q: string) => {
      setView("explore");
      ytLibrary.searched(q);
      void search(q);
    },
    [search],
  );

  // Palette dipakai saat halaman ini sudah terbuka → cari tanpa navigasi ulang
  useEffect(() => {
    const onSearch = (e: Event) => {
      const q = String((e as CustomEvent<string>).detail ?? "").trim();
      if (!q) return;
      setInput(q);
      runSearch(q);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener(YT_SEARCH_EVENT, onSearch);
    return () => window.removeEventListener(YT_SEARCH_EVENT, onSearch);
  }, [runSearch]);

  const closeSuggest = () => {
    setSuggestOpen(false);
    setActive(-1);
  };

  const choose = (q: string) => {
    closeSuggest();
    setInput(q);
    runSearch(q);
  };

  // Navigasi keyboard ala kotak cari YouTube: ↑/↓ menyorot, Enter cari, Esc tutup
  const onKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!showSuggest) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = list.length;
      setActive((i) => (e.key === "ArrowDown" ? (i + 1) % n : (i - 1 + n) % n));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(list[active]);
    } else if (e.key === "Escape") {
      closeSuggest();
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    closeSuggest();
    const link = searchLink(input);
    // Link YouTube → langsung ke antrean; selain itu (termasuk kata panjang) → cari
    if (link) {
      void add(link).then(() => setInput(""));
      return;
    }
    if (input.trim()) runSearch(input);
  };

  // Chip pencarian cepat / genre → cari kata kuncinya, kolom input dikosongkan (tidak masuk pencarian terakhir)
  const pick = (q: string) => {
    browse.current = q;
    setBrowsed(q);
    setInput("");
    void search(q);
  };

  const play = (v: SearchVideo) => {
    setPlaying(v);
    ytLibrary.watched(v);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const laterIds = useMemo(() => new Set(lib.later.map((v) => v.videoId)), [lib.later]);
  const toggleLater = (v: SearchVideo) => toast(ytLibrary.toggleLater(v) ? y.saved : y.unsaved, "ok");

  const cardProps = (v: SearchVideo, i: number) => ({
    video: v,
    index: i,
    active: playing?.videoId === v.videoId,
    saved: laterIds.has(v.videoId),
    onPlay: () => play(v),
    onAdd: () => addVideo(v),
    onSave: () => toggleLater(v),
  });

  const exploreOpts = Object.fromEntries([...y.chips, ...y.genres].map(([label, q]) => [q, label])) as Record<string, string>;
  const exploreActive = exploreOpts[query] ? query : browsed;
  const filtersChanged = (Object.keys(DEFAULT_FILTERS) as (keyof SearchFilters)[]).some((k) => filters[k] !== DEFAULT_FILTERS[k]);
  const views: { v: View; label: string; n?: number }[] = [
    { v: "explore", label: y.tabs.explore },
    { v: "forYou", label: y.tabs.forYou },
    { v: "history", label: y.tabs.history, n: lib.history.length },
    { v: "later", label: y.tabs.later, n: lib.later.length },
  ];

  const searchForm = (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} role="search">
        <label className="relative block">
          <span className="sr-only">{y.search}</span>
          <span className="flex items-center gap-1.5 rounded-full border-[1.5px] border-hero-fg p-1 pl-5 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_color-mix(in_oklab,var(--hero-fg)_18%,transparent)] light:bg-[color-mix(in_oklab,var(--hero-bg)_70%,#fff)] desk:pl-3">
            <Search width={18} height={18} className="shrink-0 text-hero-fg-2" aria-hidden="true" />
            <input
              type="search"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setSuggestOpen(true);
                setActive(-1);
              }}
              onFocus={() => setSuggestOpen(true)}
              onBlur={closeSuggest}
              onKeyDown={onKeyDown}
              role="combobox"
              aria-expanded={showSuggest}
              aria-controls="yt-suggest"
              aria-autocomplete="list"
              aria-activedescendant={showSuggest && active >= 0 ? `yt-suggest-${active}` : undefined}
              autoComplete="off"
              placeholder={y.placeholder}
              className="h-12 min-w-0 flex-1 bg-transparent text-[15.5px] text-hero-fg placeholder:text-hero-fg-2/80 focus:outline-none desk:h-9 desk:text-[13.5px] [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-hero-fg px-6 text-[15px] font-semibold text-hero transition-[translate,opacity] duration-150 hover:opacity-90 active:translate-y-px disabled:opacity-60 desk:h-9 desk:px-4 desk:text-[13px]"
            >
              {busy ? <Spinner className="size-4" /> : null}
              {y.search}
            </button>
          </span>
          {showSuggest && (
            <ul
              id="yt-suggest"
              role="listbox"
              aria-label={recentMode ? y.recent : y.search}
              className="absolute inset-x-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-[16px] border border-line/70 bg-surface py-1.5 text-fg shadow-[var(--elev-3)] desk:rounded-[10px]"
            >
              {recentMode && (
                <li className="px-4 pb-1 pt-1.5 text-[12.5px] font-medium text-fg-3 desk:px-3" role="presentation">
                  {y.recent}
                </li>
              )}
              {list.map((s, i) => (
                <li
                  key={s}
                  id={`yt-suggest-${i}`}
                  role="option"
                  aria-selected={i === active}
                  // mousedown (bukan click) → terpilih sebelum input kehilangan fokus & daftar tertutup
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(s);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn(
                    "group flex min-h-11 cursor-pointer items-center gap-3 px-4 text-[14.5px] desk:min-h-8 desk:px-3 desk:text-[13px]",
                    i === active && "bg-hover",
                  )}
                >
                  {recentMode ? (
                    <ClockRotateRight width={15} height={15} className="shrink-0 text-fg-3" aria-hidden="true" />
                  ) : (
                    <Search width={15} height={15} className="shrink-0 text-fg-3" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{s}</span>
                  {recentMode && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={`${y.removeRecent}: ${s}`}
                      title={y.removeRecent}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        ytLibrary.removeSearch(s);
                        setActive(-1);
                      }}
                      className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-fg-3 transition-colors hover:bg-fg/[0.1] hover:text-fg"
                    >
                      <Xmark width={14} height={14} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </label>
      </form>
      {/* Pustaka di perangkat ini: tautan teks (bukan tab), yang aktif bergaris bawah */}
      <nav aria-label={y.title} className="-mx-2 flex flex-wrap items-center gap-x-1 gap-y-1 desk:-mx-1.5">
        {views.map(({ v, label, n }) => {
          const on = view === v;
          return (
            <button
              key={v}
              type="button"
              aria-current={on ? "page" : undefined}
              onClick={() => goView(v)}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-2 text-[14px] font-medium underline-offset-[6px] transition-colors desk:min-h-8 desk:px-1.5 desk:text-[12.5px]",
                on ? "font-semibold text-hero-fg underline decoration-[2px]" : "text-hero-fg-2 hover:text-hero-fg",
              )}
            >
              {label}
              {n ? <span className="tabular-nums text-hero-fg-2">{n > 99 ? "99+" : n}</span> : null}
            </button>
          );
        })}
      </nav>
    </div>
  );

  const listArea = (
    <div className="flex min-w-0 flex-col">
      {view === "explore" && (
        <section aria-busy={loading} className="flex flex-col">
          <ListHead
            title={query ? f(!loading && !loadingMore && !items.length ? y.empty : y.results, { q: labelOf(query) }) : y.tabs.explore}
            tools={
              <div role="group" aria-label={y.filter} className="flex flex-wrap items-center gap-2">
                <FilterSelect label={y.browse} value={exploreActive} options={exploreOpts} changed={false} onPick={pick} />
                <FilterSelect
                  label={fl.version.label}
                  value={filters.version}
                  options={fl.version.options}
                  changed={filters.version !== "all"}
                  onPick={(v) => setFilters({ version: v as SearchVersion })}
                />
                {(["sort", "duration", "upload"] as const).map((k) => (
                  <FilterSelect
                    key={k}
                    label={fl[k].label}
                    value={filters[k]}
                    options={fl[k].options as Record<string, string>}
                    changed={filters[k] !== DEFAULT_FILTERS[k]}
                    onPick={(v) => setFilters({ [k]: v } as Partial<SearchFilters>)}
                  />
                ))}
                {filtersChanged && (
                  <button
                    type="button"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    className="min-h-10 cursor-pointer px-2 text-[13.5px] font-medium text-fg-2 underline decoration-line-2 underline-offset-4 hover:text-fg desk:min-h-8 desk:text-[12.5px]"
                  >
                    {y.filterReset}
                  </button>
                )}
              </div>
            }
          />
          {error && <p className="py-3 text-[14px] text-err">{error}</p>}
          <Tracklist>
            {loading ? (
              <RowSkeletons count={6} />
            ) : (
              items.map((v, i) => <VideoRow key={v.videoId} {...cardProps(v, i)} rank={filters.sort === "views" ? i + 1 : null} />)
            )}
            {loadingMore && <RowSkeletons count={3} />}
          </Tracklist>
          {/* Infinite scroll ala YouTube: halaman berikut dimuat ~600px sebelum dasar daftar terlihat */}
          {hasMore && !loading && (
            // key → observer dipasang ulang tiap halaman bertambah (kalau dasar masih terlihat, langsung muat lagi)
            <div key={pages} ref={sentinel} className="flex justify-center py-4">
              {error && !loadingMore && (
                <Button variant="ghost" onClick={() => void loadMore()}>
                  {y.loadMore}
                </Button>
              )}
              <span className="sr-only" aria-live="polite">
                {loadingMore ? y.loadMore : ""}
              </span>
            </div>
          )}
        </section>
      )}

      {view === "forYou" && <ForYou seeds={lib.seeds} cardProps={cardProps} onExplore={() => goView("explore")} />}

      {view === "history" && (
        <section className="flex flex-col">
          <ListHead
            title={y.tabs.history}
            sub={y.historySub}
            tools={
              lib.history.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Trash aria-hidden="true" />}
                  onClick={() => {
                    ytLibrary.clearHistory();
                    toast(y.historyCleared, "ok");
                  }}
                >
                  {y.historyClear}
                </Button>
              )
            }
          />
          {lib.history.length ? (
            groupByDay(lib.history).map(([day, rows]) => (
              <div key={day}>
                <h3 className="px-1 pb-1 pt-5 text-[13px] font-semibold text-fg-2 desk:pt-3 desk:text-[12px]">
                  {day === "today" ? y.today : day === "yesterday" ? y.yesterday : y.earlier}
                </h3>
                <Tracklist>
                  {rows.map((v, i) => (
                    <VideoRow key={v.videoId} {...cardProps(v, i)} rank={null} onRemove={() => ytLibrary.removeWatched(v.videoId)} />
                  ))}
                </Tracklist>
              </div>
            ))
          ) : (
            <IllEmpty ill="icon-history" title={y.historyEmpty} sub={y.historyEmptySub} action={<ExploreButton onClick={() => goView("explore")} />} />
          )}
        </section>
      )}

      {view === "later" && (
        <section className="flex flex-col">
          <ListHead title={y.tabs.later} sub={y.laterSub} />
          {lib.later.length ? (
            <Tracklist>
              {lib.later.map((v, i) => (
                <VideoRow key={v.videoId} {...cardProps(v, i)} rank={null} />
              ))}
            </Tracklist>
          ) : (
            <IllEmpty ill="icon-preview" title={y.laterEmpty} sub={y.laterEmptySub} action={<ExploreButton onClick={() => goView("explore")} />} />
          )}
        </section>
      )}
    </div>
  );

  return (
    <div className="flex min-w-0 flex-col gap-10 desk:gap-5">
      <PageHero title={y.title} sub={y.sub} aside={searchForm} />

      {/* Daftar lega di kiri; kanan (PC) = pemutar saat memutar, selain itu panel antrean tinta. HP: pemutar di atas daftar. */}
      <div className="grid min-w-0 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px] desk:gap-5 desk:lg:grid-cols-[minmax(0,1fr)_340px]">
        <aside className="min-w-0 lg:sticky lg:top-[calc(var(--nav-h)+20px)] lg:order-2 desk:lg:top-[calc(var(--bar-h)+16px)]">
          {playing ? (
            <Player
              video={playing}
              saved={laterIds.has(playing.videoId)}
              onClose={() => setPlaying(null)}
              onAdd={() => addVideo(playing)}
              onSave={() => toggleLater(playing)}
              onPlay={play}
            />
          ) : (
            <QueuePanel />
          )}
        </aside>
        <div className="min-w-0 lg:order-1">{listArea}</div>
      </div>
    </div>
  );
}

/** Kelompokkan riwayat: hari ini · kemarin · sebelumnya (urutan terbaru tetap) */
function groupByDay(rows: WatchedVideo[]): [string, WatchedVideo[]][] {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const today = start.getTime();
  const yesterday = today - 86_400_000;
  const groups: Record<string, WatchedVideo[]> = {
    today: [],
    yesterday: [],
    earlier: [],
  };
  for (const v of rows) groups[v.at >= today ? "today" : v.at >= yesterday ? "yesterday" : "earlier"].push(v);
  return Object.entries(groups).filter(([, l]) => l.length);
}

type RowProps = Omit<Parameters<typeof VideoRow>[0], "rank">;

/** Untukmu: video terkait dari maks 5 lagu acuan; "Acak ulang" memilih acuan lain dari selera */
function ForYou({ seeds, cardProps, onExplore }: { seeds: string[]; cardProps: (v: SearchVideo, i: number) => RowProps; onExplore: () => void }) {
  const { t } = useT();
  const y = t.youtube;
  const [mix, setMix] = useState(0);
  // mix 0 = 5 terbaru; selanjutnya acak (tetap stabil selama mix sama)
  const picked = useMemo(() => {
    if (!mix) return seeds.slice(0, 5);
    const pool = [...seeds];
    let s = mix * 9301 + 49297;
    for (let i = pool.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, 5);
  }, [seeds, mix]);
  const { items, loading, error } = useRelated(picked);

  if (!seeds.length) {
    return <IllEmpty ill="preset-chill" wide title={y.forYouEmpty} sub={y.forYouEmptySub} action={<ExploreButton onClick={onExplore} />} />;
  }
  return (
    <section aria-busy={loading} className="flex flex-col">
      <ListHead
        title={y.tabs.forYou}
        sub={y.forYouSub}
        tools={
          seeds.length > 5 && (
            <Button size="sm" variant="ghost" icon={<Refresh aria-hidden="true" />} onClick={() => setMix((m) => m + 1)} disabled={loading}>
              {y.forYouRefresh}
            </Button>
          )
        }
      />
      {error && <p className="py-3 text-[14px] text-err">{error}</p>}
      {!loading && !error && !items.length ? (
        <IllEmpty ill="preset-chill" wide title={y.forYouEmpty} sub={y.forYouEmptySub} action={<ExploreButton onClick={onExplore} />} />
      ) : (
        <Tracklist>{loading ? <RowSkeletons count={6} /> : items.map((v, i) => <VideoRow key={v.videoId} {...cardProps(v, i)} rank={null} />)}</Tracklist>
      )}
    </section>
  );
}

function ExploreButton({ onClick }: { onClick: () => void }) {
  const { t } = useT();
  return (
    <Button variant="outline" icon={<Compass aria-hidden="true" />} onClick={onClick}>
      {t.youtube.goExplore}
    </Button>
  );
}

/** Judul daftar (display) + satu kalimat + alat ringkas di kanan */
function ListHead({ title, sub, tools }: { title: string; sub?: string; tools?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 pb-4 desk:pb-3">
      <div className="min-w-0">
        <h2 className="font-display text-[22px] font-medium leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] desk:text-[16px]">{title}</h2>
        {sub && <p className="mt-1 text-[14px] text-fg-2 desk:text-[12.5px]">{sub}</p>}
      </div>
      {tools}
    </div>
  );
}

function Tracklist({ children }: { children: ReactNode }) {
  return <ul className="border-t-[1.5px] border-fg">{children}</ul>;
}

/** Panel tinta (PC): isi antrean saat ini + satu aksi + cara pakai 3 langkah */
function QueuePanel() {
  const { t, f } = useT();
  const y = t.youtube;
  const n = useAppSelector((s) => s.converter.items.filter((i) => i.status !== "done" && i.status !== "error").length);
  return (
    <section
      aria-label={y.queueTitle}
      className="rise rounded-[18px] border border-line/70 bg-ink p-7 text-ink-fg max-lg:hidden light:border-transparent desk:rounded-[12px] desk:p-5"
    >
      <p className="text-[14px] font-medium text-ink-fg-2 desk:text-[12.5px]">{y.queueTitle}</p>
      <p className="mt-3 font-display text-[56px] font-medium leading-none tabular-nums tracking-[-0.04em] desk:text-[38px]">{n}</p>
      <p className="mt-2 text-[14px] text-ink-fg-2 desk:text-[12.5px]">{n ? f(y.queueCount, { n }) : y.queueEmpty}</p>
      <a href={withBase("/converter")} className={buttonClass("brand", "md", "mt-6 w-full desk:mt-4")}>
        {y.queueOpen}
        <ArrowUpRight aria-hidden="true" />
      </a>
      <ol className="mt-8 flex flex-col gap-4 border-t border-ink-fg/15 pt-6 desk:mt-5 desk:gap-3 desk:pt-4">
        {y.how.map((s, i) => (
          <li key={s} className="flex items-start gap-3 text-[14px] leading-snug text-ink-fg desk:text-[12.5px]">
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-[12px] font-bold text-on-brand desk:size-5 desk:text-[11px]"
            >
              {i + 1}
            </span>
            <span className="pt-0.5">{s}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Pemutar embed + simpan / salin link + daftar "Berikutnya" (video terkait lagu yang diputar) */
function Player({
  video,
  saved,
  onClose,
  onAdd,
  onSave,
  onPlay,
}: {
  video: SearchVideo;
  saved: boolean;
  onClose: () => void;
  onAdd: () => void;
  onSave: () => void;
  onPlay: (v: SearchVideo) => void;
}) {
  const { t } = useT();
  const y = t.youtube;
  const toast = useToast();
  const seeds = useMemo(() => [video.videoId], [video.videoId]);
  const related = useRelated(seeds);
  const next = related.items.slice(0, 6);
  const url = `https://www.youtube.com/watch?v=${video.videoId}`;
  const queued = useAppSelector((s) => s.converter.items.some((i) => i.videoId === video.videoId && !i.clip));
  return (
    <section aria-label={y.nowPlaying} className="rise overflow-hidden rounded-[18px] bg-surface shadow-[var(--elev-3)] desk:rounded-[12px]">
      <div className="relative aspect-video bg-black">
        <iframe
          key={video.videoId}
          src={`https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0`}
          title={video.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      </div>
      <div className="flex flex-col gap-4 p-5 desk:gap-3 desk:p-4">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-semibold leading-snug tracking-[-0.015em] [overflow-wrap:anywhere] desk:text-[14px]">{video.title}</p>
            <p className="mt-1 text-[13px] text-fg-3 desk:text-[12px]">
              {[video.author, formatDuration(video.duration), video.views].filter(Boolean).join(" · ")}
            </p>
          </div>
          <IconButton label={y.closePlayer} icon={<Xmark width={18} height={18} />} onClick={onClose} className="-mr-2 -mt-2" />
        </div>
        <Button
          variant={queued ? "tonal" : "primary"}
          size="lg"
          onClick={onAdd}
          aria-pressed={queued}
          icon={queued ? <Check strokeWidth={2.4} aria-hidden="true" /> : <Plus strokeWidth={2.2} aria-hidden="true" />}
          className="w-full desk:h-10"
        >
          {queued ? y.inQueue : y.add}
        </Button>
        <div className="flex items-center justify-center gap-1">
          <IconButton
            label={saved ? y.unsave : y.save}
            active={saved}
            aria-pressed={saved}
            icon={saved ? <BookmarkSolid width={18} height={18} /> : <Bookmark width={18} height={18} />}
            onClick={onSave}
          />
          <IconButton
            label={y.copyLink}
            icon={<Link width={18} height={18} />}
            onClick={() => void copyText(url).then((ok) => ok && toast(y.linkCopied, "ok"))}
          />
          <IconButton label={y.watchOn} icon={<OpenNewWindow width={17} height={17} />} onClick={() => window.open(url, "_blank", "noopener,noreferrer")} />
        </div>
      </div>
      {(related.loading || next.length > 0) && (
        <div className="border-t border-[var(--hairline)] px-5 pb-4 pt-4 desk:px-4">
          <p className="text-[13px] font-semibold text-fg-2 desk:text-[12px]">{y.upNext}</p>
          <ul className="mt-2 flex flex-col">
            {related.loading
              ? Array.from({ length: 3 }, (_, i) => (
                  <li key={i} aria-hidden="true" className="flex items-center gap-3 py-2">
                    <Skeleton className="aspect-video w-24 shrink-0 rounded-[6px]" />
                    <Skeleton className="h-3 flex-1" />
                  </li>
                ))
              : next.map((v) => (
                  <li key={v.videoId}>
                    <button
                      type="button"
                      onClick={() => onPlay(v)}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-[8px] py-2 text-left"
                      aria-label={`${y.play}: ${v.title}`}
                    >
                      <span className="relative aspect-video w-24 shrink-0 overflow-hidden rounded-[6px] bg-raised desk:w-20">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={v.thumbnail} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                      </span>
                      <span className="line-clamp-2 min-w-0 flex-1 text-[13px] font-medium leading-snug text-fg-2 transition-colors group-hover:text-fg desk:text-[12px]">
                        {v.title}
                      </span>
                    </button>
                  </li>
                ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function RowSkeletons({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => (
    <li key={`sk-${i}`} aria-hidden="true" className="flex items-center gap-4 border-b border-[var(--hairline)] px-2 py-3.5">
      <Skeleton className="aspect-video w-[120px] shrink-0 rounded-[8px] sm:w-[168px]" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </li>
  ));
}

/** Satu video = satu baris tracklist: thumbnail (putar) · judul · kanal · aksi utama "Tambah" + simpan */
function VideoRow({
  video,
  index,
  rank,
  active,
  saved,
  onPlay,
  onAdd,
  onSave,
  onRemove,
}: {
  video: SearchVideo;
  index: number;
  /** urutan "Terbanyak ditonton" → nomor peringkat di thumbnail */
  rank: number | null;
  active: boolean;
  saved: boolean;
  onPlay: () => void;
  onAdd: () => void;
  onSave: () => void;
  /** tampil di Riwayat: hapus satu lagu dari riwayat */
  onRemove?: () => void;
}) {
  const { t, f } = useT();
  const y = t.youtube;
  // Sudah di antrean → tombol berubah jadi "Di antrean ✓" (klik lagi tetap aman: antrean menolak duplikat)
  const queued = useAppSelector((s) => s.converter.items.some((i) => i.videoId === video.videoId && !i.clip));
  return (
    <li
      className={cn(
        "rise grid grid-cols-[120px_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 border-b border-[var(--hairline)] px-2 py-3.5 transition-colors duration-200 sm:grid-cols-[168px_minmax(0,1fr)_auto] desk:grid-cols-[128px_minmax(0,1fr)_auto] desk:py-2.5",
        active ? "bg-brand/[0.14]" : "hover:bg-paper/70",
      )}
      style={{ animationDelay: `${Math.min(index, 11) * 30}ms` }}
    >
      <button
        type="button"
        data-yt-play
        onClick={onPlay}
        aria-label={`${y.play}: ${video.title}`}
        className="group relative row-span-2 aspect-video w-full cursor-pointer self-start overflow-hidden rounded-[8px] bg-raised sm:row-span-1 sm:self-center"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={video.thumbnail}
          alt=""
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-500 ease-[var(--ease)] group-hover:scale-[1.05]"
        />
        <span className="absolute inset-0 grid place-items-center bg-black/0 transition-colors duration-200 group-hover:bg-black/30">
          <span className="grid size-10 scale-90 place-items-center rounded-full bg-brand text-on-brand opacity-0 ring-[1.5px] ring-fg transition-[opacity,scale] duration-200 group-hover:scale-100 group-hover:opacity-100">
            <Play width={18} height={18} className="translate-x-px" />
          </span>
        </span>
        {rank != null && (
          <span
            aria-label={f(y.rank, { n: rank })}
            className={cn(
              "absolute left-1.5 top-1.5 grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[12px] font-bold tabular-nums",
              rank <= 3 ? "bg-brand text-on-brand ring-[1.5px] ring-fg" : "bg-black/70 text-white",
            )}
          >
            {rank}
          </span>
        )}
        {video.duration != null && (
          <span className="absolute bottom-1.5 right-1.5 rounded-[4px] bg-black/75 px-1.5 py-px text-[11px] font-semibold tabular-nums text-white">
            {formatDuration(video.duration)}
          </span>
        )}
      </button>
      <div className="min-w-0 self-end sm:self-center">
        <p
          className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] [overflow-wrap:anywhere] max-sm:text-[14px] desk:text-[13px]"
          title={video.title}
        >
          {video.title}
        </p>
        <p className="mt-1 truncate text-[13px] text-fg-3 desk:text-[11.5px]">
          {rank != null && video.views ? (
            <>
              <span className="font-semibold text-fg-2">{video.views}</span> · {[video.author, video.published].filter(Boolean).join(" · ")}
            </>
          ) : (
            [video.author, video.views, video.published].filter(Boolean).join(" · ")
          )}
        </p>
      </div>
      <div className="col-start-2 flex items-center gap-1 self-start sm:col-start-3 sm:self-center">
        <Button
          size="sm"
          variant={queued ? "tonal" : "primary"}
          aria-pressed={queued}
          aria-label={queued ? y.inQueue : y.add}
          onClick={onAdd}
          icon={queued ? <Check strokeWidth={2.4} className="pop-in" aria-hidden="true" /> : <Plus strokeWidth={2.2} aria-hidden="true" />}
          className="max-sm:h-11 max-sm:px-4"
        >
          {queued ? y.inQueueShort : y.addShort}
        </Button>
        <IconButton
          label={saved ? y.unsave : y.save}
          aria-pressed={saved}
          icon={saved ? <BookmarkSolid width={18} height={18} /> : <Bookmark width={18} height={18} />}
          onClick={onSave}
          className={saved ? "text-fg" : ""}
        />
        {onRemove && <IconButton label={y.historyRemove} icon={<Xmark width={18} height={18} />} onClick={onRemove} />}
      </div>
    </li>
  );
}
