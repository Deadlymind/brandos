import { ToolError } from "./errors";

export const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
function luminance(c: string) {
  return rgb(c).reduce((a, b, i) => {
    const v = b / 255;
    return (
      a +
      [0.2126, 0.7152, 0.0722][i] *
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
export function ratio(a: string, b: string) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function contrast(c: string) {
  return ratio(c, "#000000") >= ratio(c, "#ffffff") ? "#000000" : "#ffffff";
}
export function hex(input: string) {
  const s = input.trim().replace(/^#/, "").toLowerCase();
  if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/.test(s)) return null;
  return "#" + (s.length === 3 ? [...s].map((c) => c + c).join("") : s);
}
export function palette(data: Uint8ClampedArray) {
  const buckets = new Map<number, number[]>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 110) continue;
    const key =
      (data[i] >> 5) * 64 + (data[i + 1] >> 5) * 8 + (data[i + 2] >> 5);
    const bin = buckets.get(key) || [0, 0, 0, 0];
    bin[3]++;
    for (let j = 0; j < 3; j++) bin[j] += data[i + j];
    buckets.set(key, bin);
  }
  const colors: number[][] = [];
  for (const bin of [...buckets.values()].sort((a, b) => b[3] - a[3])) {
    const c = bin.slice(0, 3).map((n) => Math.round(n / bin[3]));
    if (colors.every((x) => Math.hypot(...x.map((n, i) => n - c[i])) > 60))
      colors.push(c);
    if (colors.length === 5) break;
  }
  if (!colors.length)
    throw new ToolError("No visible colours. Choose a different image.");
  if (colors[0].every((n) => n > 230) && colors.length > 1)
    colors.push(colors.shift()!);
  // Reject near duplicates when tinting a near-white or near-black mark.
  for (const f of [0.45, 0.82, 0.22, 0.65, 1]) {
    for (const v of [255, 0]) {
      if (colors.length === 5) break;
      const shade = colors[0].map((x) => Math.round(x + (v - x) * f));
      if (
        colors.every((c) => Math.hypot(...c.map((n, i) => n - shade[i])) > 30)
      )
        colors.push(shade);
    }
  }
  // Assign the brightest and darkest supporting tones to Light and Ink.
  const other = colors.slice(1).sort((a, b) => brightness(a) - brightness(b));
  function brightness(c: number[]) {
    return c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  }
  colors.splice(1, 4, other[1], other[3], other[0], other[2]);
  return colors.map(
    (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""),
  );
}
