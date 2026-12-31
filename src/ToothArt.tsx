import { memo, useId, type ReactNode } from "react";
import { anatomy, isFront, isRight, isUpper, view, type Anatomy } from "./anatomy";
import { nothing, type Look, type Mark } from "./chart";
import type { OdontogramRegion, OdontogramSurface } from "./data-model";
import { at, blob, c, dressed, facePaint, patch, Round, sameLook, workPaint, type Paint } from "./paint";

/** Where a face shows on the front of the crown. The inner face is turned away and is only on the map. */
function spot(surface: OdontogramSurface, a: Anatomy): { x: number; y: number; rx: number; ry: number } | null {
  const half = a.width / 2, h = a.crownHeight;
  if (surface === "M") return { x: half - .5, y: h * .56, rx: half * .3, ry: h * .2 };
  if (surface === "D") return { x: -half + .5, y: h * .56, rx: half * .3, ry: h * .2 };
  if (surface === "B") return { x: 0, y: h * .42, rx: half * .34, ry: h * .17 };
  return surface === "L" ? null : { x: 0, y: h * (a.back ? .84 : .96), rx: half * .46, ry: h * .2 };
}
/** What a filling looks like from the front: a box from the biting edge past the contact, a bowl in the biting face, or a patch. */
function filled(surface: OdontogramSurface, a: Anatomy, front: boolean): string {
  const half = a.width / 2, h = a.crownHeight, s = surface === "M" ? 1 : -1;
  if (surface === "B") return `M${-half * .36} ${h * .4}C${-half * .38} ${h * .24} ${-half * .2} ${h * .22} 0 ${h * .23}S${half * .38} ${h * .24} ${half * .36} ${h * .4}S${half * .2} ${h * .56} 0 ${h * .56}S${-half * .34} ${h * .56} ${-half * .36} ${h * .4}Z`;
  if (surface === "I" || surface === "O") return front ? `M${-half - 2} ${h * .86}Q0 ${h * .76} ${half + 2} ${h * .86}V${h + 4}H${-half - 2}Z` : `M${-half * .5} ${h + 4}L${-half * .44} ${h * .66}Q${-half * .42} ${h * .56} ${-half * .28} ${h * .57}Q0 ${h * .62} ${half * .28} ${h * .57}Q${half * .42} ${h * .56} ${half * .44} ${h * .66}L${half * .5} ${h + 4}Z`;
  return front ? `M${s * (half + 3)} ${h * .3}C${s * half * .62} ${h * .34} ${s * half * .54} ${h * .5} ${s * half * .56} ${h * .64}S${s * half * .7} ${h * .82} ${s * (half + 3)} ${h * .82}Z`
    : `M${s * (half + 3)} ${h * .36}H${s * half * .78}Q${s * half * .62} ${h * .36} ${s * half * .6} ${h * .48}L${s * half * .5} ${h + 4}H${s * (half + 3)}Z`;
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
const none = [false, false] as const;
export function ToothArt({ tooth, look = nothing, className, bed = true, gaps = none, part, onRegion, region, regionLabel }: ToothArtProps) {
  const a = anatomy(tooth), half = a.width / 2, up = isUpper(tooth);
  const zone = (where: OdontogramRegion, y: number, height: number) => <rect key={where} className="od-zone" x={-half} y={y} width={a.width} height={height} fill="transparent" data-selected={region === where || undefined}
    role="button" tabIndex={-1} aria-label={regionLabel?.(where)} aria-pressed={region === where} onClick={() => onRegion?.(where)} />;
  return <svg className={dressed(className)} viewBox={part ? `${-half} ${part[0]} ${a.width} ${part[1]}` : `${-half} ${up ? -view.rootRoom : -view.crownRoom} ${a.width} ${view.rootRoom + view.crownRoom}`} aria-hidden={onRegion ? undefined : true}>
    <Picture tooth={tooth} look={look} bed={bed} left={gaps[0]} right={gaps[1]} />
    {onRegion && !isGone(look) && <g transform={`scale(${isRight(tooth) ? 1 : -1} ${up ? 1 : -1})`}>{zone("root", -view.rootRoom, view.rootRoom - 2)}{zone("crown", -2, view.crownRoom + 2)}</g>}
  </svg>;
}
/** Nothing of the tooth itself is left to point at. */
const isGone = (look: Look) => ["missing", "implant"].some(id => look.marks[id] && look.marks[id]!.look !== "plan");
const Picture = memo(function Picture({ tooth, look, bed, left, right }: { tooth: string; look: Look; bed: boolean; left: boolean; right: boolean }) {
  const uid = useId().replace(/[^\w-]/g, ""), a = anatomy(tooth), { marks: m, faces, regions, bridge } = look;
  const half = a.width / 2, h = a.crownHeight, L = a.rootLength, up = isUpper(tooth), flipX = isRight(tooth) ? 1 : -1, flipY = up ? 1 : -1;
  const there = (id: string) => (m[id] && m[id]!.look !== "plan" ? m[id] : undefined);
  const missing = there("missing"), implant = m.implant, buried = there("unerupted") ?? there("impacted"), erupting = there("erupting"), remnant = there("remnant"), broken = at(m.fracture, "form") === "break";
  const gone = !!missing || implant?.look === "done" || implant?.look === "worn", flat = isFlat(look), crownless = gone || !!remnant;
  const recede = there("recession") ? 5 * Number(at(m.recession, "grade") || 1) : 0, loss = there("boneLoss") ? L * [.24, .24, .42, .62][Number(at(m.boneLoss, "grade") || 1)]! : 0;
  // A sound tooth shows its outside. What happens in the nerve opens it up.
  const inside = ["pulpitis", "periapical", "rootCanal", "post", "apicoectomy"].some(id => m[id]);
  const pulpitis = there("pulpitis"), canal = m.rootCanal, crownMark = m.crown, top = -view.rootRoom;
  const fronts = a.roots.filter(root => !root.behind), tips = fronts.map(root => root.tip);

  // Gum and bone meet the neighbours at the same height on either side; beside a gap the papilla is lost.
  const [far, near] = flipX > 0 ? [left, right] : [right, left], low = (gap: boolean) => flat || gap;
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
  // A crown of any material is as round as the tooth it covers; one still to be made lets the tooth show through.
  const cap = (paint: Paint, extra?: ReactNode) => <g strokeLinejoin="round"><path d={a.crown} fill={paint.fill} fillOpacity={paint.fill === c.planSoft ? .62 : 1} />{extra}
    {paint.fill !== c.planSoft && <><Round id={`${uid}j`} d={a.crown} tone={paint.fill === c.enamel ? c.shade : c.dark} /><g clipPath={`url(#${uid}k)`} opacity={paint.fill === c.enamel ? 1 : .42}>{a.swell.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${uid}h)`} />)}{a.back && <path d={a.grooves} fill="none" stroke={c.dark} strokeWidth="1" strokeLinecap="round" opacity=".4" />}</g></>}
    <path d={a.crown} {...paint} fill="none" strokeWidth="2" /></g>;
  const crownPaint = crownMark && workPaint(crownMark), bridgePaint = bridge && workPaint(bridge);
  const pontic = !!bridge && gone && implant === undefined, collar = (mark: Mark) => at(mark, "material") === "pfm" && mark.look !== "plan" ? <path d={a.crown} fill={c.steel} clipPath={`url(#${uid}n)`} /> : null;

  const body = <>
    {[...a.roots.filter(root => root.behind), ...fronts].filter(root => root.d).map((root, i) => <g key={i}><path d={root.d} fill={root.behind ? c.rootBack : c.root} />
      <Round id={`${uid}r${i}`} d={root.d} tone={c.rootShade} deep={.9} /><path d={root.d} fill="none" stroke={c.edge} strokeWidth=".9" strokeLinejoin="round" opacity={root.behind ? .7 : 1} /></g>)}
    {!remnant && <>
      <linearGradient id={`${uid}e`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-4" y2={h}><stop offset="0" stopColor={c.warm} /><stop offset=".42" stopColor={c.enamel} /><stop offset=".8" stopColor={c.enamel} /><stop offset="1" stopColor={c.cool} /></linearGradient>
      {a.back && !broken && <><path d={a.back} fill={there("discolored") ? c.stone : c.warm} /><path d={a.back} fill={c.shade} opacity=".22" /><path d={a.back} fill="none" stroke={c.edge} strokeWidth=".8" strokeLinejoin="round" /></>}
      <path d={a.crown} fill={there("discolored") ? c.stone : `url(#${uid}e)`} />
      <Round id={`${uid}w`} d={a.crown} tone={c.shade} />
      <g clipPath={`url(#${uid}k)`} opacity={there("discolored") ? .25 : 1}>
        {a.swell.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${uid}h)`} />)}
        <path d={a.grooves} fill="none" stroke={c.shade} strokeWidth={a.back ? 2.6 : 4.4} strokeLinecap="round" opacity={a.back ? .16 : .038} /><path d={a.grooves} fill="none" stroke={c.shade} strokeWidth=".9" strokeLinecap="round" opacity={a.back ? .55 : 0} />
      </g>
      <path d={a.crown} fill="none" stroke={c.edge} strokeWidth=".6" opacity=".55" /><path d={a.rim} fill="none" stroke={c.edge} strokeWidth="1" strokeLinejoin="round" />
    </>}
    {/* The nerve, or what took its place. */}
    {canal?.look === "done" || canal?.look === "worn" ? <>
      <path d={a.chamber} fill={c.doneSoft} />{canals(c.done, canal.look === "worn" ? c.bad : "none", at(canal, "quality") === "short" ? -L * .58 : undefined)}
      {at(canal, "quality") === "short" && <g opacity=".95">{canals(c.badSoft, c.bad)}{canals(c.done, "none", -L * .58)}</g>}
      {at(canal, "quality") === "over" && tips.map(([x, y]) => <path key={x} d={`M${x} ${y + 4}L${x + 1} ${y - 4}`} stroke={c.done} strokeWidth="2.6" strokeLinecap="round" />)}
    </> : inside && <>
      {canals(pulpitis ? (at(pulpitis, "stage") === "necrosis" ? c.dark : at(pulpitis, "stage") === "reversible" ? c.badSoft : c.bad) : c.pulp, at(pulpitis, "stage") === "reversible" ? c.bad : "none")}
      {!remnant && <path d={a.chamber} fill={pulpitis ? (at(pulpitis, "stage") === "necrosis" ? c.dark : at(pulpitis, "stage") === "reversible" ? c.badSoft : c.bad) : c.pulp} stroke={at(pulpitis, "stage") === "reversible" ? c.bad : "none"} strokeWidth="1.3" />}
      {canal?.look === "plan" && <>{canals(c.planSoft, c.plan, undefined, "2.4 1.8")}<path d={a.chamber} fill={c.planSoft} stroke={c.plan} strokeWidth="1.3" strokeDasharray="2.4 1.8" /></>}
    </>}
  </>;

  const front = !crownless && !buried && <g clipPath={`url(#${uid}k)`}>
    {there("hypoplasia") && [[-.42, .3, .2], [.2, .22, .15], [.36, .62, .2], [-.18, .72, .16]].map(([x, y, r]) => <path key={x} d={blob} transform={`translate(${x! * half} ${y! * h}) scale(${r! * half} ${r! * half * .7})`} fill={c.stone} stroke={c.dark} strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
    {faces.B?.id === "veneer" && (() => { const paint = workPaint(faces.B!), place = `translate(0 ${h * .085}) scale(.86 .87)`; return <g transform={place}><path d={a.crown} fill={paint.fill} />{faces.B!.look !== "plan" && <><Round id={`${uid}y`} d={a.crown} tone={c.dark} deep={.7} /><g opacity=".4">{a.swell.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${uid}h)`} />)}</g></>}<path d={a.crown} {...paint} fill="none" strokeWidth="1.9" strokeLinejoin="round" /></g>; })()}
    {(Object.entries(faces) as [OdontogramSurface, Mark][]).map(([surface, mark]) => {
      const place = spot(surface, a), paint = facePaint(mark);
      if (!place || mark.id === "veneer" || mark.id === "sound") return null;
      const { x, y, rx, ry } = place;
      if (mark.id === "sealant") return <path key={surface} d={`M${-half * .6} ${h * .9}Q0 ${h * .8} ${half * .6} ${h * .9}`} fill="none" stroke={paint.stroke} strokeWidth="3" strokeLinecap="round" />;
      if (mark.id === "wear") return surface === "B" ? <path key={surface} d={`M${-a.neck * .78} 1Q0 -4 ${a.neck * .78} 1Q0 8 ${-a.neck * .78} 1Z`} {...paint} strokeWidth="1.3" />
        : <path key={surface} d={surface === "M" || surface === "D" ? patch : `M${-1} -.1Q-.5 -.5 0 -.2T1 -.1V2H-1Z`} transform={`translate(${x} ${y}) scale(${surface === "M" || surface === "D" ? rx : half} ${ry})`} {...paint} strokeWidth="1.3" vectorEffect="non-scaling-stroke" />;
      if (mark.id === "caries") return <g key={surface}>
        {at(mark, "origin") === "recurrent" && <><path d={filled(surface, a, isFront(tooth))} fill={c.doneSoft} stroke={c.done} strokeWidth="1.2" /></>}
        <g transform={`translate(${x} ${y})`}><path d={blob} transform={`scale(${rx * 1.22} ${ry * 1.22})`} fill={c.badSoft} opacity=".85" /><path d={blob} transform={`scale(${rx * .92} ${ry * .92})`} fill={paint.fill} stroke={paint.stroke} strokeWidth={paint.fill === c.badSoft ? 1 : 0} vectorEffect="non-scaling-stroke" />
          {paint.fill !== c.badSoft && <ellipse rx={rx * .92} ry={ry * .92} fill={`url(#${uid}v)`} />}{Number(at(mark, "icdas")) > 4 && <path d={blob} transform={`scale(${rx * .5} ${ry * .5})`} fill={c.dark} />}</g></g>;
      return <g key={surface}><path d={filled(surface, a, isFront(tooth))} fill={paint.fill} />{mark.look !== "plan" && <Round id={`${uid}s${surface}`} d={filled(surface, a, isFront(tooth))} tone={c.dark} deep={.4} />}<path d={filled(surface, a, isFront(tooth))} {...paint} fill="none" strokeWidth="1.5" strokeLinejoin="round" /></g>;
    })}
  </g>;
  const decay = (where: OdontogramRegion, mark: Mark) => {
    const [x, y, r] = where === "crown" ? [half * .48, h * .32, half * .28] : [a.neck * .66, -10, 5];
    return mark.id === "caries" ? <g transform={`translate(${x} ${y})`} clipPath={undefined}><path d={blob} transform={`scale(${r * 1.3} ${r * 1.2})`} fill={c.badSoft} /><path d={blob} transform={`scale(${r * .95})`} fill={c.bad} /><circle r={r * .95} fill={`url(#${uid}v)`} /></g> : <path d={patch} transform={`translate(${x} ${y}) scale(${r})`} {...facePaint(mark)} strokeWidth="1.6" vectorEffect="non-scaling-stroke" />;
  };
  // A buried tooth is turned about its own middle and kept inside its place.
  const lie = (turn: number, room: number) => { const s = Math.min(.56, Math.max(.34, room)), lean = Math.sin(turn * Math.PI / 180) * (L - h) / 2 * s; return `translate(${-lean} ${-31 + Math.cos(turn * Math.PI / 180) * (L - h) / 2 * s}) rotate(${turn}) scale(${s})`; };
  const tilted = (a.width - 5) / ((L + h) * .76 + a.width * .5), across = (a.width - 6) / (L + h);
  const moved = buried ? (there("impacted") ? { mesial: lie(-48, tilted), distal: lie(48, tilted), horizontal: lie(-90, across), vertical: "translate(0 -29) scale(.5)" }[at(m.impacted, "tilt") || "mesial"] : "translate(0 -27) scale(.58)") : erupting ? "translate(0 -11) scale(.88)" : there("displaced") && ["extruded", "intruded"].includes(at(m.displaced, "way")) ? `translate(0 ${at(m.displaced, "way") === "extruded" ? 4.5 : -6})` : undefined;
  return <>
    <g transform={`scale(${flipX} ${flipY})`}>
      <clipPath id={`${uid}k`}><path d={a.crown} /></clipPath>
      <clipPath id={`${uid}n`}><rect x={-half} y={-6} width={a.width} height={10.5} /></clipPath>
      <radialGradient id={`${uid}h`}><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".55" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <radialGradient id={`${uid}v`}><stop offset="0" stopColor={c.dark} stopOpacity=".75" /><stop offset=".5" stopColor={c.dark} stopOpacity=".18" /><stop offset="1" stopColor={c.dark} stopOpacity="0" /></radialGradient>
      {/* The gum has no edge towards the bone: it fades into it. */}
      <linearGradient id={`${uid}m`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-16.5 - loss} y2={-2.5 - loss}><stop offset="0" stopColor={c.bone} /><stop offset="1" stopColor={c.gum} /></linearGradient>
      {/* What a break left standing. */}
      <clipPath id={`${uid}b`}><path d={remnant ? `M${-half - 9} ${top - 9}H${half + 9}V4L${a.neck * .6} 1.5L${a.neck * .24} 6L${-a.neck * .2} 1L${-a.neck * .6} 5.5L${-half - 9} 2Z` : `M${-half - 9} ${top - 9}H${half + 9}V${h * .3}L${half * .62} ${h * .36}L${half * .5} ${h * .54}L${half * .2} ${h * .58}L${half * .12} ${h * .8}L${-half * .12} ${h + 9}H${-half - 9}Z`} /></clipPath>
      {bed && <>
        <path d={gum} fill={`url(#${uid}m)`} />{loss > 0 && line(bone, { stroke: c.bad, strokeWidth: 1.6 })}
      </>}
      {there("periapical") && tips.map(([tx, ty]) => { const [x, y] = [Math.max(-half + 7, Math.min(half - 7, tx)), Math.max(top + 7.4, ty)]; return <g key={tx}><circle cx={x} cy={y} r="6.6" fill={c.badSoft} stroke={c.bad} strokeWidth="1.3" /><circle cx={x} cy={y} r="4.4" fill={c.bad} opacity=".55" /></g>; })}

      {missing && !bridge && !m.denture && !implant && <g opacity=".5" fill="none" stroke={c.ink} strokeWidth="1.3" strokeDasharray=".1 3" strokeLinecap="round">{at(missing, "space") !== "closed" && <>{fronts.filter(root => root.d).map((root, i) => <path key={i} d={root.d} />)}<path d={a.crown} stroke="var(--od-on-mouth)" /></>}</g>}
      {missing && at(missing, "space") === "closed" && <path d={`M${-half + 2} ${h * .5}H-3M-7 ${h * .5 - 4}L-3 ${h * .5}L-7 ${h * .5 + 4}M${half - 2} ${h * .5}H3M7 ${h * .5 - 4}L3 ${h * .5}L7 ${h * .5 + 4}`} fill="none" stroke="var(--od-on-mouth)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}

      {!gone && <g transform={moved} opacity={buried ? .85 : implant ? .35 : 1}>
        <g clipPath={remnant || broken ? `url(#${uid}b)` : undefined}>{body}{front}
          {there("caries") && !crownless && decay(m.caries!.entry.target.region ?? "crown", m.caries!)}
          {there("caries") && remnant && decay("root", m.caries!)}
          {(Object.entries(regions) as [OdontogramRegion, Mark][]).map(([where, mark]) => <g key={where}>{decay(where, mark)}</g>)}
        </g>
        {(remnant || broken) && <path d={remnant ? `M${-a.neck - 1} 3L${-a.neck * .6} 5.5L${-a.neck * .2} 1L${a.neck * .24} 6L${a.neck * .6} 1.5L${a.neck + 1} 4` : `M${half * .92} ${h * .3}L${half * .62} ${h * .36}L${half * .5} ${h * .54}L${half * .2} ${h * .58}L${half * .12} ${h * .8}L${-half * .02} ${h * .97}`} fill="none" stroke={remnant ? c.ink : c.bad} strokeWidth={remnant ? 1.5 : 2.2} strokeLinejoin="round" strokeLinecap="round" />}
        {m.post && (() => {
          const paint = workPaint(m.post!), root = a.roots.find(r => r.behind) ?? a.roots[0]!, dash = paint.strokeDasharray;
          return <g stroke={paint.stroke} strokeDasharray={dash} fill={paint.fill} strokeWidth="1.4" strokeLinejoin="round"><clipPath id={`${uid}p`}><rect x={-half} y={-L * .62} width={a.width} height={L} /></clipPath>
            <g clipPath={`url(#${uid}p)`}><path d={root.canal} strokeWidth="4" strokeDasharray={undefined} /><path d={root.canal} stroke={paint.fill} strokeWidth="1.6" strokeDasharray={undefined} /></g><path d={a.chamber} /></g>;
        })()}
        {m.apicoectomy && tips.map(([x, y]) => <g key={x}><rect x={x - 7.5} y={y - 4} width="15" height="11" fill={c.bone} opacity={m.apicoectomy!.look === "plan" ? 0 : 1} /><path d={`M${x - 5.6} ${y + 7}H${x + 5.6}`} stroke={workPaint(m.apicoectomy!).stroke} strokeDasharray={workPaint(m.apicoectomy!).strokeDasharray} strokeWidth="2.4" strokeLinecap="round" /></g>)}
        {crownPaint && !remnant && cap(crownPaint, collar(crownMark!))}
      </g>}

      {/* What marks an impacted tooth from one that is merely on its way: the follicle that keeps it. */}
      {there("impacted") && <ellipse cy="-30.5" rx={half - 1.6} ry="21" fill="none" stroke={c.bad} strokeWidth="1.7" strokeDasharray="3 2.6" />}
      {implant && <g stroke={workPaint(implant).stroke} strokeDasharray={workPaint(implant).strokeDasharray} strokeLinejoin="round" strokeWidth="1.5">
        {(() => {
          const plan = implant.look === "plan", screw = "M-5.6 -4L-5.2 -34Q-4.6 -42 0 -43.5Q4.6 -42 5.2 -34L5.6 -4Z";
          return <><path d={screw} fill={plan ? c.planSoft : c.steelSoft} stroke="none" />{!plan && <Round id={`${uid}i`} d={screw} tone={c.dark} deep={.6} />}
            <path d={Array.from({ length: 7 }, (_, i) => { const y = -8.5 - i * 4.7, w = 7.4 - i * .32; return `M${-w} ${y + 1.5}L${w} ${y - 1.5}`; }).join("")} fill="none" strokeWidth="1.5" strokeDasharray="none" strokeLinecap="round" />
            <path d={screw} fill="none" strokeWidth="1.2" /><path d={crownMark || bridge ? "M-4.6 -4H4.6L4.2 6H-4.2Z" : "M-7.4 -4H7.4L6.6 2.6Q0 6 -6.6 2.6Z"} fill={plan ? c.planSoft : c.steel} strokeWidth="1.3" /></>;
        })()}
      </g>}
      {gone && crownPaint && cap(crownPaint, collar(crownMark!))}
      {bridgePaint && <>
        <g strokeWidth="2.2" stroke={bridgePaint.stroke} fill={bridgePaint.fill} strokeDasharray={bridgePaint.strokeDasharray}>{bridge!.before && <path d={flipX > 0 ? `M${-half} ${h * .4}H${-half * .7}V${h * .66}H${-half}` : `M${half} ${h * .4}H${half * .7}V${h * .66}H${half}`} />}{bridge!.after && <path d={flipX > 0 ? `M${half} ${h * .4}H${half * .7}V${h * .66}H${half}` : `M${-half} ${h * .4}H${-half * .7}V${h * .66}H${-half}`} />}</g>
        <g transform={pontic ? "translate(0 1.5)" : undefined}>{cap(bridgePaint, collar(bridge!))}</g>
      </>}
      {m.denture && <g strokeLinejoin="round">{gone ? <><path d={a.crown} {...workPaint(m.denture)} strokeWidth="2" /><path d={`M${-half} 1Q0 -5 ${half} 1V9Q${half * .5} 5 0 9Q${-half * .5} 5 ${-half} 9Z`} fill={m.denture.look === "plan" ? c.planSoft : c.gumLine} stroke={workPaint(m.denture).stroke} strokeWidth="1.6" strokeDasharray={workPaint(m.denture).strokeDasharray} /></>
        : <path d={`M${half * .86} ${h * .62}C${half * .4} ${h * .28} ${-half * .5} ${h * .28} ${-half * .8} ${h * .5}M${half * .86} ${h * .62}V${h * .2}`} fill="none" stroke={workPaint(m.denture).stroke} strokeWidth="3" strokeLinecap="round" />}</g>}

      {bed && !gone && !buried && <><linearGradient id={`${uid}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-15 - loss} y2="0"><stop offset="0" stopColor={there("periodontitis") ? c.bad : c.gum} stopOpacity="0" /><stop offset="1" stopColor={there("periodontitis") ? c.bad : c.gum} stopOpacity={there("periodontitis") ? .34 : .6} /></linearGradient><path d={gum} fill={`url(#${uid}g)`} /></>}
      {bed && loss > 0 && line(bone, { stroke: c.bad, strokeWidth: 1.6, strokeDasharray: "2.6 2" })}
      {bed && line(gum, there("periodontitis") ? { stroke: c.bad, strokeWidth: 2.2 } : { stroke: c.gumLine, strokeWidth: 1.2 })}
      {there("periodontitis") && [-1, 1].map(side => <path key={side} d={`M${side * (a.neck + 2)} 4C${side * (a.neck + 4)} -4 ${side * (a.neck + 1)} -13 ${side * (a.neck - 1.5)} -19C${side * (a.neck - .5)} -10 ${side * a.neck} -3 ${side * (a.neck - .5)} 1Z`} fill={c.bad} />)}
      {/* The way the pus takes runs over the root, out to the gum. */}
      {there("periapical") && at(m.periapical, "form") === "abscess" && <><path d={`M${Math.min(half - 7, tips.at(-1)![0]) + 3} ${tips.at(-1)![1] + 7}C${half * .98} ${-L * .7} ${half * .8} ${-L * .5} ${half * .84} -13`} fill="none" stroke={c.bad} strokeWidth="1.8" strokeLinecap="round" strokeDasharray=".1 3.2" /><circle cx={half * .84} cy="-9" r="2.8" fill={c.bad} stroke={c.badSoft} strokeWidth="1.2" /></>}
      {recede > 0 && <path d={`M${-a.neck * .3} ${-3.4 - recede}H${a.neck * .3}M0 ${-3.4 - recede}V-3M${-a.neck * .3} -3H${a.neck * .3}`} stroke={c.bad} strokeWidth="1.7" fill="none" strokeLinecap="round" />}
      {there("calculus") && !crownless && <path d={`M${-a.neck - 1.4} 5C${-a.neck - 1} -1 ${-a.neck * .6} -5 0 -5S${a.neck + 1} -1 ${a.neck + 1.4} 5C${a.neck * .9} 7 ${a.neck * .74} 3 ${a.neck * .5} 4.6S${a.neck * .2} 1.6 0 3S${-a.neck * .3} 5 ${-a.neck * .5} 3.4S${-a.neck * .9} 8 ${-a.neck - 1.4} 5Z`} fill={c.gold} stroke={c.dark} strokeWidth=".9" strokeOpacity=".75" strokeLinejoin="round" />}
      {m.bracket && !crownless && <g stroke={workPaint(m.bracket).stroke} strokeDasharray={workPaint(m.bracket).strokeDasharray}><path d={`M${-half} ${h * .46}H${half}`} strokeWidth="1.8" /><rect x="-6" y={h * .46 - 5} width="12" height="10" fill={m.bracket.look === "plan" ? c.planSoft : c.steelSoft} strokeWidth="1.8" /></g>}
      {/* On a buried tooth these move up to where it lies. */}
      <g transform={buried ? `translate(0 ${-29 - h * .5})` : undefined}>
      {m.fracture && !broken && !gone && (() => {
        const d = m.fracture!.entry.target.region === "root" ? `M${-a.neck - 2} ${-L * .4}L${-a.neck * .4} ${-L * .52}L${a.neck * .1} ${-L * .4}L${a.neck * .5} ${-L * .53}L${a.neck + 2} ${-L * .42}` : `M${-half * .1} -4L${half * .16} ${h * .2}L${-half * .14} ${h * .42}L${half * .22} ${h * .64}L${half * .02} ${h * .98}`;
        return <g fill="none" strokeLinejoin="round" strokeLinecap="round"><path d={d} stroke={c.enamel} strokeWidth="3.6" opacity=".8" /><path d={d} stroke={c.bad} strokeWidth="1.8" /></g>;
      })()}
      {m.furcation && a.fork && !gone && (() => {
        const g = Number(at(m.furcation, "grade") || 1), y = -a.fork * .8;
        return <path d={g === 1 ? `M-6 ${y + 4}L0 ${y - 6}L6 ${y + 4}` : `M-6.4 ${y + 4}L0 ${y - 6.6}L6.4 ${y + 4}Z`} fill={g === 3 ? c.bad : g === 2 ? c.enamel : "none"} stroke={c.bad} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />;
      })()}
      {there("supernumerary") && !gone && <g transform={`translate(${half - 6.4} -36)`} strokeLinejoin="round"><path d="M-2.7 1C-2.6 -5 -1.7 -11.5 .3 -13C1.8 -11.5 2.5 -5 2.7 1Z" fill={c.root} stroke={c.bad} strokeWidth="1.2" /><path d="M-2.8 .4C-4.6 3.4 -4 8.4 0 12.6C4 8.4 4.6 3.4 2.8 .4Q0 -1.6 -2.8 .4Z" fill={c.enamel} stroke={c.bad} strokeWidth="1.4" /></g>}
      {there("displaced") && !gone && (() => {
        const way = at(m.displaced, "way") || "mesial", y = h * .5;
        const d = { mesial: `M-8 ${y}H8M3 ${y - 5}L8 ${y}L3 ${y + 5}`, distal: `M8 ${y}H-8M-3 ${y - 5}L-8 ${y}L-3 ${y + 5}`, rotated: `M-7 ${y + 2}A7.4 7.4 0 1 1 1 ${y + 7.4}M-10.6 ${y - 2}L-7 ${y + 2.4}L-2.6 ${y - 1}`, extruded: `M0 ${y - 8}V${y + 8}M-5 ${y + 3}L0 ${y + 8}L5 ${y + 3}`, intruded: `M0 ${y + 8}V${y - 8}M-5 ${y - 3}L0 ${y - 8}L5 ${y - 3}`, buccal: `M-6 ${y}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-.6 ${y}h1.2`, lingual: `M-6 ${y}a6 6 0 1 0 12 0a6 6 0 1 0 -12 0M-4 ${y - 4}L4 ${y + 4}M4 ${y - 4}L-4 ${y + 4}` }[way]!;
        return <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={c.enamel} strokeWidth="5.4" /><path d={d} stroke={c.bad} strokeWidth="2.3" /></g>;
      })()}
      {m.extraction && !gone && (() => {
        const w = half * .5, d = `M${-w} ${h * .84}L${w} ${h * .14}M${w} ${h * .84}L${-w} ${h * .14}`;
        return <g strokeLinecap="round"><path d={d} stroke={c.enamel} strokeWidth="5" opacity=".9" /><path d={d} stroke={c.bad} strokeWidth="2.7" /></g>;
      })()}
      </g>
    </g>
    {m.mobility && !gone && (() => {
      const g = Number(at(m.mobility, "grade") || 1), y = h * .56 * flipY;
      return <g fontSize="13" fontWeight="700" textAnchor="middle"><text y={y + 4.6} stroke={c.enamel} strokeWidth="5" strokeLinejoin="round" fill={c.enamel}>{"I".repeat(g)}</text><text y={y + 4.6} fill={c.bad}>{"I".repeat(g)}</text>
        {[-1, 1].map(side => <path key={side} d={`M${side * (half - 7)} ${y - 7}Q${side * (half - 3.4)} ${y} ${side * (half - 7)} ${y + 7}`} fill="none" stroke={c.bad} strokeWidth="2" strokeLinecap="round" />)}</g>;
    })()}
  </>;
}, (a, b) => a.tooth === b.tooth && a.bed === b.bed && a.left === b.left && a.right === b.right && sameLook(a.look, b.look));

