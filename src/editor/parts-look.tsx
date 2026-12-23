"use client";
// Settings of the parts that are seen: the mark, the colours and the typefaces.
import { ArrowUpToLine, FolderOpen, Pipette, Send, Trash2, WandSparkles } from "lucide-react";
import { type CSSProperties, useId, useState } from "react";
import { derive, hex, inkOn } from "@/brand/colour";
import { describe } from "@/brand/errors";
import { borrows, type Face, faceOf, faces, uploaded, weights } from "@/brand/faces";
import { coloursOf } from "@/brand/logo";
import { familyOf, isPlain, isSolid, limits, makePrimary, palettes, ratioOf, roles, sizes, spaces, withFace } from "@/brand/model";
import { samples } from "@/brand/samples";
import { useBrand } from "@/brand/state";
import { useSample } from "@/brand/take";
import type { Files } from "@/bundle/useFiles";
import { t } from "@/i18n";
import { toast } from "@/kit";
import { MarkArt } from "@/manual/parts";
import { RangeField, TextField, Tile } from "./fields";

export function MarkPart({ onOpen, busy }: { onOpen: () => void; busy: boolean }) {
  const { brand, texts, change } = useBrand();
  const pickSample = useSample();
  const { mark } = brand;
  const shape = ratioOf(mark);
  return (
    <>
      <button type="button" className="button quiet wide" onClick={onOpen} disabled={busy}>
        <FolderOpen size={18} aria-hidden="true" />
        {busy ? t("Reading your logo") : t("Open logo")}
      </button>
      <p className="hint">{t("SVG, PNG, JPG, WebP, AVIF, GIF or BMP. You can also drop it anywhere on this page.")}</p>
      <fieldset className="group tiles">
        <legend>{t("Or a sample")}</legend>
        {samples.map((sample) => (
          <Tile key={sample.id} group="sample" label={sample.name} checked={mark.kind === "sample" && mark.id === sample.id} onPick={() => pickSample(sample.id)}>
            <MarkArt mark={{ kind: "sample", id: sample.id }} tone="currentColor" />
          </Tile>
        ))}
      </fieldset>
      {mark.kind === "sample" ? null : (
        <label className="check">
          <input type="checkbox" checked={brand.named} onChange={(event) => change({ named: event.target.checked })} />
          {t("The logo already shows the name")}
        </label>
      )}
      {isSolid(mark) ? <p className="hint">{t("In one colour nothing of this logo could be recognised, so there is no black or white version of it.")}</p> : null}
      {shape > 3 || shape < 1 / 3 ? <p className="hint">{t("This logo is long, so little of it can be seen in a browser tab and in the smallest icons of the kit. A short sign of the brand would do better there.")}</p> : null}
      <RangeField label={t("Clear space")} value={Math.round(brand.space * 100)} least={spaces.least * 100} most={spaces.most * 100} step={5} unit="%" onChange={(space) => change({ space: space / 100 }, "space")} />
      <RangeField label={t("Smallest height")} value={brand.smallest} least={sizes.least} most={sizes.most} step={1} unit="mm" onChange={(smallest) => change({ smallest }, "smallest")} />
      <TextField label={t("Logo usage")} value={texts.notes} most={limits.notes} lines={4} onChange={(notes) => change({ notes }, "notes")} />
    </>
  );
}

