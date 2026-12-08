# Studio Kertas — design.md (ARRR Studio Converter, 2026-12-09)

Diukur dari referensi landing e-learning amber/krem/tinta (screenshot 564×2360, mode Screenshot antislop-pixel).
Arah ini dipakai untuk SEMUA halaman web, HP, dan app desktop. Nama & konten milik ARRR Studio; referensi hanya bahasa visual.

## Warna (sampel referensi → token)
| Referensi | Hex | Token terang | Token gelap |
|---|---|---|---|
| Hero amber | #F9C265 | `--hero-bg` / `--brand` | `--hero-bg` #211C13 + busur `--hero-halo` amber |
| Krem section | #FEF5E6 | `--paper` | #1B1916 |
| Putih | #FFFFFF | `--surface` (kartu), `--bg` #FFFDF8 | #1F1D1A / #141311 |
| Tinta | #1F1F1F | `--accent` (tombol utama), `--ink-bg` | `--ink-bg` #0D0C0A, tombol utama = amber |
| Amber gelap (ikon ✓) | #B0802B | `--brand-deep` #8A5D0E (5.7:1) | amber #F9C265 |

Kontras semua pasangan teks dihitung (lihat komentar di tokens.css): fg 16:1, fg-2 ≥ 10:1, fg-3 ≥ 5.5:1, teks di amber pakai `--on-brand` / `--on-brand-2` (10.2 / 6.8:1).

## Tipografi
- Hanken Grotesk (judul medium 500–600, tracking −0.035/−0.04em; isi 15–16px, line-height 1.6–1.7).
- Fraunces italic = **kata aksen** di dalam pill bergaris (`.accent-word`, tone `ink` | `line` | `onbrand`). Satu kata aksen per judul.
- Plex Mono hanya untuk ID / angka teknis.
- Skala: H1 hero 42→80 · H2 seksi 32→56 · H3 kartu 18–19 · body 15–16 · meta 12.5–13.

## Bentuk & kedalaman
- Kartu: radius 10, `--elev-2`, tanpa garis di terang. Panel besar (hero/CTA/kartu tinta): radius 14–22.
- Tombol: pill, 1.5px border; `primary` (tinta/amber), `brand` (amber), `outline` (garis tinta, hover terisi). Ikon panah ↗ di CTA.
- Penanda: bulatan amber bergaris tinta 1.5px (langkah, ✓, titik meta).
- Dekorasi: kelopak empat (Petal), coretan (Squiggle/Curl), tiga garis sinar (Rays) — `components/shared/Doodles.tsx`, hemat, hanya di panel hero/CTA.

## Pola section (urutan referensi)
Hero amber + ilustrasi → baris angka bergaris amber → seksi krem ilustrasi+judul → fitur (kartu tinta lebar 2 + kartu putih) →
section tinta dengan kartu putih → "mudah mulai" + checklist ✓ → pita CTA amber → unduh app → footer tinta bersudut atas.

## Halaman app (aturan isi — user 2026-12-09: "makin user friendly, profesional, langsung paham")
- `PageHeader` = panel amber: eyebrow · judul dengan kata aksen · satu kalimat sub · aksi.
- Satu fokus utama per halaman; CTA utama selalu terlihat dengan state jelas (nonaktif + alasan / aktif / selesai).
- Alur bernomor (CardHeader `step`) bila ada urutan; opsi teknis dilipat (disclosure), bukan dipajang.
- Tidak ada info diulang; tidak ada kotak-di-dalam-kotak; empty state = ilustrasi/ikon + 1 kalimat + 1 tombol.
- Ilustrasi: `public/landing/ill/*.webp` (garis tinta, transparan). Di gelap selalu di atas `.ill-plate`.

## Gerak
Masuk `rise`/`reveal`, hover kartu naik 4px, tombol tekan turun 1px, ilustrasi hero melayang 7s. Hormati reduced-motion (global).
