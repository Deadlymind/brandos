"use client";
// The one control of the privacy page: what is stored, and a way to remove it.
import { useBrand } from "@/brand/state";
import { locale, t } from "@/i18n";
import { toast } from "@/kit";
import { useLocale } from "@/use-locale";

export function SavedWork() {
  useLocale();
  const { own, savedAt, ready, refused, texts, forget } = useBrand();
  const clear = async () => {
    await forget();
    toast.success("Saved work cleared");
  };
  if (!ready) return <p>{t("Looking for saved work")}</p>;
  if (refused) return <p>{t("This browser does not store anything for this site at the moment.")}</p>;
  if (!own && savedAt === null) return <p>{t("There is no saved work on this device.")}</p>;
  return (
    <>
      <p>{t("On this device: {name}, saved {time}.", { name: texts.name, time: new Date(savedAt ?? Date.now()).toLocaleString(locale(), { dateStyle: "medium", timeStyle: "short" }) })}</p>
      <button type="button" className="button" onClick={() => void clear()}>
        {t("Clear saved work")}
      </button>
    </>
  );
}
