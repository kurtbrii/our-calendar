/**
 * The sidebar's label checkboxes. Ticking a label shows its entries on the calendar; the dot changes its color.
 *
 * Called from: app/page.tsx → Calendar → CalendarApp → LabelList
 */
import { useState, type CSSProperties } from "react";
import { SWATCHES, type Label } from "@/lib/labels";

type Props = {
  labels: Label[];
  /** Shows or hides a label on this device only. ex: onToggle("food") */
  onToggle: (id: string) => void;
  /** Saves a label's color for everyone. ex: onColor("stroll", "#7A4E63") */
  onColor: (id: string, color: string) => void;
};

export default function LabelList({ labels, onToggle, onColor }: Props) {
  const [picking, setPicking] = useState<string | null>(null);
  return (
    <section className="labels">
      <h2>Labels</h2>
      <ul>
        {labels.map((l) => (
          <li key={l.id} style={{ "--c": l.color } as CSSProperties}>
            <label className="label-row">
              <input type="checkbox" checked={l.visible} onChange={() => onToggle(l.id)} />
              {l.name}
            </label>
            <button className="swatch-toggle" aria-label={`${l.name} color`} aria-expanded={picking === l.id}
              onClick={() => setPicking(picking === l.id ? null : l.id)} />
            {picking === l.id && (
              <div className="swatches">
                {Object.entries(SWATCHES).map(([name, color]) => (
                  <button key={color} aria-label={name} title={name} aria-pressed={color === l.color} style={{ background: color }}
                    onClick={() => { onColor(l.id, color); setPicking(null); }} />
                ))}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
