"use client";

import { useAppSelector } from "@/store/hooks";
import { useHydrated } from "@/hooks/useHydrated";
import { DEFAULT_OPTIONS } from "@/lib/schemas/convert.schema";
import { estimateBytes, outputDuration } from "../_utils/helpers";

/**
 * Total antrean: durasi & perkiraan ukuran — dulu dua kotak angka di atas halaman,
 * kini satu baris teks di kartu Antrean (satu fakta tampil sekali, dekat lagunya).
 * Ukuran = hasil nyata untuk yang selesai, perkiraan dari setelan untuk sisanya.
 */
export function useQueueTotals() {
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
  return { count: items.length, seconds, bytes };
}
