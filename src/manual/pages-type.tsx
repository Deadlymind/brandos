"use client";
// The two typefaces, and how the brand talks.
import { Check, X } from "lucide-react";
import { Fragment } from "react";
import { uploaded } from "@/brand/faces";
import { type Brand, familyOf, limits } from "@/brand/model";
import { locale, t } from "@/i18n";
import { specimenOf } from "./letters";
import { hung, large, type PageProps, Sheet, Title } from "./parts";
import { Words } from "./Words";

export function TypePlate({ brand }: PageProps) {
  const { pair } = specimenOf(locale());
  return (
    <Sheet ground="accent" className="type-plate">
      <span className="large" translate="no" style={large(brand, pair, { most: 410, lines: 1 })}>
        {pair}
      </span>
    </Sheet>
  );
}

function Alphabet({ display = false }: { display?: boolean }) {
  return (
    <p className={display ? "alphabet alphabet-display" : "alphabet"} translate="no">
      {specimenOf(locale()).lines.map((line) => (
        <span key={line}>
          {/* Keeps digits and signs in their order on pages that are read from the right. */}
          <bdi>
            {line.split("|").map((part, index) => (
              <Fragment key={part}>
                {index ? <wbr /> : null}
                {part}
              </Fragment>
            ))}
          </bdi>
        </span>
      ))}
    </p>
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
              <span translate="no">{familyOf(brand, brand.display)}</span> {brand.display === uploaded ? null : brand.weight}
            </strong>
          </p>
          <p>{t("For headlines, set tight.")}</p>
          <Alphabet display />
        </div>
        <div>
          <p>
            <strong>
              <span translate="no">{familyOf(brand, brand.body)}</span> {brand.body === uploaded ? null : "400, 700"}
            </strong>
          </p>
          <p>{t("For everything else, with room between the lines.")}</p>
          <Alphabet />
        </div>
      </div>
    </Sheet>
  );
}

const put = (brand: Brand, at: number, text: string): Partial<Brand> => ({ voice: brand.voice.map((old, index) => (index === at ? text : old)) });

export function VoicePlate({ brand, texts, edit }: PageProps) {
  return (
    <Sheet ground="ink" className="pad split">
      <h2 className="large" style={large(brand, texts.words, { most: 150, tall: 478 })}>
        {texts.words.map((word, index) => (
          <Words
            // biome-ignore lint/suspicious/noArrayIndexKey: three fixed places
            key={index}
            as="span"
            style={hung(brand, word)}
            value={word}
            most={limits.word}
            label={t("Adjective {number}", { number: index + 1 })}
            onChange={edit && ((text) => edit(put(brand, index, text), `word${index}`))}
          />
        ))}
      </h2>
      <p>{t("This is how {name} sounds, in a letter, on a sign and on the phone.", { name: texts.name || t("Your brand") })}</p>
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
