"use client";

import { useEffect, useState } from "react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/utils";
import ConnectionHero, { RobloxRows } from "./RobloxCard";
import { AccountRows, AppearanceRows, DefaultsRows } from "./PreferencesCards";
import DesktopStorageCard from "./DesktopStorageCard";
import LyricsApiCard from "./LyricsApiCard";
import SettingsSection from "./SettingsGroup";
import { useHydrated } from "@/hooks/useHydrated";
import { getDesktop } from "@/type/desktop";
import { useMeQuery } from "@/store/api/baseApi";

/**
 * Pengaturan "Studio Kertas": panel utama = status koneksi Roblox (hero amber), lalu bagian bertajuk besar
 * Akun Roblox → Default upload → Tampilan → Akun ARRR → Lainnya, dengan daftar bagian menempel di kiri (PC).
 */
export default function SettingsScreen() {
  const { t } = useT();
  const s = t.settings;
  // App desktop versi baru: kartu folder penyimpanan (app lama belum punya API-nya)
  const desktop = useHydrated() ? getDesktop() : undefined;
  const hasDesktop = Boolean(desktop?.getSaveSettings);
  // Lyrics API khusus admin (BE juga menolak non-admin) — user lain tidak melihatnya sama sekali
  const { data: me } = useMeQuery();
  const isAdmin = Boolean(me?.user?.isAdmin);

  const sections = [
    { id: "set-roblox", title: s.accounts, sub: s.groupRobloxSub, body: <RobloxRows /> },
    { id: "set-defaults", title: s.defaultsTitle, sub: s.groupDefaultsSub, body: <DefaultsRows /> },
    { id: "set-look", title: s.appearance, sub: s.groupAppearanceSub, body: <AppearanceRows /> },
    { id: "set-account", title: s.groupAccount, sub: s.groupAccountSub, body: <AccountRows /> },
    ...(hasDesktop || isAdmin
      ? [
          {
            id: "set-more",
            title: s.groupMore,
            sub: s.groupMoreSub,
            body: (
              <div className="flex flex-col gap-5 pt-6">
                {hasDesktop && desktop && <DesktopStorageCard desktop={desktop} />}
                {isAdmin && <LyricsApiCard />}
              </div>
            ),
          },
        ]
      : []),
  ];
  const ids = sections.map((x) => x.id).join(",");

  // Penanda bagian aktif di navigasi kiri; satu observer, dilepas saat unmount / daftar bagian berubah
  const [current, setCurrent] = useState("set-roblox");
  useEffect(() => {
    const els = ids.split(",").map((id) => document.getElementById(id)).filter((e): e is HTMLElement => Boolean(e));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setCurrent(vis[0].target.id);
      },
      { rootMargin: "-20% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [ids]);

  return (
    <div className="flex flex-col gap-12 pb-20 desk:gap-6">
      <ConnectionHero />

      <div className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 desk:gap-6 desk:lg:grid-cols-[170px_minmax(0,1fr)] desk:lg:gap-8">
        <nav aria-label={s.title} className="max-lg:hidden">
          <ol className="sticky top-[calc(var(--nav-h)+24px)] flex flex-col desk:top-4">
            {sections.map((x, i) => {
              const on = current === x.id;
              return (
                <li key={x.id}>
                  <a
                    href={`#${x.id}`}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 border-l-[1.5px] py-2 pl-4 text-[15px] transition-colors duration-200 desk:min-h-8 desk:pl-3 desk:text-[13px]",
                      on ? "border-fg font-semibold text-fg" : "border-line text-fg-3 hover:border-fg-3 hover:text-fg",
                    )}
                  >
                    <span className={cn("font-mono text-[12px] tabular-nums", on ? "text-fg" : "text-fg-3")}>{String(i + 1).padStart(2, "0")}</span>
                    {x.title}
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="flex min-w-0 flex-col gap-16 desk:gap-10">
          {sections.map((x) => (
            <SettingsSection key={x.id} id={x.id} title={x.title} sub={x.sub}>
              {x.body}
            </SettingsSection>
          ))}
        </div>
      </div>
    </div>
  );
}
