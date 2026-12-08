import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import Url from "@/Url/Url";

// Gambar preview link (Discord / WhatsApp / TikTok / X) — dibuat saat build, gaya "Studio Kertas" (tokens.css / DESIGN.md)

export const alt = "ARRR Studio Converter — YouTube ke Roblox Audio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const C = { amber: "#f9c265", ink: "#1f1f1f", ink2: "#4a3a1c", cream: "#fef5e6" };

/** TTF dari Google Fonts (tanpa User-Agent browser → format truetype); gagal = font bawaan */
async function gfont(name: string, query: string, weight: 500 | 600, style: "normal" | "italic" = "normal") {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${query}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? { name, data: await (await fetch(url)).arrayBuffer(), weight, style } : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const [logo, hero, body, bold, serif] = await Promise.all([
    readFile(join(process.cwd(), "src/app/icon.png")),
    readFile(join(process.cwd(), "src/app/og-hero.png")),
    gfont("Hanken Grotesk", "Hanken+Grotesk:wght@500", 500),
    gfont("Hanken Grotesk", "Hanken+Grotesk:wght@600", 600),
    gfont("Fraunces", "Fraunces:ital,wght@1,500", 500, "italic"),
  ]);
  const png = (b: Buffer) => `data:image/png;base64,${b.toString("base64")}`;
  const fonts = [body, bold, serif].filter((f) => f !== null);
  const sans = body ? "Hanken Grotesk" : undefined;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: C.amber, color: C.ink, fontFamily: sans, position: "relative" }}>
        {/* Kelopak krem di tepi (dekor referensi) */}
        <div style={{ position: "absolute", right: -70, top: -70, width: 220, height: 220, borderRadius: 110, background: "#fbd593", display: "flex" }} />
        <div style={{ position: "absolute", left: -60, bottom: -80, width: 200, height: 200, borderRadius: 100, background: "#fbd593", display: "flex" }} />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "60px 0 56px 72px", width: 660 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={png(logo)} width={56} height={56} alt="" />
            <div style={{ display: "flex", fontSize: 20, fontWeight: 600, letterSpacing: 4 }}>
              ARRR STUDIO<span style={{ color: C.ink2, marginLeft: 10, fontWeight: 500 }}>CONVERTER</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 80, fontWeight: 500, lineHeight: 1.08, letterSpacing: -3 }}>Ubah Lagu Jadi</div>
            <div style={{ display: "flex", alignItems: "center", marginTop: 10, fontSize: 80, fontWeight: 500, letterSpacing: -3 }}>
              <div
                style={{
                  display: "flex",
                  padding: "0 22px 8px",
                  borderRadius: 999,
                  background: C.ink,
                  color: C.amber,
                  fontFamily: serif ? "Fraunces" : undefined,
                  fontStyle: "italic",
                  letterSpacing: -1,
                }}
              >
                Audio
              </div>
              <span style={{ marginLeft: 20 }}>Roblox</span>
            </div>
            <div style={{ display: "flex", marginTop: 26, fontSize: 26, lineHeight: 1.4, color: C.ink2, maxWidth: 540 }}>
              Tempel link, atur tempo & nada, kirim ke Roblox.
            </div>
          </div>

          <div style={{ display: "flex", fontSize: 20, fontWeight: 600 }}>{new URL(Url.site).host}</div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", flex: 1, paddingRight: 40 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={png(hero)} width={520} height={421} alt="" />
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
