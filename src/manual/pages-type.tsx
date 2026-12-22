"use client";
// The two typefaces, and how the brand talks.
import { Check, X } from "lucide-react";
import { faceOf, uploaded } from "@/brand/faces";
import { type Brand, limits } from "@/brand/model";
import { t } from "@/i18n";
import { largeSize, type PageProps, Sheet, Title, u } from "./parts";
import { Words } from "./Words";

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 &?!%@";
export const familyName = (brand: Brand, id: string): string => (id === uploaded ? (brand.upload?.name ?? t("Custom font")) : id);

export function TypePlate({ brand }: PageProps) {
  return (
    <Sheet ground="accent" className="type-plate">
      <span className="large" translate="no" style={{ fontSize: u(410 * faceOf(brand.display).scale) }}>
        Aa
      </span>
    </Sheet>
  );
}

export function TypeText({ brand }: PageProps) {
  return (
    <Sheet ground="paper" className="pad split">
      <div>
        <Title brand={brand}>{t("Typography")}</Title>
        <p className="narrow">{t("Two sizes are enough: very large and small. Nothing in between.")}</p>
      </div>
      <div className="cols">
        <div>
          <p>
            <strong>
              <span translate="no">{familyName(brand, brand.display)}</span> {brand.weight}
            </strong>
          </p>
          <p>{t("For headlines, set tight.")}</p>
          <p className="alphabet alphabet-display" translate="no">
            {alphabet}
          </p>
        </div>
        <div>
          <p>
            <strong>
              <span translate="no">{familyName(brand, brand.body)}</span> 400, 700
            </strong>
          </p>
          <p>{t("For everything else, with room between the lines.")}</p>
          <p className="alphabet" translate="no">
            {alphabet}
          </p>
        </div>
      </div>
    </Sheet>
  );
}

const put = (brand: Brand, at: number, text: string): Partial<Brand> => ({ voice: brand.voice.map((old, index) => (index === at ? text : old)) });

export function VoicePlate({ brand, texts, edit }: PageProps) {
  const size = Math.min(...texts.words.map((word) => largeSize(brand, word || "a", 540, 150, 1)));
  return (
    <Sheet ground="ink" className="pad split">
      <h2 className="large" style={{ fontSize: u(size) }}>
        {texts.words.map((word, index) => (
          <Words
            // biome-ignore lint/suspicious/noArrayIndexKey: three fixed places
            key={index}
            as="span"
            value={word}
            most={limits.word}
            label={t("Adjective {number}", { number: index + 1 })}
            onChange={edit && ((text) => edit(put(brand, index, text), `word${index}`))}
          />
        ))}
      </h2>
      <p>{t("This is how {name} sounds, in a letter, on a sign and on the phone.", { name: texts.name })}</p>
    </Sheet>
  );
}

export function VoiceText({ brand, texts, edit }: PageProps) {
  return (
    <Sheet ground="paper" className="pad voice-text">
      <div className="voice-row voice-head">
        <strong>{t("We write")}</strong>
        <strong>{t("We do not write")}</strong>
      </div>
      {texts.write.map((sentence, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: three fixed places
        <div key={index} className="voice-row">
          <div>
            <Check aria-hidden="true" />
            <Words value={sentence} most={limits.sentence} label={t("Sentence to write {number}", { number: index + 1 })} onChange={edit && ((text) => edit(put(brand, 3 + index, text), `write${index}`))} />
          </div>
          <div className="avoid">
            <X aria-hidden="true" />
            <Words value={texts.avoid[index]} most={limits.sentence} label={t("Sentence to avoid {number}", { number: index + 1 })} onChange={edit && ((text) => edit(put(brand, 6 + index, text), `avoid${index}`))} />
          </div>
        </div>
      ))}
    </Sheet>
  );
}
