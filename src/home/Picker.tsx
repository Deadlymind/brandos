"use client";
// The bar at the bottom of the first page: three choices that restyle
// everything at once, and the way into the editor.
import { Pipette, RotateCcw, Upload } from "lucide-react";
import Link from "next/link";
import { type CSSProperties, type KeyboardEvent, type ReactNode, useState } from "react";
import { derive, inkOn } from "@/brand/colour";
import { chosen } from "@/brand/faces";
import { familyOf, starters, withFace } from "@/brand/model";
import { sampleOf, samples } from "@/brand/samples";
import { useBrand } from "@/brand/state";
import { useSample } from "@/brand/take";
import { t } from "@/i18n";
import { MarkArt } from "@/manual/parts";
import { useLocale } from "@/use-locale";

const colourNames: Record<(typeof starters)[number], string> = { "#d8101f": "Red", "#ff6a13": "Orange", "#ffc800": "Yellow", "#007a4d": "Green", "#0b57d0": "Blue", "#f59ac0": "Pink", "#141414": "Black" };

type Part = "mark" | "colour" | "type";
/** Arrow keys choose inside of a group. They must not turn the pages of the guide as well. */
const keepArrows = (event: KeyboardEvent) => event.key.startsWith("Arrow") && event.stopPropagation();

function Choice({ name, label, checked, onPick, children, style }: { name: string; label: string; checked: boolean; onPick: () => void; children: ReactNode; style?: CSSProperties }) {
  return (
    <label className="choice" style={style} title={label}>
      <input type="radio" name={name} checked={checked} aria-label={label} onChange={onPick} />
      <span className="choice-face" aria-hidden="true">
        {children}
      </span>
    </label>
  );
}

export function Picker({ onLogo, busy, onReset }: { onLogo: () => void; busy: boolean; onReset: () => void }) {
  useLocale();
  const { brand, change, own } = useBrand();
  const pickSample = useSample();
  // On a phone one group is open at a time.
  const [open, setOpen] = useState<Part | null>("mark");
  const [main] = brand.colours;
  const known = starters.find((colour) => colour === main);
  const names: Record<Part, ReactNode> = {
    mark: brand.mark.kind === "sample" ? (sampleOf(brand.mark.id)?.name ?? "") : t("Your logo"),
    colour: (
      <>
        {known ? `${t(colourNames[known])} ` : null}
        <bdi dir="ltr">{main.toUpperCase()}</bdi>
      </>
    ),
    type: familyOf(brand, brand.display),
  };
  // What is chosen stands beside the word on a large screen, and below the choices on a small one.
  const name = (part: Part) => (
    <span className="pick-name" aria-hidden="true" translate="no">
      {names[part]}
    </span>
  );
  const tab = (part: Part, text: string) => (
    <button type="button" aria-expanded={open === part} aria-controls={`pick-${part}`} onClick={() => setOpen(open === part ? null : part)}>
      {text}
    </button>
  );
  return (
    <section className="picker" aria-label={t("Your brand")} data-open={open ?? ""} data-own={own || undefined}>
      <div className="picker-tabs">
        {tab("mark", t("Mark"))}
        {tab("colour", t("Colour"))}
        {tab("type", t("Typeface"))}
      </div>
      <fieldset id="pick-mark" className="pick" onKeyDown={keepArrows}>
        <legend>
          {t("Mark")} {name("mark")}
        </legend>
        {samples.map((sample) => (
          <Choice key={sample.id} name="mark" label={sample.name} checked={brand.mark.kind === "sample" && brand.mark.id === sample.id} onPick={() => pickSample(sample.id)}>
            <MarkArt mark={{ kind: "sample", id: sample.id }} tone="currentColor" />
          </Choice>
        ))}
        <button type="button" className="own-logo" onClick={onLogo} disabled={busy} data-chosen={brand.mark.kind !== "sample"}>
          <Upload size={18} aria-hidden="true" />
          <span>{busy ? t("Reading your logo") : t("Use my logo")}</span>
        </button>
      </fieldset>
      <fieldset id="pick-colour" className="pick pick-colour" onKeyDown={keepArrows}>
        <legend>
          {t("Colour")} {name("colour")}
        </legend>
        {starters.map((colour) => (
          <Choice key={colour} name="colour" label={t(colourNames[colour])} checked={main === colour} onPick={() => change({ colours: derive(colour) }, "colour")} style={{ "--swatch": colour } as CSSProperties}>
            {null}
          </Choice>
        ))}
        <label className="choice own-colour" title={t("Own colour")} style={{ "--swatch": known ? "transparent" : main, color: known ? undefined : inkOn(main) } as CSSProperties} data-chosen={!known}>
          <input type="color" aria-label={t("Own colour")} value={main} onChange={(event) => change({ colours: derive(event.target.value) }, "colour")} />
          <span className="choice-face" aria-hidden="true">
            <Pipette size={17} />
          </span>
        </label>
        {name("colour")}
      </fieldset>
      <fieldset id="pick-type" className="pick" onKeyDown={keepArrows}>
        <legend>
          {t("Typeface")} {name("type")}
        </legend>
        {chosen.map((face) => (
          <Choice key={face.id} name="typeface" label={face.id} checked={brand.display === face.id} onPick={() => change((now) => withFace(now, face.id))}>
            <span style={{ fontFamily: face.css, fontWeight: 700, fontSize: `${1.35 * face.scale}rem` }} translate="no">
              Aa
            </span>
          </Choice>
        ))}
        {name("type")}
      </fieldset>
      <div className="picker-end">
        {own ? (
          <button type="button" className="picker-reset" onClick={onReset} aria-label={t("Restore sample")} title={t("Restore sample")}>
            <RotateCcw size={18} aria-hidden="true" />
            <span aria-hidden="true">{t("Restore sample")}</span>
          </button>
        ) : null}
        <Link href="/editor/" className="button picker-go">
          {t("Open editor")}
        </Link>
      </div>
    </section>
  );
}
