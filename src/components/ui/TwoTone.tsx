/**
 * Judul dengan kata aksen "Studio Kertas": bagian kedua judul tampil serif miring di dalam pill (ciri referensi).
 * Titik potong: tanda baca pertama (", " ". " " — ") bila ada; selain itu separuh kata pertama (≥ 4 kata).
 * Judul pendek: 1 kata → seluruhnya pill; 2–3 kata → kata terakhir pill.
 * Bagian kedua yang panjang (> 3 kata) cukup serif miring tanpa pill supaya tidak jadi kapsul raksasa.
 */
export function splitTitle(title: string): [string, string] {
  const m = title.match(/^(.+?[,.—:])\s+(.+)$/);
  if (m && m[1].length >= 3) return [m[1], m[2]];
  const words = title.trim().split(/\s+/);
  if (words.length === 1) return ["", title];
  if (words.length < 4) return [words.slice(0, -1).join(" "), words[words.length - 1]];
  const cut = Math.ceil(words.length / 2);
  return [words.slice(0, cut).join(" "), words.slice(cut).join(" ")];
}

export default function TwoTone({ text, tone = "ink" }: { text: string; tone?: "ink" | "brand" }) {
  const [lead, rest] = splitTitle(text);
  if (!rest) return <>{lead}</>;
  const pill = rest.trim().split(/\s+/).length <= 3;
  return (
    <>
      {lead && <>{lead} </>}
      {pill ? (
        <span className="accent-word" data-tone={tone === "ink" ? "ink" : undefined}>
          {rest}
        </span>
      ) : (
        <span className="tone-2">{rest}</span>
      )}
    </>
  );
}
