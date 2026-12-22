"use client";
// The controls of the column: a label, a field, and nothing around them.
import { type ReactNode, useId, useState } from "react";
import { cut } from "@/brand/model";

export function TextField({ label, value, most, lines = 1, hidden = false, onChange }: { label: string; value: string; most: number; lines?: number; /** For fields of a group that has one heading: the label is only read out. */ hidden?: boolean; onChange: (value: string) => void }) {
  const id = useId();
  // The visitor's words may run the other way than the language of the site.
  const field = { id, value, dir: "auto", maxLength: most, onChange: (event: { target: { value: string } }) => onChange(cut(event.target.value, most)) };
  return (
    <div className="field">
      <label htmlFor={id} className={hidden ? "only-read" : undefined}>
        {label}
      </label>
      {lines > 1 ? <textarea {...field} rows={lines} /> : <input {...field} type="text" autoComplete="off" spellCheck={false} />}
    </div>
  );
}

/** A slider with a field for the exact number. */
export function RangeField({ label, value, least, most, step, unit, onChange }: { label: string; value: number; least: number; most: number; step: number; unit: string; onChange: (value: number) => void }) {
  const id = useId();
  // Half-written numbers stay in the field and nowhere else.
  const [written, setWritten] = useState<string | null>(null);
  return (
    <div className="field range">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="range" min={least} max={most} step={step} value={value} aria-valuetext={`${value} ${unit}`} onChange={(event) => onChange(event.target.valueAsNumber)} />
      <span className="number">
        <input
          type="number"
          aria-label={label}
          min={least}
          max={most}
          step={step}
          value={written ?? value}
          onChange={(event) => {
            setWritten(event.target.value);
            const next = event.target.valueAsNumber;
            if (next >= least && next <= most) onChange(next);
          }}
          onBlur={(event) => {
            const next = event.target.valueAsNumber;
            if (Number.isFinite(next)) onChange(Math.min(most, Math.max(least, next)));
            setWritten(null);
          }}
        />
        <span aria-hidden="true">{unit}</span>
      </span>
    </div>
  );
}

/** One of several, shown rather than named. */
export function Tile({ group, label, checked, onPick, children, className = "" }: { group: string; label: string; checked: boolean; onPick: () => void; children: ReactNode; className?: string }) {
  return (
    <label className={`tile ${className}`} title={label}>
      <input type="radio" name={group} checked={checked} aria-label={label} onChange={onPick} />
      <span className="tile-face" aria-hidden="true">
        {children}
      </span>
    </label>
  );
}
