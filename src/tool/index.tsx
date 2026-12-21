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
  Tabs,
} from "./ui";
import { hex } from "./colour";
import {
  starter,
  fonts,
  roles,
  sets,
  custom,
  sheets,
  parseProject,
  projectText,
  paletteExport,
  swapPrimary,
  type Project,
} from "./model";
import {
  dataURL,
  loadFace,
  restore,
  sampleColors,
  type Session,
} from "./assets";
import { paint } from "./paint";
const draftKey = "brandos.draft.v1";
const fontFiles = ".ttf,.otf,.woff,.woff2";
function Swatch({
  color,
  index,
  update,
  promote,
}: {
  color: string;
  index: number;
  update: (v: string) => void;
  promote: () => void;
}) {
  const [draft, change] = useState<string | null>(null);
  const value = draft ?? color;
  const role = roles[index];
  function apply() {
    const next = hex(value);
    change(null);
    if (next && next !== color) update(next);
  }
  return (
    <div className="brand-color">
      <input
        type="color"
        aria-label={"Swatch " + (index + 1)}
        value={color}
        onChange={(e) => {
          change(null);
          update(e.target.value);
        }}
      />
      <Field label={role}>
        <input
          aria-label={role}
          className="field"
          dir="ltr"
          maxLength={7}
          value={value}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key === "Escape") change(null);
          }}
          onBlur={apply}
          aria-invalid={!hex(value)}
        />
        {!hex(value) && <small role="alert">Use #RGB or #RRGGBB</small>}
      </Field>
      <button
        className="btn"
        type="button"
        disabled={!index}
        aria-label={"Make " + role + " primary"}
        onClick={promote}
      >
        {index ? "Swap ↑" : "Main"}
      </button>
    </div>
  );
}

