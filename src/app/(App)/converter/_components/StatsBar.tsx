"use client";

import { useAppSelector } from "@/store/hooks";
import { formatBytes, formatDuration } from "@/lib/utils";
import { useT } from "@/hooks/useT";
import { useHydrated } from "@/hooks/useHydrated";
import { DEFAULT_OPTIONS } from "@/lib/schemas/convert.schema";
import { estimateBytes, outputDuration } from "../_utils/helpers";

/**
 * Ringkasan antrean: total durasi · perkiraan ukuran (jumlah/selesai sudah tampil di kartu antrean).
 * Ukuran = hasil nyata untuk yang selesai, perkiraan dari setelan untuk sisanya.
 */
export default function StatsBar() {
  const { t } = useT();
  const s = t.converter.stats;
  const hydrated = useHydrated();
  const items = useAppSelector((st) => st.converter.items);
  const stored = useAppSelector((st) => st.converter.options);
  const options = hydrated ? stored : DEFAULT_OPTIONS;

  let seconds = 0;
  let bytes = 0;
  for (const i of items) {
    const o = i.options ?? options;
    const dur = i.result?.duration ?? outputDuration(o, i.duration) ?? 0;
    seconds += dur;
    bytes += i.result?.size ?? estimateBytes(o, dur);
  }
  // Antrean kosong → "0:00" dan "—" tidak memberi informasi apa pun
  if (!items.length) return null;

  // Jumlah lagu & selesai sudah ada di tab filter + progres batch antrean → di sini hanya yang tidak ada di tempat lain
  const cells = [
    { label: s.duration, value: seconds ? formatDuration(seconds) : "0:00" },
    { label: s.size, value: bytes ? `≈ ${formatBytes(bytes)}` : "—" },
  ];

  return (
    <dl className="rise grid grid-cols-2 overflow-hidden rounded-l border border-line/60 bg-surface [animation-delay:40ms]">
      {cells.map((c, i) => (
        <div
          key={c.label}
          className={
            "flex flex-col gap-1 px-5 py-4 " +
            (i === 1 ? "border-l border-line/60" : "")
          }
        >
          <dt className="caps text-[10.5px] text-fg-3">{c.label}</dt>
          <dd className="font-display text-[22px] font-bold tabular-nums tracking-[-0.02em] text-fg">{c.value}</dd>
        </div>
      ))}
    </dl>
  );
}
