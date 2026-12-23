import { rtl, t } from "@/i18n";
import { contrast, ratio, rgb } from "./colour";
import { custom, roles, type Project } from "./model";

// Glyph specimens use the script of the guide. Font names and RGB/hex
// values, in contrast, must stay as entered.
const specimens: Record<string, [string, string, string]> = {
  fr: ["Aa", "Aa Bb Cc", "abcdefghijklmnopqrstuvwxyz àçéèêœù"],
  es: ["Aa", "Aa Bb Cc", "abcdefghijklmnñopqrstuvwxyz áéíóúü"],
  de: ["Aa", "Aa Bb Cc", "abcdefghijklmnopqrstuvwxyz äöüß"],
  it: ["Aa", "Aa Bb Cc", "abcdefghilmnopqrstuvz àèéìòù"],
  pt: ["Aa", "Aa Bb Cc", "abcdefghijklmnopqrstuvwxyz ãçêõ"],
  nl: ["Aa", "Aa Bb Cc", "abcdefghijklmnopqrstuvwxyz ijëï"],
  ar: ["أب", "أب جد هوز", "ابتثجحخدذرزسشصضطظعغفقكلمنهوي"],
  ur: ["اب", "اب پ ت ٹ", "ابپتٹثجچحخدڈذرڑزژسشصضطظعغفقکگلمنوہی"],
  hi: ["अआ", "अ आ इ ई", "अआइईउऊएऐओऔ कखगघचछजझटठडढतथदधनपफबभम"],
  bn: ["অআ", "অ আ ই ঈ", "অআইঈউঊএঐওঔ কখগঘচছজঝটঠডঢতথদধনপফবভম"],
  ru: ["Аа", "Аа Бб Вв", "абвгдеёжзийклмнопрстуфхцчшщъыьэюя"],
  uk: ["Аа", "Аа Бб Вв", "абвгґдеєжзиіїйклмнопрстуфхцчшщьюя"],
  ja: ["あア", "あいう アイウ", "あいうえお かきくけこ アイウエオ 漢字"],
  ko: ["가나", "가 나 다", "가나다라마바사아자차카타파하"],
  zh: ["汉字", "天地人", "天地玄黄 宇宙洪荒 日月盈昃 辰宿列张"],
  tr: ["Aa", "Aa Bb Cc", "abcçdefgğhıijklmnoöprsştuüvyz"],
  pl: ["Aa", "Aa Ąą Bb", "aąbcćdeęfghijklłmnńoóprsśtuwyzźż"],
  vi: ["Aa", "Aa Ăă Ââ", "aăâbcdđeêghiklmnoôơpqrstuưvxy"],
};

// Capture one language for the entire export, including asynchronous PDF pages.
export function guideText(lang: string) {
  const heading = (key: string) => t(key).toLocaleUpperCase(lang);
  const [pair, letters, alphabet] = specimens[lang] ?? [
    "Aa",
    "Aa Bb Cc",
    "abcdefghijklmnopqrstuvwxyz",
  ];
  return {
    lang,
    rtl: rtl(),
    title: t("Brand guidelines"),
    header: heading("Identity guidelines"),
    palette: heading("Brand palette"),
    usage: heading("Logo usage"),
    typography: heading("Typography"),
    display: heading("Display"),
    body: heading("Body"),
    customFont: t("Custom font"),
    pairs: heading("Colour pairs"),
    threshold: t("Normal text AA / 4.5:1 or higher"),
    black: t("Black"),
    white: t("White"),
    pass: t("Pass"),
    fail: t("Fail"),
    applications: heading("Applications"),
    social: heading("Social post"),
    card: heading("Business card"),
    roles: roles.map((role) => t(role)),
    pair,
    letters,
    alphabet,
  };
}

export async function guideFonts(
  project: Project,
  copy: ReturnType<typeof guideText>,
) {
  const text = [
    copy.header,
    project.brand,
    project.tagline,
    project.notes,
  ].join(" ");
  // Canvas does not always trigger a download before document.fonts.ready.
  await Promise.allSettled([
    document.fonts.load('500 18px "Loadout Script"', text),
    document.fonts.load('700 15px "DM Sans Variable"', copy.roles.join(" ")),
    document.fonts.load('500 21px "DM Sans Variable"', project.tagline || "Aa"),
  ]);
  await document.fonts.ready;
}

