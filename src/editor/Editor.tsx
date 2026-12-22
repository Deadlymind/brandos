"use client";
// The workspace: the guide lies open on a table, its contents page beside it
// holds the settings, and all its pages lie below on a contact strip.
import { ChevronLeft, ChevronRight, Redo2, Undo2, ZoomIn, ZoomOut } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { palettes } from "@/brand/model";
import { replaced, useBrand } from "@/brand/state";
import { everyFile, useTake } from "@/brand/take";
import { useFiles } from "@/bundle/useFiles";
import { plural, rtl, t } from "@/i18n";
import { useCommands, useIntake } from "@/kit";
import { pageCount, pagesOf, type Section, type Spread, spreadOf, spreads } from "@/manual/manual";
import { SpreadView } from "@/manual/Spread";
import { useLocale } from "@/use-locale";
import { useMedia } from "@/use-media";
import { Contents } from "./Contents";
import { KitButton, OtherFiles, savePng, saveSvg } from "./Output";
import { ColourPart, MarkPart, TypePart } from "./parts-look";
import { NamePart, VoicePart, WorkPart } from "./parts-words";
import { Strip } from "./Strip";
import "./editor.css";

const zooms = [1, 1.25, 1.5, 2, 3];

export function Editor() {
  useLocale();
  const { brand, texts, change, own, savedAt, pending, refused, undo, redo, canUndo, canRedo, restore } = useBrand();
  const { take, busy } = useTake();
  const files = useFiles();
  const [chosen, setChosen] = useState(() => spreadOf("mark"));
  const [open, setOpen] = useState<Section | null>("mark");
  const [way, setWay] = useState(0);
  const [zoom, setZoom] = useState(0);
  // On a small screen the letters on the pages are too small to write in. The fields below them are not.
  const small = useMedia("(max-width: 900px), (max-width: 1023px) and (max-height: 520px)");
  const intake = useIntake({ accept: everyFile, multiple: true, dropText: t("Drop a logo, a font or a project to put it in the guide"), onFiles: (list) => void take(list) });

  const at = spreads.indexOf(chosen);
  const show = (spread: Spread) => {
    setWay(Math.sign(spreads.indexOf(spread) - at));
    setChosen(spread);
    setOpen(spread.section);
  };
  const turn = (step: 1 | -1) => {
    const next = spreads[at + step];
    if (next) show(next);
  };
  const openPart = (section: Section | null) => {
    const first = spreads.find((spread) => spread.section === section);
    if (first && chosen.section !== section) show(first);
    setOpen(section);
  };
  // The guide opens like a book of the visitor's language.
  const [back, on] = rtl() ? ["right", "left"] : ["left", "right"];
  const guide = t("Guide");
  const file = t("File");
  useCommands([
    { id: "undo", title: t("Undo"), group: guide, keys: "mod+z", run: undo, when: canUndo },
    { id: "redo", title: t("Redo"), group: guide, keys: ["mod+shift+z", "mod+y"], run: redo, when: canRedo },
    { id: "next", title: t("Next pages"), group: guide, keys: on, run: () => turn(1), when: at < spreads.length - 1 },
    { id: "previous", title: t("Previous pages"), group: guide, keys: back, run: () => turn(-1), when: at > 0 },
    { id: "preset", title: t("Next preset"), group: guide, run: () => change((now) => ({ colours: palettes[(palettes.findIndex((one) => one.join() === now.colours.join()) + 1) % palettes.length] })) },
    { id: "restore", title: t("Restore sample"), group: guide, when: own, run: () => { restore(); replaced(t("The sample is back"), undo); } },
    { id: "kit", title: t("Download brand kit"), group: file, keys: "mod+s", run: () => void files.kit() },
    { id: "open", title: t("Open logo, font or project"), group: file, keys: "mod+o", run: intake.pick },
    { id: "pdf", title: t("Download PDF"), group: file, run: () => void files.pdf() },
    { id: "png", title: savePng(chosen), group: file, run: () => void files.spread(chosen, "png") },
    { id: "svg", title: saveSvg(chosen), group: file, run: () => void files.spread(chosen, "svg") },
    { id: "css", title: t("Export CSS"), group: file, run: () => void files.css() },
    { id: "json", title: t("Palette JSON"), group: file, run: () => void files.json() },
    { id: "swatches", title: t("Swatches"), group: file, run: () => void files.swatches() },
    { id: "project", title: t("Save project"), group: file, run: () => void files.project() },
  ]);

  const tool = (label: string, icon: ReactNode, run: () => void, off: boolean) => (
    <button type="button" className="tool" aria-label={label} title={label} onClick={run} disabled={off}>
      {icon}
    </button>
  );
  const parts: Record<Section, ReactNode> = {
    name: <NamePart />,
    mark: <MarkPart onOpen={intake.pick} busy={busy} />,
    colour: <ColourPart files={files} />,
    type: <TypePart onOpen={intake.pick} />,
    voice: <VoicePart />,
    work: <WorkPart />,
  };
  return (
    <div className="workspace">
      <div className="desk">
        <div className="desk-top">
          <h1>{texts.name && texts.name !== t("Your brand") ? t("{name} brand guide", { name: texts.name }) : t("Your brand guide")}</h1>
          <p className="saved">{!own ? t("This is a sample") : refused ? t("This browser does not keep drafts") : savedAt && !pending ? t("Saved on this device") : t("Saving")}</p>
          <div className="tools">
            {tool(t("Undo"), <Undo2 size={19} aria-hidden="true" />, undo, !canUndo)}
            {tool(t("Redo"), <Redo2 size={19} aria-hidden="true" />, redo, !canRedo)}
          </div>
          <div className="tools pager">
            {tool(t("Previous pages"), <ChevronLeft size={20} aria-hidden="true" />, () => turn(-1), at === 0)}
            <span role="status">{t("{pages} of {total}", { pages: pagesOf(chosen), total: pageCount })}</span>
            {tool(t("Next pages"), <ChevronRight size={20} aria-hidden="true" />, () => turn(1), at === spreads.length - 1)}
          </div>
          <div className="tools zoomer">
            {tool(t("Zoom out"), <ZoomOut size={19} aria-hidden="true" />, () => setZoom(zoom - 1), zoom === 0)}
            {tool(t("Zoom in"), <ZoomIn size={19} aria-hidden="true" />, () => setZoom(zoom + 1), zoom === zooms.length - 1)}
          </div>
        </div>
        {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a place that scrolls has to be reachable by keyboard */}
        <section className="table" tabIndex={zoom || small ? 0 : undefined} aria-label={plural(chosen.pages.length, "Page {pages}", "Pages {pages}", { pages: pagesOf(chosen) })} onKeyDown={(event) => zoom && event.key.startsWith("Arrow") && event.stopPropagation()}>
          <div key={chosen.id} className="table-spread" data-pages={chosen.pages.length} style={{ "--zoom": zooms[zoom], "--way": way } as CSSProperties}>
            <SpreadView spread={chosen} brand={brand} texts={texts} edit={small ? undefined : change} />
          </div>
        </section>
      </div>
      <Strip brand={brand} texts={texts} chosen={chosen} onChoose={show} />
      <Contents open={open} onOpen={openPart}>
        {parts}
      </Contents>
      <div className="output">
        <OtherFiles files={files} spread={chosen} onOpen={intake.pick} />
        <KitButton files={files} />
      </div>
      {intake.field}
    </div>
  );
}
