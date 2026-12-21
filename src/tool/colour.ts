export const rgb = (hex: string) =>
  [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export function contrast(c: string) {
  const l = rgb(c).reduce((a, b, i) => {
    const v = b / 255;
    return (
      a +
      [0.2126, 0.7152, 0.0722][i] *
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
  return l > 0.179 ? "#000000" : "#ffffff";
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
    throw Error("No visible colours. Choose a different image.");
  if (colors[0].every((n) => n > 230) && colors.length > 1)
    colors.push(colors.shift()!);
  const n = colors.length;
  while (colors.length < 5) {
    const i = colors.length,
      base = colors[0];
    const v = (i - n) % 2 ? 0 : 255,
      f = i - n >= 2 ? 0.82 : 0.45;
    colors.push(base.map((x) => Math.round(x + (v - x) * f)));
  }
  return colors.map(
    (c) => "#" + c.map((v) => v.toString(16).padStart(2, "0")).join(""),
  );
}