export function paint(
  c: HTMLCanvasElement,
  s: Project,
  logo: HTMLCanvasElement | null,
  sheet: number,
  copy: ReturnType<typeof guideText>,
  face?: string,
) {
  c.lang = copy.lang;
  c.width = 1800;
  c.height = 1272;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  const mirror = copy.rtl;
  g.textAlign = mirror ? "right" : "left";
  const { colors: v, brand: name, tagline, notes, font } = s,
    fg = contrast(v[0]);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(mirror ? 900 - x - w : x, y, w, h);
  };
  function draw(
    content: string,
    x: number,
    y: number,
    size: number,
    colour: string,
    max = 800,
    family = s.body,
    weight = 500,
  ) {
    g.fillStyle = colour;
    const fallback = /Georgia|Times/.test(family)
      ? "serif"
      : family === "Courier New"
        ? "monospace"
        : "sans-serif";
    const chosen = family === custom ? face : family;
    const type = (n: number) =>
      weight + " " + n + 'px "' + chosen + '", "Loadout Script", ' + fallback;
    const first = content.match(/\p{Letter}/u)?.[0];
    g.direction = first && /[\p{Script=Arabic}\p{Script=Hebrew}]/u.test(first)
      ? "rtl"
      : "ltr";
    g.font = type(size);
    const width = g.measureText(content).width;
    if (width > max)
      g.font = type(Math.max(12, Math.floor((size * max) / width)));
    g.fillText(content, mirror ? 900 - x : x, y, max);
  }
  function symbol(x: number, cy: number, size: number, col: string) {
    const cx = mirror ? 900 - x : x;
    if (logo) {
      const k = size / Math.max(logo.width, logo.height);
      g.drawImage(
        logo,
        cx - (logo.width * k) / 2,
        cy - (logo.height * k) / 2,
        logo.width * k,
        logo.height * k,
      );
      return;
    }
    g.save();
    g.translate(cx, cy);
    g.fillStyle = col;
    for (let i = 0; i < 12; i++) {
      g.rotate(Math.PI / 6);
      g.beginPath();
      g.ellipse(size * 0.29, 0, size * 0.21, size * 0.068, 0, 0, 2 * Math.PI);
      g.fill();
    }
    g.restore();
  }
  rect(0, 0, 900, 636, "#fffcf6");
  draw(name, 34, 39, 20, "#171719", 460, font, s.weight);
  g.save();
  g.textAlign = mirror ? "left" : "right";
  draw(
    copy.header + "     /     0" + (sheet + 1),
    866,
    38,
    12,
    "#363530",
    350,
    "Courier New",
    700,
  );
  g.restore();
  if (!sheet) {
    rect(30, 65, 840, 298, v[0]);
    if (logo) rect(74, 97, 234, 234, contrast(v[0]));
    symbol(191, 214, 201, ratio(v[0], v[2]) >= 3 ? v[2] : fg);
    draw(name, 343, 218, 88, fg, 476, font, s.weight);
    draw(tagline, 349, 273, 21, fg, 460);
    draw(
      "01    " + copy.palette,
      32,
      405,
      13,
      "#303030",
      820,
      "Courier New",
      700,
    );
    v.forEach((c, i) => {
      const x = 30 + i * 168;
      rect(x, 425, 168, 123, c);
      draw(
        c.toUpperCase(),
        x + 13,
        528,
        16,
        contrast(c),
        140,
        "Courier New",
        700,
      );
      draw(copy.roles[i], x + 2, 577, 15, "#292929", 153, "DM Sans Variable", 700);
      draw(
        "RGB  " + rgb(c).join("  "),
        x + 2,
        601,
        12,
        "#494949",
        156,
        "Courier New",
      );
    });
  } else if (sheet === 1) {
    rect(30, 64, 405, 182, "#f0eae0");
    rect(447, 64, 423, 182, "#171c25");
    symbol(232, 154, 135, ratio(v[0], "#f0eae0") >= 3 ? v[0] : "#171c25");
    symbol(657, 154, 135, ratio(v[2], "#171c25") >= 3 ? v[2] : "#f0eae0");
    draw("02    " + copy.usage, 31, 286, 13, "#303030", 820, "Courier New", 700);
    const label = (f: string) => (f === custom ? s.face?.name || copy.customFont : f);
    const graphemes = typeof Intl.Segmenter === "function"
      ? new Intl.Segmenter(copy.lang, { granularity: "grapheme" })
      : null;
    const paragraph = (size: number, content = notes) => {
      g.font =
        "500 " +
        size +
        'px "' +
        (s.body === custom ? face : s.body) +
        '", "Loadout Script", sans-serif';
      const lines: string[] = [];
      for (const text of content.split("\n")) {
        let line = "";
        for (const token of text.split(/(\s+)/)) {
          if (line && g.measureText(line + token).width > 808) {
            lines.push(line.trimEnd());
            line = "";
          }
          if (g.measureText(token).width <= 808) {
            if (line || token.trim()) line += token;
            continue;
          }
          // Do not split conjuncts or combining accents in a long word.
          const pieces = graphemes
            ? Array.from(graphemes.segment(token), (part) => part.segment)
            : token;
          for (const ch of pieces) {
            if (g.measureText(line + ch).width > 808) {
              lines.push(line);
              line = "";
            }
            if (line || ch.trim()) line += ch;
          }
        }
        lines.push(line);
      }
      return lines;
    };
    let size = 18;
    let lines = paragraph(size);
    while (lines.length * size * 1.25 > 122 && size > 12)
      lines = paragraph(--size);
    if (lines.length > 8) lines = paragraph(size, notes.replace(/\s+/g, " "));
    if (lines.length > 8)
      lines.splice(7, lines.length - 7, lines.slice(7).join(" "));
    lines.forEach((line, i) =>
      draw(line, 32, 316 + i * size * 1.25, size, "#303030", 815),
    );
    rect(32, 446, 836, 1, "#bcb9b2");
    draw("03    " + copy.typography, 32, 475, 13, "#303030", 820, "Courier New", 700);
    draw(
      copy.display + "  /  " + label(font) + "  " + s.weight,
      32,
      513,
      14,
      "#404040",
      390,
      "Courier New",
    );
    draw(name || copy.letters, 31, 585, 58, "#171719", 390, font, s.weight);
    draw(
      copy.body + "  /  " + label(s.body),
      455,
      513,
      14,
      "#404040",
      409,
      "Courier New",
    );
    draw(tagline || copy.letters, 455, 551, 23, "#171719", 410);
    draw(copy.alphabet + " 0123456789", 455, 585, 20, "#171719", 410);
  } else if (sheet === 2) {
    const decimal = new Intl.NumberFormat(copy.lang, {
      numberingSystem: "latn",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    draw("04    " + copy.pairs, 32, 98, 14, "#303030", 396, "Courier New", 700);
    g.save();
    g.textAlign = mirror ? "left" : "right";
    draw(copy.threshold, 870, 98, 15, "#303030", 418);
    g.restore();
    v.forEach((color, i) => {
      const y = 130 + i * 92,
        text = contrast(color);
      rect(31, y, 409, 82, color);
      draw(copy.roles[i], 50, y + 50, 25, text, 210, font, s.weight);
      draw(color.toUpperCase(), 274, y + 49, 18, text, 150, "Courier New", 700);
      ["#000000", "#ffffff"].forEach((ink, j) => {
        const x = 452 + j * 212,
          r = ratio(color, ink);
        rect(x, y, 206, 82, color);
        draw(copy.pair, x + 14, y + 54, 34, ink, 62);
        const inkName = j ? copy.white : copy.black;
        const result = r >= 4.5 ? copy.pass : copy.fail;
        draw(inkName, x + 84, y + 22, 14, text, 112, "DM Sans Variable", 700);
        draw(
          result,
          x + 84,
          y + 43,
          14,
          text,
          112,
          "DM Sans Variable",
          700,
        );
        draw(
          decimal.format(Math.floor(r * 100) / 100) + ":1",
          x + 84,
          y + 66,
          15,
          text,
          110,
          "Courier New",
        );
      });
    });
  } else {
    draw("05    " + copy.applications, 32, 98, 14, "#303030", 820, "Courier New", 700);
    draw(copy.social, 31, 143, 13, "#303030", 436, "Courier New", 700);
    rect(31, 162, 436, 436, v[0]);
    if (logo) rect(154, 207, 190, 190, fg);
    symbol(249, 302, 170, fg);
    g.save();
    g.textAlign = "center";
    draw(name, 249, 480, 56, fg, 387, font, s.weight);
    draw(tagline, 249, 530, 22, fg, 392);
    g.restore();
    draw(copy.card, 497, 143, 13, "#303030", 373, "Courier New", 700);
    rect(497, 162, 373, 207, v[2]);
    draw(name, 517, 250, 44, contrast(v[2]), 326, font, s.weight);
    draw(tagline, 517, 291, 17, contrast(v[2]), 326);
    rect(497, 348, 373, 21, v[4]);
    rect(497, 391, 373, 207, v[3]);
    if (logo) rect(612, 419, 144, 144, contrast(v[3]));
    symbol(684, 491, 123, ratio(v[3], v[1]) >= 3 ? v[1] : contrast(v[3]));
    rect(497, 577, 373, 21, v[1]);
  }
}
