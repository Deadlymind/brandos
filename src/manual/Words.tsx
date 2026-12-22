"use client";
// Text that can be changed where it stands.
import { type CSSProperties, useLayoutEffect, useRef, useState } from "react";

const flat = (text: string | null): string => (text ?? "").replace(/\s+/g, " ");

export function Words({ value, label, most, onChange, className, style, as: Tag = "p" }: { value: string; /** What it is, for screen readers. */ label: string; most: number; /** Missing when the text is only shown. */ onChange?: (value: string) => void; className?: string; style?: CSSProperties; as?: "p" | "span" | "strong" | "h2" }) {
  const own = useRef<HTMLElement>(null);
  // React writes the text once. From then on the field belongs to the person writing in it.
  const [begin] = useState(value);
  useLayoutEffect(() => {
    const field = own.current;
    if (!field || !onChange || flat(field.textContent) === value) return;
    field.textContent = value;
    if (document.activeElement !== field) return;
    getSelection()?.selectAllChildren(field);
    getSelection()?.collapseToEnd();
  }, [value, onChange]);

  if (!onChange) return <Tag className={className} style={style}>{value}</Tag>;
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
      onInput={(event) => onChange(flat(event.currentTarget.textContent).slice(0, most))}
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
