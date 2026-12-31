import type { Look, Mark } from "./chart";
import styles from "./odontogram.module.css";

/** One tooth may stand on a page without the chart, so each drawing brings its own paint. */
export const dressed = (className?: string) => className ? `${styles.paint} ${className}` : styles.paint;

/** Paint is named, never fixed here: the page that shows the chart decides what each name looks like. */
export const c = {
  ink: "var(--od-ink)", enamel: "var(--od-enamel)", root: "var(--od-root)", rootBack: "var(--od-root-back)", pulp: "var(--od-pulp)", gum: "var(--od-gum)", gumLine: "var(--od-gum-line)",
  bone: "var(--od-bone)", bad: "var(--od-bad)", badSoft: "var(--od-bad-soft)", dark: "var(--od-dark)", done: "var(--od-done)", doneSoft: "var(--od-done-soft)", plan: "var(--od-plan)", planSoft: "var(--od-plan-soft)",
  edge: "var(--od-edge)", shade: "var(--od-shade)", warm: "var(--od-enamel-warm)", body: "var(--od-enamel-body)", cool: "var(--od-enamel-cool)", rootShade: "var(--od-root-shade)",
  steel: "var(--od-steel)", steelSoft: "var(--od-steel-soft)", gold: "var(--od-gold)", stone: "var(--od-stone)",
};
export type Paint = { fill: string; stroke: string; strokeDasharray?: string };
/** How treatment looks: blue when it is there, amber and dashed when it is still to do, red edge when it must be replaced. */
export function workPaint(mark: Mark): Paint {
  if (mark.look === "plan") return { fill: c.planSoft, stroke: c.plan, strokeDasharray: "3.4 2.4" };
  const fills: Record<string, string> = { ceramic: "#e4eff7", pfm: "#e4eff7", zirconia: "#ffffff", composite: c.doneSoft, gic: c.doneSoft, amalgam: c.steel, metal: c.steel, gold: c.gold, temporary: c.enamel, fiber: c.enamel };
  const material = String(mark.entry.attributes?.material ?? "");
  return { fill: fills[material] ?? c.doneSoft, stroke: mark.look === "worn" ? c.bad : c.done, ...(material === "temporary" ? { strokeDasharray: "1.2 2.2" } : {}) };
}
export function facePaint(mark: Mark): Paint {
  if (mark.id === "caries") return Number(mark.entry.attributes?.icdas ?? 3) < 3 ? { fill: c.badSoft, stroke: c.bad } : { fill: c.bad, stroke: c.bad };
  if (mark.id === "wear") return { fill: c.stone, stroke: c.dark };
  if (mark.id === "watch") return { fill: c.planSoft, stroke: c.plan };
  if (mark.id === "sound") return { fill: "#ffffff", stroke: c.done };
  const paint = workPaint(mark);
  return mark.id === "existing" && mark.look !== "plan" && !mark.entry.attributes?.material ? { ...paint, fill: c.done } : paint;
}
export const at = (mark: Mark | undefined, key: string) => String(mark?.entry.attributes?.[key] ?? "");
export const blob = "M-1-.15C-1.05-.8-.45-1.05 0-.92C.35-1.1.95-.8.92-.2C1.1.3.7.85.25.86C-.1 1.08-.75.9-.84.42C-1 .25-1 .05-1-.15Z";
export const patch = "M-1 0C-1-.85-.7-1 0-1C.7-1 1-.85 1 0C1 .85.7 1 0 1C-.7 1-1 .85-1 0Z";

/** Two looks are the same when they show the same findings; the drawing is then left as it is. */
export const sameLook = (a: Look, b: Look) => a === b || a.bridge?.entry === b.bridge?.entry && a.bridge?.before === b.bridge?.before && a.bridge?.after === b.bridge?.after && a.denture?.before === b.denture?.before && a.denture?.after === b.denture?.after && (["marks", "faces", "regions"] as const).every(kind => {
  const [x, y] = [a[kind] as Record<string, Mark>, b[kind] as Record<string, Mark>], keys = Object.keys(x);
  return keys.length === Object.keys(y).length && keys.every(key => x[key]!.entry === y[key]?.entry);
});
/** Darkens a shape towards its edge, which makes it round. The strokes are cut off at the outline. */
export const Round = ({ id, d, tone, deep = 1, fine }: { id: string; d: string; tone: string; deep?: number; fine?: boolean | undefined }) => <g clipPath={`url(#${id})`} fill="none" stroke={tone} strokeLinejoin="round">
  <clipPath id={id}><path d={d} /></clipPath>
  {Array.from({ length: fine ? 22 : 7 }, (_, i) => { const s = 1 - i / (fine ? 22 : 7); return <path key={i} d={d} strokeWidth={14 * s ** 1.15 * deep} opacity={(.034 + (1 - s) * .077) * (fine ? .34 : 1)} />; })}
</g>;
