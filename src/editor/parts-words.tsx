"use client";
// Settings of the parts that are made of words: the name, the voice and the address.
import { RotateCcw } from "lucide-react";
import { limits } from "@/brand/model";
import { replaced, useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { TextField } from "./fields";

export function NamePart() {
  const { texts, change, own, restore, undo } = useBrand();
  return (
    <>
      <TextField label={t("Brand name")} value={texts.name} most={limits.name} onChange={(name) => change({ name }, "name")} />
      <TextField label={t("Tagline")} value={texts.tagline} most={limits.tagline} lines={2} onChange={(tagline) => change({ tagline }, "tagline")} />
      <p className="hint on-table">{t("Words can also be changed on the page itself. Click them and write.")}</p>
      {own ? (
        <button
          type="button"
          className="plain"
          onClick={() => {
            restore();
            replaced(t("The sample is back"), undo);
          }}
        >
          <RotateCcw size={17} aria-hidden="true" />
          {t("Restore sample")}
        </button>
      ) : null}
    </>
  );
}

export function VoicePart() {
  const { texts, change } = useBrand();
  const said = [...texts.words, ...texts.write, ...texts.avoid];
  const write = (at: number, text: string) => change((now) => ({ voice: now.voice.map((old, index) => (index === at ? text : old)) }), `voice${at}`);
  const group = (title: string, first: number, label: (number: number) => string, most: number, lines: number) => (
    <fieldset className="group">
      <legend>{title}</legend>
      {[0, 1, 2].map((at) => (
        <TextField key={at} hidden label={label(at + 1)} value={said[first + at]} most={most} lines={lines} onChange={(text) => write(first + at, text)} />
      ))}
    </fieldset>
  );
  return (
    <>
      {group(t("Three adjectives"), 0, (number) => t("Adjective {number}", { number }), limits.word, 1)}
      {group(t("We write"), 3, (number) => t("Sentence to write {number}", { number }), limits.sentence, 2)}
      {group(t("We do not write"), 6, (number) => t("Sentence to avoid {number}", { number }), limits.sentence, 2)}
    </>
  );
}

export function WorkPart() {
  const { texts, change } = useBrand();
  return (
    <>
      <TextField label={t("Website")} value={texts.web} most={limits.web} onChange={(web) => change({ web }, "web")} />
      <TextField label={t("Address")} value={texts.address} most={limits.address} lines={3} onChange={(address) => change({ address }, "address")} />
      <p className="hint">{t("They stand on the letterhead, the envelope, the card and the back cover.")}</p>
    </>
  );
}