/** A colour: by eye in the swatch, by number in the field. */
function ColourRow({ at }: { at: number }) {
  const { brand, change } = useBrand();
  const id = useId();
  const colour = brand.colours[at];
  const role = t(roles[at]);
  const [written, setWritten] = useState<string | null>(null);
  const wrong = written !== null && hex(written) === null;
  const put = (value: string) => change((now) => ({ colours: now.colours.map((old, index) => (index === at ? value : old)) }), `colour${at}`);
  return (
    <li className="colour-row">
      <span className="swatch" style={{ "--swatch": colour, color: inkOn(colour) } as CSSProperties}>
        <span aria-hidden="true">{role}</span>
        <input type="color" aria-label={t("Pick a colour for {name}", { name: role })} value={colour} onChange={(event) => put(event.target.value)} />
      </span>
      <input
        type="text"
        dir="ltr"
        aria-label={role}
        value={written ?? colour.toUpperCase()}
        spellCheck={false}
        autoComplete="off"
        aria-invalid={wrong}
        aria-describedby={wrong ? `${id}-help` : undefined}
        onChange={(event) => {
          setWritten(event.target.value);
          const next = hex(event.target.value);
          // Three digits may be the beginning of six.
          if (next && event.target.value.replace("#", "").length === 6) put(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
          if (event.key === "Escape") setWritten(null);
        }}
        onBlur={() => {
          const next = written && hex(written);
          if (next) put(next);
          setWritten(null);
        }}
      />
      {at ? (
        <button type="button" className="tool" aria-label={t("Make {colour} the primary colour", { colour: role })} title={t("Make {colour} the primary colour", { colour: role })} onClick={() => change((now) => ({ colours: makePrimary(now.colours, at) }))}>
          <ArrowUpToLine size={18} aria-hidden="true" />
        </button>
      ) : null}
      {wrong ? (
        <p id={`${id}-help`} className="wrong" role="status">
          {t("Use #RGB or #RRGGBB")}
        </p>
      ) : null}
    </li>
  );
}

export function ColourPart({ files }: { files: Files }) {
  const { brand, change } = useBrand();
  const resample = async () => {
    try {
      const colours = await coloursOf(brand.mark);
      if (colours) change({ colours });
      else toast(t("Your logo is white, so there is no colour to take from it."));
    } catch (error) {
      toast.error(describe(error, t("The colours of this logo could not be read.")));
    }
  };
  return (
    <>
      <ul className="colour-rows">
        {brand.colours.map((_, at) => (
          <ColourRow key={roles[at]} at={at} />
        ))}
      </ul>
      {brand.mark.kind !== "sample" && isPlain(brand.mark) ? <p className="hint">{t("Your logo has one colour. It follows the primary colour.")}</p> : null}
      <div className="stack">
        <button type="button" className="plain" onClick={() => change((now) => ({ colours: derive(now.colours[0]) }))}>
          <WandSparkles size={17} aria-hidden="true" />
          {t("Match the other four to the primary colour")}
        </button>
        {brand.mark.kind === "sample" ? null : (
          <button type="button" className="plain" onClick={() => void resample()}>
            <Pipette size={17} aria-hidden="true" />
            {t("Resample logo")}
          </button>
        )}
        <button type="button" className="plain" onClick={() => void files.colours()}>
          <Send size={17} aria-hidden="true" />
          {t("Send the colours to PaletteLab")}
        </button>
      </div>
      <fieldset className="group palettes">
        <legend>{t("Ready palettes")}</legend>
        {palettes.map((colours, index) => (
          <Tile key={colours[0]} group="palette" className="palette" label={t("Palette {number}", { number: index + 1 })} checked={colours.join() === brand.colours.join()} onPick={() => change({ colours })}>
            {colours.map((colour) => (
              <i key={colour} style={{ background: colour }} />
            ))}
          </Tile>
        ))}
      </fieldset>
    </>
  );
}

export function TypePart({ onOpen }: { onOpen: () => void }) {
  const { brand, texts, change } = useBrand();
  const { upload, display, body, weight } = brand;
  const field = useId();
  const all: string[] = [...(upload ? [uploaded] : []), ...faces.map((face) => face.id)];
  const both: Face[] = [display, body].map(faceOf);
  const guest = both.find((face) => !face.file && face.id !== uploaded);
  const borrower = both.find((face) => borrows(face, Object.values(texts).flat().join(" ")));
  return (
    <>
      <fieldset className="group families">
        <legend>{t("Display typeface")}</legend>
        {all.map((id) => (
          <Tile key={id} group="display" className="family" label={familyOf(brand, id)} checked={display === id} onPick={() => change((now) => withFace(now, id))}>
            <span style={{ fontFamily: faceOf(id).css, fontWeight: 700 }} translate="no">
              {familyOf(brand, id)}
            </span>
          </Tile>
        ))}
      </fieldset>
      {/* A font file that somebody brings along has one weight, whatever is asked for. */}
      {display === uploaded ? null : (
        <fieldset className="group weights">
          <legend>{t("Display weight")}</legend>
          {weights
            .filter((one) => one <= faceOf(display).heaviest)
            .map((one) => (
              <Tile key={one} group="weight" label={String(one)} checked={weight === one} onPick={() => change({ weight: one })}>
                <span style={{ fontFamily: faceOf(display).css, fontWeight: one }}>{one}</span>
              </Tile>
            ))}
        </fieldset>
      )}
      <div className="field">
        <label htmlFor={field}>{t("Body typeface")}</label>
        <select id={field} value={body} onChange={(event) => change({ body: event.target.value })} translate="no">
          {all.map((id) => (
            <option key={id} value={id}>
              {familyOf(brand, id)}
            </option>
          ))}
        </select>
      </div>
      {guest ? <p className="hint">{t("{name} belongs to your device and cannot travel along. In the PDF its words become pictures.", { name: guest.id })}</p> : null}
      {borrower ? <p className="hint">{t("{name} does not have all letters of your words. Another typeface lends them, and in the PDF these words become pictures.", { name: borrower.id })}</p> : null}
      {upload?.drawn && [display, body].includes(uploaded) ? <p className="hint">{t("This font file cannot go into a PDF, so its words become pictures there. A TTF or OTF file with a single weight usually can.")}</p> : null}
      <div className="stack">
        <button type="button" className="plain" onClick={onOpen}>
          <FolderOpen size={17} aria-hidden="true" />
          {t("Upload font")}
        </button>
        {upload ? (
          <button type="button" className="plain" onClick={() => change((now) => ({ upload: null, ...(now.display === uploaded ? withFace(now, faces[0].id) : {}), body: now.body === uploaded ? faces[0].id : now.body }))}>
            <Trash2 size={17} aria-hidden="true" />
            {t("Remove font")}
          </button>
        ) : null}
      </div>
      <p className="hint">{t("TTF, OTF, WOFF or WOFF2, up to 4 MB.")}</p>
    </>
  );
}
