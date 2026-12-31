import { useId, type ReactNode } from "react";
import { anatomy, isFront, isRight, isUpper, view, type Anatomy } from "./anatomy";
import { facesGone } from "./catalog";
import { nothing, type Look, type Mark } from "./chart";
import type { OdontogramRegion, OdontogramSurface } from "./data-model";
import styles from "./odontogram.module.css";

/** One tooth may stand on a page without the chart, so each drawing brings its own paint. */
const dressed = (className?: string) => className ? `${styles.paint} ${className}` : styles.paint;

/** Paint is named, never fixed here: the page that shows the chart decides what each name looks like. */
const c = {
  ink: "var(--od-ink)", enamel: "var(--od-enamel)", root: "var(--od-root)", rootBack: "var(--od-root-back)", pulp: "var(--od-pulp)", gum: "var(--od-gum)", gumLine: "var(--od-gum-line)",
  bone: "var(--od-bone)", bad: "var(--od-bad)", badSoft: "var(--od-bad-soft)", dark: "var(--od-dark)", done: "var(--od-done)", doneSoft: "var(--od-done-soft)", plan: "var(--od-plan)", planSoft: "var(--od-plan-soft)",
  steel: "var(--od-steel)", steelSoft: "var(--od-steel-soft)", gold: "var(--od-gold)", stone: "var(--od-stone)",
};
type Paint = { fill: string; stroke: string; strokeDasharray?: string };
/** How treatment looks: blue when it is there, amber and dashed when it is still to do, red edge when it must be replaced. */
export function workPaint(mark: Mark): Paint {
  if (mark.look === "plan") return { fill: c.planSoft, stroke: c.plan, strokeDasharray: "3.4 2.4" };
  const fills: Record<string, string> = { ceramic: c.enamel, pfm: c.enamel, composite: c.doneSoft, gic: c.doneSoft, amalgam: c.steel, metal: c.steel, gold: c.gold, temporary: c.enamel, fiber: c.enamel };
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
const at = (mark: Mark | undefined, key: string) => String(mark?.entry.attributes?.[key] ?? "");
const blob = "M-1-.15C-1.05-.8-.45-1.05 0-.92C.35-1.1.95-.8.92-.2C1.1.3.7.85.25.86C-.1 1.08-.75.9-.84.42C-1 .25-1 .05-1-.15Z";
const patch = "M-1 0C-1-.85-.7-1 0-1C.7-1 1-.85 1 0C1 .85.7 1 0 1C-.7 1-1 .85-1 0Z";

/** Where a face shows on the front of the crown. The inner face is turned away and is only on the map. */
function spot(surface: OdontogramSurface, a: Anatomy): { x: number; y: number; rx: number; ry: number } | null {
  const half = a.width / 2, h = a.crownHeight;
  if (surface === "M") return { x: half - 1.5, y: h * .52, rx: half * .3, ry: h * .24 };
  if (surface === "D") return { x: -half + 1.5, y: h * .52, rx: half * .3, ry: h * .24 };
  if (surface === "B") return { x: 0, y: h * .4, rx: half * .34, ry: h * .2 };
  return surface === "L" ? null : { x: 0, y: h * .97, rx: half * .52, ry: h * .2 };
}

/** No tooth stands here: the gum lies flat. */
export const isFlat = (look: Look | undefined) => ["missing", "implant", "unerupted", "impacted"].some(id => look?.marks[id] && look.marks[id]!.look !== "plan");
export type ToothArtProps = {
  tooth: string; look?: Look; className?: string | undefined;
  /** Draw the gum and bone the tooth stands in, edge to edge with its neighbours. */
  bed?: boolean;
  /** Whether the place to the left and to the right, as seen on the page, is without a standing tooth. */
  gaps?: readonly [left: boolean, right: boolean];
  /** Show only this much, from the neck: [from, height]. */
  part?: readonly [from: number, height: number] | undefined; onRegion?: ((region: OdontogramRegion) => void) | undefined; region?: OdontogramRegion | null | undefined; regionLabel?: (region: OdontogramRegion) => string;
};
export function ToothArt({ tooth, look = nothing, className, bed = true, gaps = [false, false], part, onRegion, region, regionLabel }: ToothArtProps) {
  const uid = useId().replace(/[^\w-]/g, ""), a = anatomy(tooth), { marks: m, faces, regions, bridge } = look;
  const half = a.width / 2, h = a.crownHeight, L = a.rootLength, up = isUpper(tooth), flipX = isRight(tooth) ? 1 : -1, flipY = up ? 1 : -1;
  const there = (id: string) => (m[id] && m[id]!.look !== "plan" ? m[id] : undefined);
  const missing = there("missing"), implant = m.implant, buried = there("unerupted") ?? there("impacted"), erupting = there("erupting"), remnant = there("remnant"), broken = at(m.fracture, "form") === "break";
  const gone = !!missing || implant?.look === "done" || implant?.look === "worn", flat = isFlat(look), crownless = gone || !!remnant;
  const recede = there("recession") ? 5 * Number(at(m.recession, "grade") || 1) : 0, loss = there("boneLoss") ? L * [.24, .24, .42, .62][Number(at(m.boneLoss, "grade") || 1)]! : 0;
  const pulpitis = there("pulpitis"), canal = m.rootCanal, crownMark = m.crown, top = -view.rootRoom;
  const fronts = a.roots.filter(root => !root.behind), tips = fronts.map(root => root.tip);

  // Gum and bone meet the neighbours at the same height on either side; beside a gap the papilla is lost.
  const [far, near] = flipX > 0 ? gaps : [gaps[1], gaps[0]], low = (gap: boolean) => flat || gap;
  const margin = flat ? 1.5 : -1.5 - recede, crest = flat ? -8 : -7 - loss, papilla = (gap: boolean) => low(gap) ? 1 : 9, crestSide = (gap: boolean) => low(gap) ? Math.min(-8, -2.5 - loss * .92) : -2.5 - loss * .92;
  const hill = (side: (gap: boolean) => number, middle: number, w: number, reach: number) => {
    const [d, e] = [side(far), side(near)];
    return `M${-half - reach} ${top}V${d}${flat ? `Q0 ${middle + 3} ${half + reach} ${e}` : `C${-half + 5} ${d} ${-w - .5} ${d - 3} ${-w + .6} ${middle + 2.6}Q${-w * .66} ${middle - 1.5} 0 ${middle - 1.5}Q${w * .66} ${middle - 1.5} ${w - .6} ${middle + 2.6}C${w + .5} ${e - 3} ${half - 5} ${e} ${half + reach} ${e}`}V${top}Z`;
  };
  const line = (d: string, props: object) => <path d={d.replace(/^M\S+ \S+V/, `M${-half - 1} `).replace(/V\S+Z$/, "")} fill="none" {...props} />;
  // Bone reaches further than the gum behind it, or the gum would shine through as a thin line between teeth.
  const gum = hill(papilla, margin, a.neck, 1), bone = hill(crestSide, crest, a.neck + 1, 1.8);

  const canals = (fill: string, stroke = "none", from = -L - 9, dash?: string) => <g clipPath={`url(#${uid}c)`} fill={fill} stroke={stroke} strokeWidth="1.3" strokeDasharray={dash}>
    <clipPath id={`${uid}c`}><rect x={-half - 8} y={from} width={a.width + 16} height={-from + 60} /></clipPath>
    {a.roots.map((root, i) => <path key={i} d={root.canal} opacity={root.behind ? .7 : 1} />)}
  </g>;
  const cap = (paint: Paint, extra?: ReactNode) => <g strokeLinejoin="round"><path d={a.crown} {...paint} fillOpacity={paint.fill === c.planSoft ? .6 : 1} strokeWidth="2.4" />{extra}</g>;
  const crownPaint = crownMark && workPaint(crownMark), bridgePaint = bridge && workPaint(bridge);
  const pontic = !!bridge && gone && implant === undefined, collar = (mark: Mark) => at(mark, "material") === "pfm" && mark.look !== "plan" ? <path d={a.crown} fill={c.steel} clipPath={`url(#${uid}n)`} /> : null;

  const body = <>
    {a.roots.filter(root => root.behind).map((root, i) => <path key={i} d={root.d} fill={c.rootBack} stroke={c.ink} strokeWidth="1" />)}
    {fronts.filter(root => root.d).map((root, i) => <path key={i} d={root.d} fill={c.root} stroke={c.ink} strokeWidth="1.3" strokeLinejoin="round" />)}
    {!remnant && <path d={a.crown} fill={there("discolored") ? c.stone : c.enamel} stroke={c.ink} strokeWidth="1.5" strokeLinejoin="round" />}
    {/* The nerve, or what took its place. */}
    {canal?.look === "done" || canal?.look === "worn" ? <>
      <path d={a.chamber} fill={c.doneSoft} />{canals(c.done, canal.look === "worn" ? c.bad : "none", at(canal, "quality") === "short" ? -L * .58 : undefined)}
      {at(canal, "quality") === "short" && canals("none", c.bad, undefined, "1.6 1.8")}
      {at(canal, "quality") === "over" && tips.map(([x, y]) => <path key={x} d={`M${x} ${y + 4}L${x + 1} ${y - 4}`} stroke={c.done} strokeWidth="2.6" strokeLinecap="round" />)}
    </> : <>
      {canals(pulpitis ? (at(pulpitis, "stage") === "necrosis" ? c.dark : at(pulpitis, "stage") === "reversible" ? c.badSoft : c.bad) : c.pulp, at(pulpitis, "stage") === "reversible" ? c.bad : "none")}
      {!remnant && <path d={a.chamber} fill={pulpitis ? (at(pulpitis, "stage") === "necrosis" ? c.dark : at(pulpitis, "stage") === "reversible" ? c.badSoft : c.bad) : c.pulp} stroke={at(pulpitis, "stage") === "reversible" ? c.bad : "none"} strokeWidth="1.3" />}
      {canal?.look === "plan" && <>{canals(c.planSoft, c.plan, undefined, "2.4 1.8")}<path d={a.chamber} fill={c.planSoft} stroke={c.plan} strokeWidth="1.3" strokeDasharray="2.4 1.8" /></>}
    </>}
  </>;

  const front = !crownless && !buried && <g clipPath={`url(#${uid}k)`}>
    {there("hypoplasia") && [[-.42, .3, .2], [.2, .22, .15], [.36, .62, .2], [-.18, .72, .16]].map(([x, y, r]) => <path key={x} d={blob} transform={`translate(${x! * half} ${y! * h}) scale(${r! * half} ${r! * half * .7})`} fill={c.stone} stroke={c.dark} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
    {faces.B?.id === "veneer" && <path d={a.crown} transform={`translate(0 ${h * .1}) scale(.84 .84)`} {...workPaint(faces.B)} strokeWidth="2" />}
    {(Object.entries(faces) as [OdontogramSurface, Mark][]).map(([surface, mark]) => {
      const place = spot(surface, a), paint = facePaint(mark);
      if (!place || mark.id === "veneer" || mark.id === "sound") return null;
      const { x, y, rx, ry } = place;
      if (mark.id === "sealant") return <path key={surface} d={`M${-half * .6} ${h * .9}Q0 ${h * .8} ${half * .6} ${h * .9}`} fill="none" stroke={paint.stroke} strokeWidth="3" strokeLinecap="round" />;
      if (mark.id === "wear") return surface === "B" ? <path key={surface} d={`M${-a.neck * .78} 1Q0 -4 ${a.neck * .78} 1Q0 8 ${-a.neck * .78} 1Z`} {...paint} strokeWidth="1.3" />
        : <path key={surface} d={surface === "M" || surface === "D" ? patch : `M${-1} -.1Q-.5 -.5 0 -.2T1 -.1V2H-1Z`} transform={`translate(${x} ${y}) scale(${surface === "M" || surface === "D" ? rx : half} ${ry})`} {...paint} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />;
      if (mark.id === "caries") return <g key={surface} transform={`translate(${x} ${y})`}><path d={blob} transform={`scale(${rx * 1.18} ${ry * 1.18})`} fill={c.badSoft} /><path d={blob} transform={`scale(${rx * .8} ${ry * .8})`} {...paint} strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
        {Number(at(mark, "icdas")) > 4 && <path d={blob} transform={`scale(${rx * .42} ${ry * .42})`} fill={c.dark} />}{at(mark, "origin") === "recurrent" && <path d={patch} transform={`scale(${rx * 1.25} ${ry * 1.25})`} fill="none" stroke={c.done} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />}</g>;
      return <path key={surface} d={patch} transform={`translate(${x} ${y}) scale(${rx} ${ry})`} {...paint} strokeWidth="1.8" vectorEffect="non-scaling-stroke" />;
    })}
  </g>;
  const decay = (where: OdontogramRegion, mark: Mark) => {
    const [x, y, r] = where === "crown" ? [half * .5, h * .3, half * .32] : [a.neck * .72, -9, 5.4];
    return mark.id === "caries" ? <g transform={`translate(${x} ${y})`} clipPath={undefined}><path d={blob} transform={`scale(${r * 1.3} ${r * 1.2})`} fill={c.badSoft} /><path d={blob} transform={`scale(${r * .9})`} fill={c.bad} /></g> : <path d={patch} transform={`translate(${x} ${y}) scale(${r})`} {...facePaint(mark)} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />;
  };
  // A buried tooth is turned about its own middle and kept inside its place.
  const lie = (turn: number, room: number) => { const s = Math.min(.6, Math.max(.36, room)), lean = Math.sin(turn * Math.PI / 180) * (L - h) / 2 * s; return `translate(${-lean} ${-31 + Math.cos(turn * Math.PI / 180) * (L - h) / 2 * s}) rotate(${turn}) scale(${s})`; };
  const tilted = (a.width - 2) / ((L + h) * .74 + a.width * .45), across = (a.width - 2) / (L + h);
  const moved = buried ? (there("impacted") ? { mesial: lie(-48, tilted), distal: lie(48, tilted), horizontal: lie(-90, across), vertical: "translate(0 -25) scale(.62)" }[at(m.impacted, "tilt") || "mesial"] : "translate(0 -25) scale(.62)") : erupting ? "translate(0 -11) scale(.88)" : there("displaced") && ["extruded", "intruded"].includes(at(m.displaced, "way")) ? `translate(0 ${at(m.displaced, "way") === "extruded" ? 4.5 : -6})` : undefined;
  const zone = (where: OdontogramRegion, y: number, height: number) => <rect key={where} className="od-zone" x={-half} y={y} width={a.width} height={height} fill="transparent" data-selected={region === where || undefined}
    role="button" tabIndex={-1} aria-label={regionLabel?.(where)} aria-pressed={region === where} onClick={() => onRegion?.(where)} />;

  return <svg className={dressed(className)} viewBox={part ? `${-half} ${part[0]} ${a.width} ${part[1]}` : `${-half} ${up ? top : -view.crownRoom} ${a.width} ${view.rootRoom + view.crownRoom}`} aria-hidden={onRegion ? undefined : true}>
    <g transform={`scale(${flipX} ${flipY})`}>
      <clipPath id={`${uid}k`}><path d={a.crown} /></clipPath>
      <clipPath id={`${uid}n`}><rect x={-half} y={-6} width={a.width} height={10.5} /></clipPath>
      {/* What a break left standing. */}
      <clipPath id={`${uid}b`}><path d={remnant ? `M${-half - 9} ${top - 9}H${half + 9}V4L${a.neck * .6} 1.5L${a.neck * .24} 6L${-a.neck * .2} 1L${-a.neck * .6} 5.5L${-half - 9} 2Z` : `M${-half - 9} ${top - 9}H${half + 9}V${h * .3}L${half * .62} ${h * .36}L${half * .5} ${h * .54}L${half * .2} ${h * .58}L${half * .12} ${h * .8}L${-half * .12} ${h + 9}H${-half - 9}Z`} /></clipPath>
      {bed && <>
        <path d={gum} fill={c.gum} /><path d={bone} fill={c.bone} />
        {line(bone, loss ? { stroke: c.bad, strokeWidth: 1.6 } : { stroke: c.gumLine, strokeWidth: .9, opacity: .7 })}
      </>}
      {there("periapical") && tips.map(([x, y]) => <g key={x}><circle cx={x} cy={y + .5} r="7.6" fill={c.badSoft} stroke={c.bad} strokeWidth="1.6" /><circle cx={x} cy={y - .6} r="3.4" fill={c.bad} /></g>)}
      {there("periapical") && at(m.periapical, "form") === "abscess" && <><path d={`M${tips[0]![0] + 5} ${tips[0]![1] + 5}C${half * .7} ${-L * .7} ${half * .2} ${-L * .5} ${half * .82} -12`} fill="none" stroke={c.bad} strokeWidth="2" strokeLinecap="round" strokeDasharray=".1 3.4" /><circle cx={half * .82} cy="-9.5" r="2.8" fill={c.bad} stroke={c.badSoft} strokeWidth="1.2" /></>}

      {missing && !bridge && !m.denture && !implant && <g opacity=".5" fill="none" stroke={c.ink} strokeWidth="1.3" strokeDasharray=".1 3" strokeLinecap="round">{at(missing, "space") !== "closed" && <>{fronts.filter(root => root.d).map((root, i) => <path key={i} d={root.d} />)}<path d={a.crown} stroke="var(--od-on-mouth)" /></>}</g>}
      {missing && at(missing, "space") === "closed" && <path d={`M${-half + 2} ${h * .5}H-3M-7 ${h * .5 - 4}L-3 ${h * .5}L-7 ${h * .5 + 4}M${half - 2} ${h * .5}H3M7 ${h * .5 - 4}L3 ${h * .5}L7 ${h * .5 + 4}`} fill="none" stroke="var(--od-on-mouth)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}

      {!gone && <g transform={moved} opacity={buried || (m.extraction && !remnant) ? .72 : 1}>
        <g clipPath={remnant || broken ? `url(#${uid}b)` : undefined}>{body}{front}
          {there("caries") && !crownless && decay(m.caries!.entry.target.region ?? "crown", m.caries!)}
          {there("caries") && remnant && decay("root", m.caries!)}
          {(Object.entries(regions) as [OdontogramRegion, Mark][]).map(([where, mark]) => <g key={where}>{decay(where, mark)}</g>)}
        </g>
        {(remnant || broken) && <path d={remnant ? `M${-a.neck - 1} 3L${-a.neck * .6} 5.5L${-a.neck * .2} 1L${a.neck * .24} 6L${a.neck * .6} 1.5L${a.neck + 1} 4` : `M${half * .92} ${h * .3}L${half * .62} ${h * .36}L${half * .5} ${h * .54}L${half * .2} ${h * .58}L${half * .12} ${h * .8}L${-half * .02} ${h * .97}`} fill="none" stroke={remnant ? c.ink : c.bad} strokeWidth={remnant ? 1.5 : 2.2} strokeLinejoin="round" strokeLinecap="round" />}
        {m.post && <g strokeWidth="1.5" stroke={workPaint(m.post).stroke} strokeDasharray={workPaint(m.post).strokeDasharray} fill={workPaint(m.post).fill}>
          {fronts.slice(-1).map(({ tip: [x] }) => { const s = a.fork ? a.neck * .5 : 0, e = s + (x - s) * .55; return <path key={x} d={`M${s - 5} ${h * .4}L${s - 4} ${h * .08}L${s - 2.6} -2L${e - 1.7} ${-L * .6}Q${e} ${-L * .64} ${e + 1.7} ${-L * .6}L${s + 2.6} -2L${s + 4} ${h * .08}L${s + 5} ${h * .4}Z`} strokeLinejoin="round" />; })}</g>}
        {m.apicoectomy && tips.map(([x, y]) => <g key={x}><rect x={x - 8} y={y - 4} width="16" height="11" fill={c.bone} opacity={m.apicoectomy!.look === "plan" ? 0 : 1} /><path d={`M${x - 7} ${y + 7}H${x + 7}`} stroke={workPaint(m.apicoectomy!).stroke} strokeDasharray={workPaint(m.apicoectomy!).strokeDasharray} strokeWidth="2.4" strokeLinecap="round" /></g>)}
        {crownPaint && !remnant && cap(crownPaint, collar(crownMark!))}
      </g>}

      {/* What marks an impacted tooth from one that is merely on its way: the follicle that keeps it. */}
      {there("impacted") && <ellipse cy="-30.5" rx={half - 1.6} ry="21" fill="none" stroke={c.bad} strokeWidth="1.7" strokeDasharray="3 2.6" />}
      {implant && <g stroke={workPaint(implant).stroke} strokeDasharray={workPaint(implant).strokeDasharray} strokeLinejoin="round" strokeWidth="1.5">
        <path d="M-6.5 -3L-6 -33Q-5.4 -42 0 -43Q5.4 -42 6 -33L6.5 -3Z" fill={implant.look === "plan" ? c.planSoft : c.steelSoft} />
        <path d="M-7.6 -9L7.6 -12.4M-7.4 -15.4L7.4 -18.8M-7.2 -21.8L7.2 -25.2M-6.8 -28.2L6.8 -31.6M-5.6 -34.6L5.6 -38" fill="none" strokeWidth="1.8" strokeDasharray="none" strokeLinecap="round" />
        <path d={crownMark || bridge ? "M-5 -3H5L4 7H-4Z" : "M-8 -3H8L7 3.5Q0 7 -7 3.5Z"} fill={implant.look === "plan" ? c.planSoft : c.steel} />
      </g>}
      {gone && crownPaint && cap(crownPaint, collar(crownMark!))}
      {bridgePaint && <>
        <g strokeWidth="2.2" stroke={bridgePaint.stroke} fill={bridgePaint.fill} strokeDasharray={bridgePaint.strokeDasharray}>{bridge!.before && <path d={flipX > 0 ? `M${-half} ${h * .4}H${-half * .7}V${h * .66}H${-half}` : `M${half} ${h * .4}H${half * .7}V${h * .66}H${half}`} />}{bridge!.after && <path d={flipX > 0 ? `M${half} ${h * .4}H${half * .7}V${h * .66}H${half}` : `M${-half} ${h * .4}H${-half * .7}V${h * .66}H${-half}`} />}</g>
        <g transform={pontic ? "translate(0 1.5)" : undefined}>{cap(bridgePaint, collar(bridge!))}</g>
      </>}
      {m.denture && <g strokeLinejoin="round">{gone ? <><path d={a.crown} {...workPaint(m.denture)} strokeWidth="2" /><path d={`M${-half} 1Q0 -5 ${half} 1V9Q${half * .5} 5 0 9Q${-half * .5} 5 ${-half} 9Z`} fill={m.denture.look === "plan" ? c.planSoft : c.gumLine} stroke={workPaint(m.denture).stroke} strokeWidth="1.6" strokeDasharray={workPaint(m.denture).strokeDasharray} /></>
        : <path d={`M${half * .86} ${h * .62}C${half * .4} ${h * .28} ${-half * .5} ${h * .28} ${-half * .8} ${h * .5}M${half * .86} ${h * .62}V${h * .2}`} fill="none" stroke={workPaint(m.denture).stroke} strokeWidth="3" strokeLinecap="round" />}</g>}

      {bed && !gone && !buried && <path d={gum} fill={there("periodontitis") ? c.bad : c.gum} opacity={there("periodontitis") ? .3 : .34} clipPath={`url(#${uid}g)`} />}
      <clipPath id={`${uid}g`}><rect x={-half - 1} y={Math.min(crestSide(far), crestSide(near)) - 1} width={a.width + 2} height="60" /></clipPath>
      {bed && loss > 0 && line(bone, { stroke: c.bad, strokeWidth: 1.6, strokeDasharray: "2.6 2" })}
      {bed && line(gum, there("periodontitis") ? { stroke: c.bad, strokeWidth: 2.6 } : { stroke: c.gumLine, strokeWidth: 1.6 })}
      {there("periodontitis") && [-1, 1].map(side => <path key={side} d={`M${side * (a.neck + 2)} 4C${side * (a.neck + 4)} -4 ${side * (a.neck + 1)} -13 ${side * (a.neck - 1.5)} -19C${side * (a.neck - .5)} -10 ${side * a.neck} -3 ${side * (a.neck - .5)} 1Z`} fill={c.bad} />)}
      {recede > 0 && <path d={`M${-a.neck * .3} ${-3.4 - recede}H${a.neck * .3}M0 ${-3.4 - recede}V-3M${-a.neck * .3} -3H${a.neck * .3}`} stroke={c.bad} strokeWidth="1.7" fill="none" strokeLinecap="round" />}
      {there("calculus") && !crownless && <path d={`M${-a.neck - 1.4} 5C${-a.neck - 1} -1 ${-a.neck * .6} -5 0 -5S${a.neck + 1} -1 ${a.neck + 1.4} 5C${a.neck * .9} 7 ${a.neck * .74} 3 ${a.neck * .5} 4.6S${a.neck * .2} 1.6 0 3S${-a.neck * .3} 5 ${-a.neck * .5} 3.4S${-a.neck * .9} 8 ${-a.neck - 1.4} 5Z`} fill={c.gold} stroke={c.dark} strokeWidth="1.1" strokeLinejoin="round" />}
      {m.bracket && !crownless && <g stroke={workPaint(m.bracket).stroke} strokeDasharray={workPaint(m.bracket).strokeDasharray}><path d={`M${-half} ${h * .46}H${half}`} strokeWidth="1.8" /><rect x="-6" y={h * .46 - 5} width="12" height="10" fill={m.bracket.look === "plan" ? c.planSoft : c.steelSoft} strokeWidth="1.8" /></g>}
      {/* On a buried tooth these move up to where it lies. */}
      <g transform={buried ? `translate(0 ${-29 - h * .5})` : undefined}>
      {m.fracture && !broken && !gone && (() => {
        const d = m.fracture!.entry.target.region === "root" ? `M${-a.neck - 2} ${-L * .4}L${-a.neck * .4} ${-L * .52}L${a.neck * .1} ${-L * .4}L${a.neck * .5} ${-L * .53}L${a.neck + 2} ${-L * .42}` : `M${-half * .1} -4L${half * .16} ${h * .2}L${-half * .14} ${h * .42}L${half * .22} ${h * .64}L${half * .02} ${h * .98}`;
        return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={c.enamel} strokeWidth="5" /><path d={d} stroke={c.bad} strokeWidth="2.2" /></g>;
      })()}
      {m.furcation && a.fork && !gone && (() => {
        const g = Number(at(m.furcation, "grade") || 1), y = -a.fork * .8;
        return <path d={g === 1 ? `M-6 ${y + 4}L0 ${y - 6}L6 ${y + 4}` : `M-6.4 ${y + 4}L0 ${y - 6.6}L6.4 ${y + 4}Z`} fill={g === 3 ? c.bad : g === 2 ? c.enamel : "none"} stroke={c.bad} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />;
      })()}
      {there("supernumerary") && !gone && <path d={`M${half * .3} ${top + 7}q5 -4.5 10 0q-.4 8 -2 11q1.2 7 -3 13q-4.2 -6 -3 -13q-1.6 -3 -2 -11Z`} transform={`translate(${-half * .34} 0)`} fill={c.enamel} stroke={c.bad} strokeWidth="1.7" strokeLinejoin="round" />}
      {there("displaced") && !gone && (() => {
        const way = at(m.displaced, "way") || "mesial", y = h * .5;
        const d = { mesial: `M-8 ${y}H8M3 ${y - 5}L8 ${y}L3 ${y + 5}`, distal: `M8 ${y}H-8M-3 ${y - 5}L-8 ${y}L-3 ${y + 5}`, rotated: `M-7 ${y + 2}A7.4 7.4 0 1 1 1 ${y + 7.4}M-10.6 ${y - 2}L-7 ${y + 2.4}L-2.6 ${y - 1}`, extruded: `M0 ${y - 8}V${y + 8}M-5 ${y + 3}L0 ${y + 8}L5 ${y + 3}`, intruded: `M0 ${y + 8}V${y - 8}M-5 ${y - 3}L0 ${y - 8}L5 ${y - 3}`, buccal: `M-6 ${y}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-.6 ${y}h1.2`, lingual: `M-6 ${y}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-4 ${y - 4}L4 ${y + 4}M4 ${y - 4}L-4 ${y + 4}` }[way]!;
        return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={c.enamel} strokeWidth="5.4" /><path d={d} stroke={c.bad} strokeWidth="2.3" /></g>;
      })()}
      {m.extraction && !gone && (() => {
        const w = half * .5, d = `M${-w} ${h * .84}L${w} ${h * .14}M${w} ${h * .84}L${-w} ${h * .14}`;
        return <g strokeLinecap="round"><path d={d} stroke={c.enamel} strokeWidth="6" /><path d={d} stroke={c.bad} strokeWidth="3" /></g>;
      })()}
      </g>
    </g>
    {m.mobility && !gone && (() => {
      const g = Number(at(m.mobility, "grade") || 1), y = h * .56 * flipY;
      return <g fontSize="13" fontWeight="700" textAnchor="middle"><text y={y + 4.6} stroke={c.enamel} strokeWidth="5" strokeLinejoin="round" fill={c.enamel}>{"I".repeat(g)}</text><text y={y + 4.6} fill={c.bad}>{"I".repeat(g)}</text>
        {[-1, 1].map(side => <path key={side} d={`M${side * (half - 7)} ${y - 7}Q${side * (half - 3.4)} ${y} ${side * (half - 7)} ${y + 7}`} fill="none" stroke={c.bad} strokeWidth="2" strokeLinecap="round" />)}</g>;
    })()}
    {onRegion && !gone && <g transform={`scale(${flipX} ${flipY})`}>{zone("root", top, view.rootRoom - 2)}{zone("crown", -2, view.crownRoom + 2)}</g>}
  </svg>;
}

/** The five faces from the biting side, cheek outwards. Each one is a button. */
export function FaceMap({ tooth, look = nothing, className, letters, disabled, label, onFace, onClear }: {
  tooth: string; look?: Look; className?: string | undefined; letters?: boolean; disabled?: boolean; label?: (surface: OdontogramSurface, mark?: Mark) => string; onFace?: (surface: OdontogramSurface) => void; onClear?: (surface: OdontogramSurface) => void;
}) {
  const uid = useId().replace(/[^\w-]/g, ""), a = anatomy(tooth), x = a.width / 2, y = view.table / 2, up = isUpper(tooth), flipX = isRight(tooth) ? 1 : -1, flipY = up ? 1 : -1, front = isFront(tooth);
  const blank = facesGone.some(id => look.marks[id] && look.marks[id]!.look !== "plan"), off = disabled || blank, d = a.depth / 2, ix = x * (front ? .46 : .5), iy = d * (front ? .3 : .46), cy = front ? -d * .22 : 0;
  // Four wedges meet in the middle; the outline of the tooth trims them and the biting face lies on top.
  const wedge: Record<string, string> = {
    B: `M${-x - 3} ${-y}H${x + 3}L${ix} ${cy - iy}H${-ix}Z`, L: `M${-x - 3} ${y}H${x + 3}L${ix} ${cy + iy}H${-ix}Z`,
    M: `M${x + 3} ${-y}V${y}L${ix} ${cy + iy}V${cy - iy}Z`, D: `M${-x - 3} ${-y}V${y}L${-ix} ${cy + iy}V${cy - iy}Z`,
  };
  const centre = `M${-ix} ${cy - iy}Q0 ${cy - iy * 1.25} ${ix} ${cy - iy}Q${ix * 1.12} ${cy} ${ix} ${cy + iy}Q0 ${cy + iy * 1.25} ${-ix} ${cy + iy}Q${-ix * 1.12} ${cy} ${-ix} ${cy - iy}Z`;
  const middle = (front ? "I" : "O") as OdontogramSurface, crown = look.marks.crown ?? look.bridge;
  const places: Record<string, [number, number]> = { B: [0, front ? -d * .74 : -d * .7], L: [0, front ? d * .42 : d * .7], M: [x * .72, cy], D: [-x * .72, cy], [middle]: [0, cy] };
  const face = (surface: OdontogramSurface, path: string) => {
    const mark = look.faces[surface], paint = mark && facePaint(mark), press = off ? { "aria-disabled": true } : {
      role: "button", tabIndex: 0, "aria-pressed": !!mark, onClick: () => onFace?.(surface),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " " || event.code === "Space") { event.preventDefault(); onFace?.(surface); }
        if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); onClear?.(surface); }
      },
    };
    const label_ = label?.(surface, mark);
    return <path key={surface} d={path} className="od-face" data-surface={`${tooth}-${surface}`} data-mark={mark?.id} fill={mark?.id === "sealant" ? "#ffffff" : paint?.fill ?? "#ffffff"} stroke="var(--od-face-line)" strokeWidth=".9" strokeLinejoin="round" aria-label={label_} {...press}>{label_ && <title>{label_}</title>}</path>;
  };
  return <svg className={dressed(className)} viewBox={`${-x} ${-y} ${a.width} ${view.table}`} data-off={off || undefined} role="group">
    <g transform={`scale(${flipX} ${flipY})`} opacity={blank && !crown ? .28 : 1}>
      <clipPath id={`${uid}o`}><path d={a.outline} /></clipPath>
      <g clipPath={`url(#${uid}o)`}>{(["B", "L", "M", "D"] as const).map(surface => face(surface, wedge[surface]!))}{face(middle, centre)}</g>
      <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {(Object.entries(look.faces) as [OdontogramSurface, Mark][]).map(([surface, mark]) => {
          const [px, py] = places[surface]!, paint = facePaint(mark), side = surface === "M" || surface === "D";
          if (mark.id === "caries" && Number(at(mark, "icdas")) > 4) return <path key={surface} d={blob} transform={`translate(${px} ${py}) scale(${side ? 2.8 : 4.6} ${side ? 4.4 : 2.8})`} fill={c.dark} />;
          if (mark.id === "sound") return <path key={surface} d="M-3 0l2 2.6l4 -5" transform={`translate(${px} ${py}) scale(${flipX} ${flipY})`} stroke={c.done} strokeWidth="1.7" />;
          if (mark.id === "wear") return <path key={surface} d={`M${px - 4} ${py + 2}l3 -4M${px} ${py + 2}l3 -4`} stroke={c.dark} strokeWidth="1.3" />;
          return paint.strokeDasharray || mark.look === "worn" || mark.id === "inlayOnlay" ? <path key={surface} d={surface === middle ? centre : wedge[surface]} clipPath={`url(#${uid}o)`} stroke={paint.stroke} strokeDasharray={paint.strokeDasharray} strokeWidth="2.4" /> : null;
        })}
        {!crown && !front && <path d={a.fissures} stroke={look.faces[middle]?.id === "sealant" ? facePaint(look.faces[middle]!).stroke : "var(--od-fissure)"} strokeWidth={look.faces[middle]?.id === "sealant" ? 2.6 : 1} opacity={look.faces[middle] && look.faces[middle]!.id !== "sealant" ? .35 : 1} />}
        <path d={a.outline} stroke={crown ? workPaint(crown).stroke : c.ink} strokeWidth={crown ? 2.8 : 1.4} strokeDasharray={crown ? workPaint(crown).strokeDasharray : undefined} fill={crown && crown.look !== "plan" ? workPaint(crown).fill : "none"} fillOpacity={crown ? .55 : undefined} />
        {crown && !front && <path d={a.fissures} stroke={workPaint(crown).stroke} strokeWidth="1" opacity=".6" />}
        {look.bridge && [look.bridge.before && -1, look.bridge.after && 1].filter(Boolean).map(side => { const paint = workPaint(look.bridge!), s = Number(side) * flipX; return <path key={s} d={`M${s * x} ${cy - 3.4}H${s * x * .84}V${cy + 3.4}H${s * x}Z`} fill={paint.fill} stroke={paint.stroke} strokeWidth="2" strokeDasharray={paint.strokeDasharray} />; })}
      </g>
    </g>
    {letters && !blank && <g pointerEvents="none" fontSize="6" fontWeight="600" textAnchor="middle">{Object.entries(places).map(([surface, [px, py]]) => {
      const mark = look.faces[surface as OdontogramSurface], dark = mark && ["caries", "existing"].includes(mark.id) && [c.bad, c.done, c.steel].includes(facePaint(mark).fill);
      return <text key={surface} x={px * flipX} y={py * flipY + 2.1} fill={dark ? c.enamel : c.ink}>{surface}</text>;
    })}</g>}
  </svg>;
}
