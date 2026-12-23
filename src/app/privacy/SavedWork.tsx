"use client";
// The one control of the privacy page: what is stored, and a way to remove it.
import { useEffect, useState } from "react";
import { readClassic, type Saved, savedHere } from "@/brand/kept";
import { useBrand } from "@/brand/state";
import { locale, t } from "@/i18n";
import { toast } from "@/kit";
import { useLocale } from "@/use-locale";

export function SavedWork() {
  useLocale();
  const { ready, refused, savedAt, forget } = useBrand();
  // What is really there counts, not what this page has open: a second tab may have stored something else.
  const [kept, setKept] = useState<{ here: Saved[]; classic: boolean } | null>(null);
  // Counted up when something was removed or put back.
  const [round, setRound] = useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new draft, or none any more, is a reason to look again
  useEffect(() => {
    if (!ready) return;
    let active = true;
    savedHere()
      .catch(() => [])
      .then((here) => {
        if (active) setKept({ here, classic: readClassic() !== null });
      });
    return () => {
      active = false;
    };
  }, [ready, savedAt, round]);
  const look = () => setRound((count) => count + 1);
  const clear = async () => {
    const back = await forget();
    look();
    toast.success(t("Saved work cleared"), { action: { label: t("Undo"), onClick: () => void back().then(look) } });
  };
  if (!kept) return <p>{t("Looking for saved work")}</p>;
  const { here, classic } = kept;
  if (!here.length && !classic) return <p>{refused ? t("This browser does not store anything for this site at the moment.") : t("There is no saved work on this device.")}</p>;
  return (
    <>
      {here.map(({ name, at }) => (
        <p key={at}>{t("On this device: {name}, saved {time}.", { name, time: new Date(at).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" }) })}</p>
      ))}
      {classic ? <p>{t("The classic design has saved a brand of its own on this device. It stays there unless you clear it.")}</p> : null}
      <button type="button" className="button" onClick={() => void clear()}>
        {t("Clear saved work")}
      </button>
    </>
  );
}
