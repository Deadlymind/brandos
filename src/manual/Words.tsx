"use client";
// Text that can be changed where it stands.
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";
import { cut } from "@/brand/model";

const flat = (text: string | null): string => (text ?? "").replace(/\s+/g, " ");

/** Puts another text into a field that somebody is writing in, without losing the place. */
function put(field: HTMLElement, text: string): void {
  const at = Math.min(getSelection()?.anchorOffset ?? text.length, text.length);
  field.textContent = text;
  if (document.activeElement === field && field.firstChild) getSelection()?.collapse(field.firstChild, at);
}

export function Words({ value, label, most, onChange, className, style, as: Tag = "p" }: { value: string; /** What it is, for screen readers. */ label: string; most: number; /** Missing when the text is only shown. */ onChange?: (value: string) => void; className?: string; style?: CSSProperties; as?: "p" | "span" | "strong" | "h2" }) {
  const own = useRef<HTMLElement>(null);
  // React writes the text once. From then on the field belongs to the person writing in it.
  const [begin] = useState(value);
  useLayoutEffect(() => {
    const field = own.current;
    if (field && onChange && flat(field.textContent) !== value) put(field, value);
  }, [value, onChange]);

  if (!onChange) return <Tag className={className} style={style}>{value}</Tag>;
  const take = (field: HTMLElement, composing: boolean) => {
    const text = flat(field.textContent);
    // Letters over the limit are dropped, but not while a sign is still being put together.
    if (text.length > most && !composing) put(field, cut(text, most));
    onChange(cut(text, most));
  };
  return (
    <Tag
      ref={(field: HTMLElement | null) => {
        own.current = field;
      }}
      className={`words ${className ?? ""}`}
      style={style}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      tabIndex={0}
      aria-label={label}
      spellCheck={false}
      onInput={(event) => take(event.currentTarget, (event.nativeEvent as InputEvent).isComposing)}
      onCompositionEnd={(event) => take(event.currentTarget, false)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === "Escape") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    >
      {begin}
    </Tag>
  );
}