export default function Brand() {
  const [session, setSession] = useState<Session>({ project: starter });
  const [tab, select] = useState(sheets[0]),
    [error, tell] = useState(""),
    [busy, work] = useState(false),
    [zoomed, zoom] = useState(false);
  const [status, setStatus] = useState("");
  const c = useRef<HTMLCanvasElement>(null);
  const { project: s, image: logo = null } = session;
  const undo = useRef<Session[]>([]),
    redo = useRef<Session[]>([]);
  const revision = useRef(0);
  function commit(next: Session) {
    revision.current++;
    undo.current = [...undo.current.slice(-19), session];
    redo.current = [];
    setSession(next);
    tell("");
  }
  function edit(patch: Partial<Project>) {
    commit({ ...session, project: { ...s, ...patch } });
  }
  function history(back: boolean) {
    const [from, to] = back
      ? [undo.current, redo.current]
      : [redo.current, undo.current];
    const next = from.pop();
    if (next) {
      revision.current++;
      to.push(session);
      setSession(next);
      tell("");
    }
  }
  useEffect(() => {
    const id = revision.current;
    let live = true;
    try {
      const text = localStorage.getItem(draftKey);
      if (text)
        void restore(parseProject(text))
          .then((next) => {
            if (live && revision.current === id) {
              setSession(next);
              setStatus("Draft restored");
            }
          })
          .catch(() => {
            if (live) tell("Could not restore this draft.");
          });
    } catch {
      setStatus("Draft unavailable");
    }
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!revision.current) return;
    const persist = () => {
      try {
        if (s === starter) {
          localStorage.removeItem(draftKey);
          setStatus("");
        } else {
          localStorage.setItem(draftKey, projectText(s));
          setStatus("Draft saved on this device");
        }
      } catch {
        setStatus("Draft unavailable. Save a project file.");
      }
    };
    const timer = setTimeout(persist, 250);
    window.addEventListener("pagehide", persist);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
    };
  }, [s]);
  useEffect(() => {
    const face = session.fontFace;
    if (face) document.fonts.add(face);
    let live = true;
    function render() {
      if (live && c.current)
        paint(c.current, s, logo, sheets.indexOf(tab), face?.family);
    }
    render();
    void document.fonts.ready.then(render);
    return () => {
      live = false;
      if (face) document.fonts.delete(face);
    };
  }, [s, logo, session.fontFace, tab]);
  async function book() {
    work(true);
    tell("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      doc.setTitle(s.brand + " • Brand guidelines");
      await document.fonts.ready;
      for (let i = 0; i < sheets.length; i++) {
        const el = document.createElement("canvas");
        paint(el, s, logo, i, session.fontFace?.family);
        const art = await doc.embedPng(el.toDataURL());
        doc
          .addPage([900, 636])
          .drawImage(art, { x: 0, y: 0, width: 900, height: 636 });
      }
      save(
        await doc.save({ useObjectStreams: false }),
        "brand-guidelines.pdf",
        "application/pdf",
      );
    } catch (e) {
      tell(describe(e));
    } finally {
      work(false);
    }
  }

  async function open(file: File) {
    const id = ++revision.current;
    try {
      let next: Session;
      if (/\.json$/i.test(file.name) || file.type === "application/json") {
        if (file.size > 16e6)
          throw Error("Choose a valid BrandOS project file.");
        next = await restore(parseProject(await file.text()));
      } else if (/\.(ttf|otf|woff2?)$/i.test(file.name)) {
        if (file.size > 4e6)
          throw Error("Use a TTF, OTF, WOFF or WOFF2 file under 4 MB.");
        const face = {
          name: file.name.slice(0, 70),
          data: (await dataURL(file)).split(",")[1],
        };
        next = {
          ...session,
          project: { ...s, font: custom, face },
          fontFace: await loadFace(face),
        };
      } else {
        const image = await imageFile(file, 1200);
        const colors = sampleColors(image);
        next = {
          ...session,
          image,
          project: {
            ...s,
            colors,
            logo: image.toDataURL(),
            brand:
              s.brand === starter.brand
                ? file.name.replace(/\.[^.]*$/, "").slice(0, 36)
                : s.brand,
            notes:
              s.notes === starter.notes
                ? "Keep the original proportions and leave clear space around the logo."
                : s.notes,
            tagline: s.tagline === starter.tagline ? "" : s.tagline,
          },
        };
      }
      if (id === revision.current) {
        commit(next);
        select(sheets[0]);
      }
    } catch (e) {
      if (id === revision.current) tell(describe(e));
    }
  }
  async function pagePNG() {
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      paint(canvas, s, logo, sheets.indexOf(tab), session.fontFace?.family);
      canvas.toBlob((blob) =>
        blob
          ? save(blob, "brand-" + tab + ".png")
          : tell("Could not create the PNG."),
      );
    } catch (e) {
      tell(describe(e));
    }
  }
  const typeOptions = (
    <>
      {fonts.map((f) => (
        <option key={f} value={f}>
          {f}
        </option>
      ))}
      {s.face && <option translate="no" value={custom}>{s.face.name}</option>}
    </>
  );
  return (
    <Work
      title="Visual identity"
      subtitle="Build a four-page brand guide around your logo."
      actions={
        <>
          <UploadFile label="Open logo" onFile={open} accept={images} />
          <Save onClick={book} disabled={busy}>
            Download PDF
          </Save>
        </>
      }
      reset={() => {
        commit({ project: starter });
        zoom(false);
        select("Identity");
        tell("");
      }}
      error={error}
      onFile={open}
    >
      <div className="bench-grid">
        <div className="stack panel">
          <div className="row bench-space">
            <Tabs active={tab} choose={select} items={sheets} />
            <button
              type="button"
              className="btn"
              aria-pressed={zoomed}
              onClick={() => zoom(!zoomed)}
            >
              Zoom
            </button>
          </div>
          <div
            className="bench-stage"
            data-zoomed={zoomed}
            tabIndex={zoomed ? 0 : undefined}
          >
            <canvas
              width={1800}
              height={1272}
              ref={c}
              aria-label="Brand guidelines preview"
            />
          </div>
          <div className="row">
            <button
              type="button"
              className="btn"
              disabled={!undo.current.length}
              onClick={() => history(true)}
            >
              Undo
            </button>
            <button
              type="button"
              className="btn"
              disabled={!redo.current.length}
              onClick={() => history(false)}
            >
              Redo
            </button>
            <button type="button" className="btn" onClick={pagePNG}>
              Save page as PNG
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                save(paletteExport(s, true), "palette.css", "text/css")
              }
            >
              Export CSS
            </button>
            <button
              type="button"
              className="btn"
              onClick={() =>
                save(
                  paletteExport(s, false),
                  "palette.json",
                  "application/json",
                )
              }
            >
              Palette JSON
            </button>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={() =>
                save(projectText(s), "brand-project.json", "application/json")
              }
            >
              Save project
            </button>
            <UploadFile
              label="Open project"
              accept=".json,application/json"
              onFile={open}
            />
            <span className="muted" role="status">
              {status}
            </span>
          </div>
          <p className="muted">
            Drag a logo here to sample colours and generate supporting shades.
          </p>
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
              {typeOptions}
            </select>
          </Field>
          <Field label="Display weight">
            <select
              className="field"
              value={s.weight}
              onChange={(e) => edit({ weight: Number(e.target.value) })}
            >
              {[400, 500, 600, 700, 800].map((w) => (
                <option key={w}>{w}</option>
              ))}
            </select>
          </Field>
          <Field label="Body typeface">
            <select
              className="field"
              value={s.body}
              onChange={(e) => edit({ body: e.target.value })}
            >
              {typeOptions}
            </select>
          </Field>
          <UploadFile label="Upload font" accept={fontFiles} onFile={open} />
          <small className="muted">
            TTF, OTF, WOFF or WOFF2 up to 4 MB. Project files include the font.
          </small>
          {s.face && (
            <button
              type="button"
              className="btn"
              onClick={() =>
                commit({
                  image: session.image,
                  project: {
                    ...s,
                    face: null,
                    font: s.font === custom ? starter.font : s.font,
                    body: s.body === custom ? starter.body : s.body,
                  },
                })
              }
            >
              Remove font
            </button>
          )}
          <hr />
          <div className="row bench-space">
            <h2>Palette</h2>
            <button
              type="button"
              className="btn"
              onClick={() =>
                edit({
                  colors:
                    sets[
                      (sets.findIndex((a) => a.join() === s.colors.join()) +
                        1) %
                        sets.length
                    ],
                })
              }
            >
              Next preset
            </button>
          </div>
          <div className="stack brand-palette">
            {s.colors.map((color, i) => (
              <Swatch
                key={roles[i]}
                color={color}
                index={i}
                update={(v) =>
                  edit({
                    colors: s.colors.map((old, j) => (j === i ? v : old)),
                  })
                }
                promote={() => edit({ colors: swapPrimary(s.colors, i) })}
              />
            ))}
          </div>
          {logo && (
            <button
              type="button"
              className="btn"
              onClick={() => edit({ colors: sampleColors(logo) })}
            >
              Resample logo
            </button>
          )}
          <Field label="Logo usage">
            <textarea
              className="field"
              rows={5}
              maxLength={200}
              value={s.notes}
              onFocus={() => select("Usage & type")}
              onChange={(e) => edit({ notes: e.target.value })}
            />
          </Field>
          {logo && (
            <button
              type="button"
              className="btn"
              onClick={() =>
                commit({
                  project: { ...s, logo: null },
                  fontFace: session.fontFace,
                })
              }
            >
              Use sample symbol
            </button>
          )}
        </aside>
      </div>
    </Work>
  );
}
