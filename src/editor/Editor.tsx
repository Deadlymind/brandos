"use client";
import { useState } from "react";
import { useBrand } from "@/brand/state";
import { t } from "@/i18n";
import { spreads } from "@/manual/manual";
import { SpreadView } from "@/manual/Spread";
import { Strip } from "./Strip";
import "./editor.css";

export function Editor() {
  const { brand, texts, change } = useBrand();
  const [chosen, setChosen] = useState(spreads[1]);
  return (
    <div className="workspace">
      <h1 className="workspace-title">{t("{name} brand guide", { name: texts.name })}</h1>
      <div className="table">
        <div className="table-spread" data-wide={chosen.pages.length}>
          <SpreadView key={chosen.id} spread={chosen} brand={brand} texts={texts} edit={change} />
        </div>
      </div>
      <Strip brand={brand} texts={texts} chosen={chosen} onChoose={setChosen} />
    </div>
  );
}
