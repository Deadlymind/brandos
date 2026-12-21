"use client";
import { useState, useRef, useEffect } from "react";
import {
  Work,
  Save,
  save,
  images,
  imageFile,
  UploadFile,
  Field,
  describe,
  png,
  Tabs,
} from "./ui";
import { contrast, palette, rgb } from "./colour";
const sets = [
  ["#ad3d2b", "#f49a65", "#f5e8ce", "#313832", "#aaba96"],
  ["#183f38", "#d4f46f", "#e6ede0", "#314842", "#30ae82"],
  ["#3b32a1", "#d5c6f8", "#f8d151", "#1b1d36", "#ec749f"],
];
const starter = {
  brand: "Solera",
  tagline: "Objects for slow mornings.",
  notes:
    "Give the symbol one full petal of space. Use the full wordmark on light backgrounds. Keep the original proportions and avoid outlines.",
  font: "Georgia",
  colors: sets[0],
};
const fonts = [
  "Georgia",
  "Space Grotesk Variable",
  "DM Sans Variable",
  "Arial",
  "Courier New",
];
type Identity = typeof starter;
function paint(
  c: HTMLCanvasElement,
  s: Identity,
  logo: HTMLCanvasElement | null,
  sheet: number,
) {
  c.width = 1800;
  c.height = 1272;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  const { colors: v, brand: name, tagline, notes, font } = s,
    fg = contrast(v[0]);
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  function draw(
    content: string,
    x: number,
    y: number,
    size: number,
    colour: string,
    max = 800,
    family = "DM Sans Variable",
    weight = 500,
  ) {
    g.fillStyle = colour;
    g.font = weight + " " + size + 'px "' + family + '", sans-serif';
    g.fillText(content, x, y, max);
  }
  function symbol(cx: number, cy: number, size: number, col: string) {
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
  draw(name, 34, 39, 20, "#171719", 380, font, 700);
  draw(
    "IDENTITY GUIDELINES     /     0" + (sheet + 1),
    662,
    38,
    12,
    "#363530",
    204,
    "Courier New",
    700,
  );
  if (!sheet) {
    rect(30, 65, 840, 298, v[0]);
    symbol(191, 214, 201, v[2]);
    draw(name, 343, 218, 88, fg, 476, font, 650);
    draw(tagline, 349, 273, 21, fg, 460);
    draw(
      "01    BRAND PALETTE",
      32,
      405,
      13,
      "#303030",
      290,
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
      draw(
        ["Primary", "Accent", "Light", "Ink", "Support"][i],
        x + 2,
        577,
        15,
        "#292929",
        153,
        "DM Sans Variable",
        700,
      );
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
  } else {
    rect(30, 64, 405, 182, "#f0eae0");
    rect(447, 64, 423, 182, "#171c25");
    symbol(232, 154, 135, v[0]);
    symbol(657, 154, 135, v[2]);
    draw("02    LOGO USAGE", 31, 286, 13, "#303030", 600, "Courier New", 700);
    let line = "",
      y = 320;
    g.font = '500 18px "DM Sans Variable"';
    for (const ch of notes) {
      if (g.measureText(line + ch).width > 812 || ch === "\n") {
        draw(line, 32, y, 18, "#303030");
        y += 23;
        line = "";
      }
      if (ch !== "\n") line += ch;
    }
    draw(line, 32, y, 18, "#303030");
    rect(32, 432, 836, 1, "#bcb9b2");
    draw("03    TYPOGRAPHY", 32, 469, 13, "#303030", 600, "Courier New", 700);
    draw("Aa", 31, 586, 118, v[0], 209, font, 700);
    draw(font, 256, 512, 25, "#242424", 570, font, 700);
    draw("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 256, 553, 24, "#242424", 580, font);
    draw(
      "abcdefghijklmnopqrstuvwxyz 0123456789",
      256,
      587,
      23,
      "#242424",
      580,
      font,
    );
  }
}
export default function Brand() {
  const [s, set] = useState(starter),
    [logo, put] = useState<HTMLCanvasElement | null>(null),
    [tab, select] = useState("Identity"),
    [error, tell] = useState(""),
    [busy, work] = useState(false);
  const c = useRef<HTMLCanvasElement>(null);
  const edit = (patch: Partial<Identity>) => set((p) => ({ ...p, ...patch }));
  useEffect(() => {
    let live = true;
    function render() {
      if (live && c.current)
        paint(c.current, s, logo, tab === "Identity" ? 0 : 1);
    }
    render();
    void document.fonts.ready.then(render);
    return () => {
      live = false;
    };
  }, [s, logo, tab]);
  async function open(file: File) {
    try {
      const img = await imageFile(file, 1200);
      const colors = palette(
        img.getContext("2d")!.getImageData(0, 0, img.width, img.height).data,
      );
      put(img);
      edit({ colors, brand: file.name.replace(/\.[^.]*$/, "").slice(0, 36) });
      tell("");
    } catch (e) {
      tell(describe(e));
    }
  }
  async function book() {
    work(true);
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      doc.setTitle(s.brand + " • Brand guidelines");
      await document.fonts.ready;
      for (let i = 0; i < 2; i++) {
        const el = document.createElement("canvas");
        paint(el, s, logo, i);
        const art = await doc.embedPng(el.toDataURL());
        doc
          .addPage([900, 636])
          .drawImage(art, { x: 0, y: 0, width: 900, height: 636 });
      }
      save(await doc.save(), "brand-guidelines.pdf", "application/pdf");
    } catch (e) {
      tell(describe(e));
    } finally {
      work(false);
    }
  }
  return (
    <Work
      title="Visual identity"
      subtitle="Build a two-page brand guide around your logo."
      actions={
        <>
          <UploadFile label="Open logo" onFile={open} accept={images} />
          <Save onClick={book} disabled={busy}>
            Download PDF
          </Save>
        </>
      }
      reset={() => {
        set(starter);
        put(null);
        select("Identity");
        tell("");
      }}
      error={error}
      onFile={open}
    >
      <div className="bench-grid">
        <div className="stack panel">
          <div className="row bench-space">
            <Tabs
              active={tab}
              choose={select}
              items={["Identity", "Usage & type"]}
            />
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (c.current) png(c.current, "brand-" + tab);
              }}
            >
              Save page as PNG
            </button>
          </div>
          <div className="bench-stage">
            <canvas ref={c} aria-label="Brand guidelines preview" />
          </div>
          <div className="row bench-space">
            <p className="muted">
              Drag a logo here to sample colours and generate supporting shades.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() =>
                save(
                  ":root {\n" +
                    s.colors
                      .map(
                        (color, i) =>
                          "  --brand-" +
                          ["primary", "accent", "light", "ink", "support"][i] +
                          ": " +
                          color +
                          ";",
                      )
                      .join("\n") +
                    "\n}",
                  "palette.css",
                  "text/css",
                )
              }
            >
              Export CSS
            </button>
          </div>
        </div>
        <aside className="panel stack bench-tools">
          <span className="eyebrow">Brand details</span>
          <Field label="Brand name">
            <input
              className="field"
              maxLength={36}
              value={s.brand}
              onChange={(e) => edit({ brand: e.target.value })}
            />
          </Field>
          <Field label="Tagline">
            <input
              className="field"
              value={s.tagline}
              maxLength={66}
              onChange={(e) => edit({ tagline: e.target.value })}
            />
          </Field>
          <Field label="Display typeface">
            <select
              className="field"
              value={s.font}
              onChange={(e) => edit({ font: e.target.value })}
            >
              {fonts.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </Field>
          <hr />
          <div className="row bench-space">
            <h2>Palette</h2>
            <button
              type="button"
              className="btn"
              onClick={() =>
                edit({
                  colors: sets[(sets.indexOf(s.colors) + 1) % sets.length],
                })
              }
            >
              Next preset
            </button>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5,1fr)",
              gap: 5,
            }}
          >
            {s.colors.map((color, i) => (
              <label
                key={i}
                style={{
                  cursor: "pointer",
                  borderRadius: 8,
                  background: color,
                  overflow: "hidden",
                  height: 60,
                  border: "1px solid var(--line)",
                }}
              >
                <input
                  type="color"
                  style={{ opacity: 0, width: "100%", height: "100%" }}
                  aria-label={"Swatch " + (i + 1)}
                  value={color}
                  onChange={(e) =>
                    edit({
                      colors: s.colors.map((c, j) =>
                        j === i ? e.target.value : c,
                      ),
                    })
                  }
                />
              </label>
            ))}
          </div>
          <Field label="Logo usage">
            <textarea
              className="field"
              rows={5}
              maxLength={200}
              value={s.notes}
              onFocus={() => select("Usage & type")}
              onChange={(e) =>
                edit({ notes: e.target.value.replace(/\s+/g, " ") })
              }
            />
          </Field>
          {logo && (
            <button type="button" className="btn" onClick={() => put(null)}>
              Use sample symbol
            </button>
          )}
        </aside>
      </div>
    </Work>
  );
}
