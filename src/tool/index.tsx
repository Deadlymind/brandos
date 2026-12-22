"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";
import {
  Work,
  Save,
  save,
  images,
  imageFile,
  UploadFile,
  Field,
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
import { guideFonts, guideText, paint } from "./paint";
import { describe, ToolError } from "./errors";
import {
  displayedProject,
  draftDefaults,
  edited,
  sample,
  withLogo,
} from "./sample";
const draftKey = "brandos.draft.v1";
const defaultsKey = draftKey + ".defaults";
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
        translate="no"
        aria-label={t("Swatch " + (index + 1))}
        value={color}
        onChange={(e) => {
          change(null);
          update(e.target.value);
        }}
      />
      <Field label={role}>
        <input
          translate="no"
          aria-label={t(role)}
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
        {!hex(value) && (
          <small role="alert" translate="no">
            {t("Use #RGB or #RRGGBB")}
          </small>
        )}
      </Field>
      <button
        className="btn"
        type="button"
        disabled={!index}
        translate="no"
        aria-label={
          index ? t("Make " + role + " primary") : t("Current primary colour")
        }
        onClick={promote}
      >
        {index ? t("Swap ↑") : t("Main")}
      </button>
    </div>
  );
}

export default function Brand() {
  const lang = useLocale();
  const [session, setSession] = useState<Session>(sample);
  const [tab, select] = useState(sheets[0]),
    [error, tell] = useState(""),
    [busy, work] = useState(false),
    [zoomed, zoom] = useState(false);
  const [status, setStatus] = useState("");
  const c = useRef<HTMLCanvasElement>(null);
  const { project, defaults, image: logo = null } = session;
  const { copy, s } = useMemo(
    () => ({ copy: guideText(lang), s: displayedProject(session, t) }),
    [lang, session],
  );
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
    commit(edited(session, patch));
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
      if (text) {
        const marker = localStorage.getItem(defaultsKey);
        void restore(parseProject(text))
          .then((next) => {
            if (live && revision.current === id) {
              setSession({
                ...next,
                defaults: draftDefaults(next.project, marker),
              });
              setStatus("Draft restored");
            }
          })
          .catch(() => {
            if (live && revision.current === id)
              tell("Could not restore this draft.");
          });
      }
    } catch (e) {
      if (e instanceof ToolError) tell("Could not restore this draft.");
      else setStatus("Draft unavailable");
    }
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (!revision.current) return;
    const persist = () => {
      try {
        localStorage.removeItem(defaultsKey);
        if (project === starter) {
          localStorage.removeItem(draftKey);
          setStatus("");
        } else {
          localStorage.setItem(draftKey, projectText(project));
          if (defaults?.length)
            localStorage.setItem(defaultsKey, defaults.join(","));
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
  }, [project, defaults]);
  useEffect(() => {
    const face = session.fontFace;
    if (face) document.fonts.add(face);
    let live = true;
    function render() {
      if (live && c.current)
        paint(c.current, s, logo, sheets.indexOf(tab), copy, face?.family);
    }
    render();
    void guideFonts(s, copy).then(render);
    return () => {
      live = false;
      if (face) document.fonts.delete(face);
    };
  }, [s, logo, session.fontFace, tab, copy]);
  async function book() {
    work(true);
    tell("");
    try {
      const { PDFDocument } = await import("pdf-lib");
      const doc = await PDFDocument.create();
      doc.setTitle(s.brand + " • " + copy.title);
      doc.setLanguage(copy.lang);
      await guideFonts(s, copy);
      for (let i = 0; i < sheets.length; i++) {
        const el = document.createElement("canvas");
        paint(el, s, logo, i, copy, session.fontFace?.family);
        const art = await doc.embedPng(el.toDataURL());
        doc
          .addPage([900, 636])
          .drawImage(art, { x: 0, y: 0, width: 900, height: 636 });
      }
      save(
        await doc.save({ useObjectStreams: false }),
        lang === "en" ? "brand-guidelines.pdf" : copy.title + ".pdf",
        "application/pdf",
      );
    } catch {
      tell("Could not create the PDF.");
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
          throw new ToolError("Choose a valid BrandOS project file.");
        next = await restore(parseProject(await file.text()));
      } else if (/\.(ttf|otf|woff2?)$/i.test(file.name)) {
        if (file.size > 4e6)
          throw new ToolError("Use a TTF, OTF, WOFF or WOFF2 file up to 4 MB.");
        const face = {
          name: file.name.slice(0, 70),
          data: (await dataURL(file)).split(",")[1],
        };
        next = {
          ...edited(session, { font: custom, face }),
          fontFace: await loadFace(face),
        };
      } else {
        const image = await imageFile(file, 1200);
        const colors = sampleColors(image);
        next = {
          ...session,
          image,
          ...withLogo(session, file.name, image.toDataURL(), colors),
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
      const filename = (lang === "en" ? "brand-" + tab : t(tab)) + ".png";
      await guideFonts(s, copy);
      const canvas = document.createElement("canvas");
      paint(canvas, s, logo, sheets.indexOf(tab), copy, session.fontFace?.family);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve),
      );
      if (blob) save(blob, filename);
      else tell("Could not create the PNG.");
    } catch {
      tell("Could not create the PNG.");
    }
  }
  function download(kind: "css" | "palette" | "project") {
    try {
      if (kind === "project") {
        save(
          projectText(s),
          lang === "en" ? "brand-project.json" : t("Brand project") + ".json",
          "application/json",
        );
        return;
      }
      const name = lang === "en" ? "palette" : t("Palette");
      const css = kind === "css";
      save(
        paletteExport(s, css, t),
        name + (css ? ".css" : ".json"),
        css ? "text/css" : "application/json",
      );
    } catch {
      tell("Could not save this file.");
    }
  }
  const typeOptions = (
    <>
      {fonts.map((f) => (
        <option key={f} value={f} translate="no">
          {f}
        </option>
      ))}
      {s.face && (
        <option translate="no" value={custom}>
          {s.face.name || copy.customFont}
        </option>
      )}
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
        commit(sample);
        zoom(false);
        select("Identity");
        tell("");
      }}
      error={error ? t(error) : ""}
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
              translate="no"
              aria-label={t("Brand guidelines preview")}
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
              onClick={() => download("css")}
            >
              Export CSS
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => download("palette")}
            >
              Palette JSON
            </button>
          </div>
          <div className="row">
            <button
              type="button"
              className="btn"
              onClick={() => download("project")}
            >
              Save project
            </button>
            <UploadFile
              label="Open project"
              accept=".json,application/json"
              onFile={open}
            />
            <span className="muted" role="status" translate="no">
              {status ? t(status) : ""}
            </span>
          </div>
          <p className="muted">
            Drag your logo here to extract its colours and add matching shades.
          </p>
        </div>
        <aside className="panel stack bench-tools">
          <span className="eyebrow">Brand details</span>
          <Field label="Brand name">
            <input
              className="field"
              dir="auto"
              maxLength={36}
              value={s.brand}
              onChange={(e) => edit({ brand: e.target.value })}
            />
          </Field>
          <Field label="Tagline">
            <input
              className="field"
              dir="auto"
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
                  defaults: session.defaults,
                  project: {
                    ...project,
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
              dir="auto"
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
                commit({ ...edited(session, { logo: null }), image: undefined })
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
