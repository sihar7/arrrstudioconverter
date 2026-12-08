"use client";

import { useState } from "react";
import { AppleMac, ArrowUpRight, Download, Folder, InfoCircle, NavArrowDown, ProfileCircle, Refresh, ShieldCheck, SmartphoneDevice, Windows } from "iconoir-react";
import Url from "@/Url/Url";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useHydrated } from "@/hooks/useHydrated";
import { getDesktop } from "@/type/desktop";
import PageHero from "@/components/shared/PageHero";
import CardBox from "@/components/shared/CardBox";
import TwoTone from "@/components/ui/TwoTone";
import Button from "@/components/ui/Button";

type Os = "windows" | "mac" | "android" | "ios" | "other";

function detectOs(): Os {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = `${nav.userAgentData?.platform ?? ""} ${navigator.userAgent}`.toLowerCase();
  if (p.includes("android")) return "android";
  if (/iphone|ipad|ipod/.test(p)) return "ios";
  if (p.includes("win")) return "windows";
  if (p.includes("mac")) return "mac";
  return "other";
}

export default function DownloadScreen() {
  const { t, f } = useT();
  const d = t.desktop;
  const hydrated = useHydrated();
  const os: Os | null = hydrated ? detectOs() : null;
  const desktop = hydrated ? getDesktop() : undefined;
  const [help, setHelp] = useState(false);

  // App mobile baru tampil bila versi rilisnya diketahui saat build (mobile/pubspec.yaml)
  const mobile = Boolean(process.env.NEXT_PUBLIC_MOBILE_VERSION);
  const platforms = [
    { id: "windows" as const, name: d.windows, req: d.windowsReq, file: d.windowsFile, href: Url.desktopWindows, Icon: Windows },
    { id: "mac" as const, name: d.mac, req: d.macReq, file: d.macFile, href: Url.desktopMac, Icon: AppleMac },
    ...(mobile
      ? [
          { id: "android" as const, name: d.android, req: d.androidReq, file: d.androidFile, href: Url.mobileFile("ARRR-Converter-android-arm64.apk"), Icon: SmartphoneDevice },
          { id: "ios" as const, name: d.ios, req: d.iosReq, file: d.iosFile, href: Url.mobileFile("ARRR-Converter-ios-unsigned.ipa"), Icon: SmartphoneDevice },
        ]
      : []),
  ];
  // Perangkat terdeteksi tampil duluan
  const ordered = [...platforms].sort((a, b) => Number(b.id === os) - Number(a.id === os));
  const mine = platforms.find((p) => p.id === os);
  const notes = [
    { title: d.winNoteTitle, body: d.winNote, Icon: Windows },
    { title: d.macNoteTitle, body: d.macNote, Icon: AppleMac },
    ...(mobile
      ? [
          { title: d.androidNoteTitle, body: d.androidNote, Icon: SmartphoneDevice },
          { title: d.iosNoteTitle, body: d.iosNote, Icon: SmartphoneDevice },
        ]
      : []),
  ];
  const featureIcons = [Folder, ProfileCircle, Refresh, ShieldCheck];

  return (
    <div className="flex flex-col gap-8 desk:gap-5">
      {/* App desktop: halaman ini cuma info versi + folder simpan; tombol unduh tetap ada untuk pasang di perangkat lain */}
      {desktop && (
        <CardBox className="rise flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <p className="flex items-center gap-2.5 text-[15px] font-medium">
            <InfoCircle width={18} height={18} className="text-fg-2" aria-hidden="true" /> {f(d.inApp, { v: desktop.version })}
          </p>
          <Button size="sm" variant="outline" icon={<Folder width={16} height={16} />} onClick={() => void desktop.openDownloadsFolder()}>
            {d.openFolder}
          </Button>
        </CardBox>
      )}

      <PageHero eyebrow={d.eyebrow} title={d.title} sub={d.sub} ill={{ name: "smart", w: 1099, h: 827 }}>
        <p className="text-[14px] font-semibold text-hero-fg">{mine ? f(d.download, { os: mine.name }) : d.pickTitle}</p>
        {mine && <p className="mt-0.5 text-[13px] text-hero-fg-2">{mine.req}</p>}
        <div className="mt-3 flex flex-wrap gap-3">
          {ordered.map(({ id, name, file, req, href, Icon }) => (
            <a
              key={id}
              href={href}
              title={req}
              className="state-layer inline-flex h-[52px] items-center gap-3 rounded-[10px] bg-hero-fg px-4 pr-5 text-hero transition-[translate,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[var(--glow-strong)] active:translate-y-0 max-sm:w-full desk:h-11 desk:rounded-[8px]"
            >
              <Icon width={24} height={24} aria-hidden="true" />
              <span className="flex flex-col text-left leading-none">
                <span className="text-[11px] opacity-75">{file}</span>
                <span className="mt-1 text-[16px] font-semibold tracking-[-0.01em] desk:text-[14px]">{name}</span>
              </span>
              <Download width={18} height={18} className="ml-auto opacity-70 sm:ml-2" aria-hidden="true" />
            </a>
          ))}
        </div>
      </PageHero>

      {/* Kenapa app: satu lembar krem, empat alasan bertanda bulatan amber (bukan grid kartu) */}
      <section className="rise grid gap-8 rounded-[18px] bg-paper px-6 py-9 sm:px-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 lg:py-12 desk:rounded-[14px] desk:px-6 desk:py-6">
        <div>
          <h2 className="font-display text-[clamp(28px,3vw,42px)] font-medium leading-[1.15] tracking-[-0.035em] desk:text-[22px]">
            <TwoTone text={d.whyTitle} />
          </h2>
          <a
            href={Url.desktopReleases}
            target="_blank"
            rel="noreferrer"
            className="link-line mt-6 inline-flex min-h-11 items-center gap-1 text-[14px] font-medium text-fg-2 hover:text-fg"
          >
            {d.allReleases} <ArrowUpRight width={14} height={14} aria-hidden="true" />
          </a>
        </div>
        <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
          {d.features.map(([title, body], i) => {
            const Icon = featureIcons[i] ?? Folder;
            return (
              <li key={title} className="flex gap-4">
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-on-brand ring-[1.5px] ring-fg">
                  <Icon width={19} height={19} strokeWidth={1.8} />
                </span>
                <div>
                  <p className="text-[16px] font-semibold tracking-[-0.01em]">{title}</p>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-fg-2">{body}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Peringatan pemasangan = info teknis → dilipat */}
      <section className="rise">
        <button
          type="button"
          aria-expanded={help}
          aria-controls="install-help"
          onClick={() => setHelp((v) => !v)}
          className="state-layer flex min-h-14 w-full items-center justify-between gap-4 rounded-[10px] border-[1.5px] border-fg/80 px-5 text-left transition-colors duration-200 hover:bg-fg/[0.04] desk:min-h-11 desk:px-4"
        >
          <span className="flex flex-col">
            <span className="text-[16px] font-semibold tracking-[-0.01em] desk:text-[14px]">{d.installHelp}</span>
            <span className="text-[13px] text-fg-3 desk:hidden">{d.installHelpSub}</span>
          </span>
          <NavArrowDown width={20} height={20} aria-hidden="true" className={cn("shrink-0 transition-transform duration-300 ease-[var(--ease)]", help && "rotate-180")} />
        </button>
        {help && (
          <CardBox as="div" className="rise mt-3 divide-y divide-line/60">
            <div id="install-help" className="contents">
              {notes.map(({ title, body, Icon }) => (
                <div key={title} className="flex gap-4 p-5">
                  <Icon width={20} height={20} className="mt-0.5 shrink-0 text-fg-2" aria-hidden="true" />
                  <div>
                    <p className="text-[15px] font-semibold">{title}</p>
                    <p className="mt-1.5 max-w-[70ch] text-[14px] leading-relaxed text-fg-2">{body}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardBox>
        )}
      </section>
    </div>
  );
}
