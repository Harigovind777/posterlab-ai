/* Real Code 128 B barcode encoder for crisp Canvas2D rendering. */

const TABLE = (
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 " +
  "221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 " +
  "221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 " +
  "212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 " +
  "231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 " +
  "231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 " +
  "314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 " +
  "112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 " +
  "111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 " +
  "214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 " +
  "114131 311141 411131 211412 211214 211232 2331112"
)
  .split(" ")
  .map((s) => [...s].map(Number));

const START_B = 104;
const STOP = 106;

export function encode128B(rawText) {
  const safe = [...String(rawText || "POSTERLAB")]
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126 ? ch : "-";
    })
    .join("")
    .slice(0, 28) || "POSTERLAB";

  const vals = [...safe].map((ch) => ch.charCodeAt(0) - 32);
  const checksum = vals.reduce((sum, v, i) => sum + v * (i + 1), START_B) % 103;
  return [START_B, ...vals, checksum, STOP].flatMap((s) => TABLE[s]);
}

export function drawBarcode(ctx, text, x, y, width, height, color = "#111111") {
  const widths = encode128B(text);
  const total = widths.reduce((a, b) => a + b, 0);
  const unit = width / total;
  ctx.save();
  ctx.fillStyle = color;
  let cx = x;
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i] * unit;
    if (i % 2 === 0) {
      ctx.fillRect(cx, y, Math.max(w, 0.8), height);
    }
    cx += w;
  }
  ctx.restore();
}
