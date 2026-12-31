import type { ReactNode } from "react";
import { type Anatomy } from "./anatomy";
import type { Mark } from "./chart";
import { at, c, Round } from "./paint";

/**
 * Work made in the laboratory, drawn as the thing itself: porcelain, polished metal, pink acrylic. Its outline says where
 * it stands: blue is in the mouth, amber and dashed is still to be made, red has to be replaced.
 */
export type Work = { plan: boolean; edge: string; dash?: string; stuff: "porcelain" | "zirconia" | "composite" | "steel" | "gold" | "temporary" };
export function workOf(mark: Mark): Work {
  const plan = mark.look === "plan", material = at(mark, "material");
  const stuff = ({ composite: "composite", gic: "composite", metal: "steel", amalgam: "steel", gold: "gold", temporary: "temporary", zirconia: "zirconia" } as Record<string, Work["stuff"]>)[material] ?? "porcelain";
  return { plan, edge: plan ? c.plan : mark.look === "worn" ? c.bad : c.done, stuff, ...(plan ? { dash: "3.2 2.2" } : stuff === "temporary" ? { dash: "1 2.1" } : {}) };
}
const metal = (tones: string[], places = [0, .2, .38, .6, .8, 1]) => places.map((offset, i) => [offset, tones[i]!] as const);
const steel = metal(["#f1f4f5", "#a7b5bd", "#e6ecee", "#8798a2", "#ccd6da", "#90a1ab"]), gold = metal(["#fcf1c6", "#dcb757", "#f9e9ac", "#bb8d2f", "#edd27e", "#c1983b"]);
const stops: Record<Work["stuff"], readonly (readonly [number, string])[]> = {
  porcelain: [[0, "#bcd5e6"], [.26, "#e6f0f7"], [.62, "#f8fcfe"], [1, "#bdd6e7"]], zirconia: [[0, "#dfe6ea"], [.3, "#ffffff"], [.8, "#ffffff"], [1, "#dbe4e9"]],
  composite: [[0, "#c9dcea"], [1, "#b4cfe2"]], temporary: [[0, "#efeadb"], [.5, "#fbf9f2"], [1, "#e9e4d4"]], steel, gold,
};
/** The fill of a material; `way` turns the light across a round thing or down a crown. */
export const Stuff = ({ id, work, from, to, across }: { id: string; work: Work; from: number; to: number; across?: boolean }) => <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={across ? from : 0} x2={across ? to : 0} y1={across ? 0 : from} y2={across ? 0 : to}>
  {(work.plan ? [[0, c.planSoft], [1, c.planSoft]] as const : stops[work.stuff]).map(([offset, colour]) => <stop key={offset} offset={offset} stopColor={colour} />)}
</linearGradient>;
const shiny = (work: Work) => work.stuff === "steel" || work.stuff === "gold";

/** A piece of a crown: everything of the crown's shape that lies inside `region`, ending in the line `margin`. */
function Piece({ id, a, work, region, margin, clear, alone, children }: { id: string; a: Anatomy; work: Work; region?: string; margin?: string; clear?: boolean; alone?: boolean; children?: ReactNode }) {
  const inside = region ? `url(#${id}r)` : undefined, h = a.crownHeight;
  return <g strokeLinejoin="round" strokeLinecap="round">
    <Stuff id={`${id}s`} work={work} from={-5} to={h} />
    <clipPath id={`${id}c`}><path d={a.crown} /></clipPath>{region && <clipPath id={`${id}r`}><path d={region} /></clipPath>}
    <g clipPath={`url(#${id}c)`}><g clipPath={inside}>
      <path d={a.crown} fill={`url(#${id}s)`} opacity={work.plan && !alone ? .5 : clear ? .9 : 1} />
      {!work.plan && <><Round id={`${id}w`} d={a.crown} tone={shiny(work) ? c.dark : c.done} deep={.75} />
        <g opacity={shiny(work) ? .5 : .95}>{a.swell.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx * .72} ry={s.ry * .8} fill={`url(#${id}h)`} />)}</g>
        {a.back && <path d={a.grooves} fill="none" stroke={shiny(work) ? c.dark : c.done} strokeWidth=".9" opacity=".45" />}</>}
      {children}
    </g></g>
    <radialGradient id={`${id}h`}><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <g fill="none" stroke={work.edge} strokeDasharray={work.dash} strokeWidth="1.5"><path d={region ? a.rim : a.crown} clipPath={inside} />{margin && <g clipPath={`url(#${id}c)`}><path d={margin} /></g>}</g>
  </g>;
}

/** What is left of a tooth cut down for a crown. */
const stump = (a: Anatomy) => {
  const n = a.neck, h = a.crownHeight, top = a.back ? .66 : .72, w = a.back ? .8 : .62;
  return `M${-n * .92} 0L${-n * w} ${h * (top - .1)}Q${-n * w * .96} ${h * top} ${-n * w * .72} ${h * top}Q0 ${h * (top - (a.back ? .09 : -.02))} ${n * w * .72} ${h * top}Q${n * w * .96} ${h * top} ${n * w} ${h * (top - .1)}L${n * .92} 0Z`;
};
export function CrownFront({ id, a, mark, natural = true }: { id: string; a: Anatomy; mark: Mark; natural?: boolean }) {
  const work = workOf(mark), pfm = at(mark, "material") === "pfm", glass = work.stuff === "porcelain" && !pfm && natural;
  return <Piece id={id} a={a} work={work} clear={glass} alone={!natural}>
    {glass && !work.plan && <><path d={stump(a)} fill={c.root} opacity=".3" /><path d={stump(a)} fill="none" stroke={c.edge} strokeWidth=".8" opacity=".5" /></>}
    {pfm && !work.plan && <><rect x={-a.width} y="-9" width={a.width * 2} height="12.4" fill={c.steel} /><path d={`M${-a.width} 3.4H${a.width}`} stroke={c.edge} strokeWidth=".7" opacity=".7" /><path d={`M${-a.width} -.2H${a.width}`} stroke="#fff" strokeWidth="1.1" opacity=".55" /></>}
  </Piece>;
}

const wide = (a: Anatomy) => a.width;
/** An inlay seen through the cheek side: it lies between the cusps and steps down at the contacts it reaches. */
function box(a: Anatomy, faces: string): { region: string; margin: string; floor: string } {
  const half = a.width / 2, h = a.crownHeight, W = wide(a), deep = h * .55, step = h * .32, e = half * .68, s = half * .56, top = h * (a.back ? .8 : .84);
  const side = (open: boolean, k: 1 | -1) => open ? `L${k * s} ${deep}L${k * e} ${step + 2.4}Q${k * e} ${step} ${k * (e + 2.4)} ${step}H${k * W}V${top - 1.4}H${k * e}Q${k * half * .4} ${top + 1} 0 ${top}` : `L${k * half * .42} ${deep}Q${k * half * .52} ${deep} ${k * half * .54} ${deep + 3}L${k * half * .6} ${top - 1}Q${k * half * .3} ${top + 1} 0 ${top}`;
  const margin = `M0 ${deep}${side(faces.includes("M"), 1)}M0 ${deep}${side(faces.includes("D"), -1)}`;
  const floor = [1, -1].map(k => `M${k * W} ${step}H${k * (e + 2.4)}Q${k * e} ${step} ${k * e} ${step + 2.4}L${k * s} ${deep}H0`).join("");
  return { margin, floor, region: `${margin.replace(/M0 [^M]+$/, "")}Z${margin.match(/M0 [^M]+$/)![0]}Z` };
}
const pick = ({ region, margin }: { region: string; margin: string }) => ({ region, margin });
/** A thin shell on the cheek or lip side. */
export function VeneerFront({ id, a, mark }: { id: string; a: Anatomy; mark: Mark }) {
  const work = workOf(mark), h = a.crownHeight;
  return <g transform={`translate(0 ${h * .075}) scale(.87 .895)`} strokeLinejoin="round"><Stuff id={`${id}s`} work={work} from={-5} to={h} /><radialGradient id={`${id}h`}><stop offset="0" stopColor="#fff" /><stop offset=".5" stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    <path d={a.crown} fill={`url(#${id}s)`} fillOpacity={work.plan ? .7 : .94} />{!work.plan && <><Round id={`${id}w`} d={a.crown} tone={shiny(work) ? c.dark : c.done} deep={.6} />{a.swell.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx * .7} ry={s.ry * .8} fill={`url(#${id}h)`} />)}</>}
    <path d={a.crown} fill="none" stroke={work.edge} strokeDasharray={work.dash} strokeWidth="1.6" /></g>;
}
/** The top of an implant that carries nothing yet. */
export function ImplantOnTop({ id, a, mark }: { id: string; a: Anatomy; mark: Mark }) {
  const work: Work = { ...workOf(mark), stuff: "steel" }, { x, y } = a.middle;
  return <g stroke={work.edge} strokeDasharray={work.dash} strokeLinejoin="round"><Stuff id={`${id}s`} work={work} from={y - 7} to={y + 7} /><circle cx={x} cy={y} r="6.8" fill={`url(#${id}s)`} strokeWidth="1.3" /><path d={`M${x - 3} ${y}L${x - 1.5} ${y - 2.6}H${x + 1.5}L${x + 3} ${y}L${x + 1.5} ${y + 2.6}H${x - 1.5}Z`} fill={work.plan ? c.planSoft : c.dark} fillOpacity=".75" strokeWidth=".7" strokeDasharray="none" /></g>;
}
export function InlayFront({ id, a, mark, kind }: { id: string; a: Anatomy; mark: Mark; kind: "inlay" | "onlay" | "overlay" | "endocrown" }) {
  const work = workOf(mark), half = a.width / 2, h = a.crownHeight, W = wide(a);
  if (kind === "inlay") return <Piece id={id} a={a} work={work} {...pick(box(a, at(mark, "faces") || "MOD"))} />;
  if (kind === "onlay" && at(mark, "cusps") === "lingual") { const { region, floor } = box(a, "MOD"); return <>
    {a.back && <><Stuff id={`${id}b`} work={work} from={h * .5} to={h} /><clipPath id={`${id}v`}><path clipRule="evenodd" d={`M${-W} ${-h}H${W}V${h * 2}H${-W}Z${a.crown}`} /></clipPath><path d={a.back} clipPath={`url(#${id}v)`} fill={`url(#${id}b)`} stroke={work.edge} strokeDasharray={work.dash} strokeWidth="1.6" strokeLinejoin="round" /></>}
    <Piece id={id} a={a} work={work} region={region} margin={floor} /></>; }
  const y = kind === "onlay" ? .56 : at(mark, "form") === "tabletop" ? .7 : .46, wrap = kind === "overlay" && at(mark, "form") === "vonlay", low = kind === "endocrown" ? .24 : y;
  const margin = kind === "endocrown" ? `M${-W} ${h * low}H${W}` : wrap ? `M${-W} ${h * y}H${-half * .84}C${-half * .74} ${h * y} ${-half * .8} ${h * .13} ${-half * .5} ${h * .12}Q0 ${h * .06} ${half * .5} ${h * .12}C${half * .8} ${h * .13} ${half * .74} ${h * y} ${half * .84} ${h * y}H${W}`
    : kind === "onlay" ? `M${-W} ${h * .34}H${-half * .76}Q${-half * .68} ${h * .34} ${-half * .66} ${h * .42}L${-half * .62} ${h * y}Q${-half * .3} ${h * (y + .05)} 0 ${h * (y - .03)}Q${half * .3} ${h * (y + .05)} ${half * .62} ${h * y}L${half * .66} ${h * .42}Q${half * .68} ${h * .34} ${half * .76} ${h * .34}H${W}`
      : `M${-W} ${h * (y - .06)}Q${-half * .5} ${h * (y + .07)} 0 ${h * (y - .02)}Q${half * .5} ${h * (y + .07)} ${W} ${h * (y - .06)}`;
  const n = a.neck * .56, foot = 1.5;
  return <>
    {kind === "endocrown" && <><Stuff id={`${id}e`} work={work} from={-2} to={h * .4} /><path d={`M${-n * 1.12} ${h * low + .6}L${-n} ${foot + 2.4}Q${-n} ${foot - 1} ${-n + 3} ${foot - 1}Q0 ${foot + 1.4} ${n - 3} ${foot - 1}Q${n} ${foot - 1} ${n} ${foot + 2.4}L${n * 1.12} ${h * low + .6}Z`} fill={`url(#${id}e)`} fillOpacity={work.plan ? .7 : 1} stroke={work.edge} strokeDasharray={work.dash} strokeWidth="1.4" strokeLinejoin="round" /></>}
    <Piece id={id} a={a} work={work} region={`${margin}V${h * 1.4}H${-W}Z`} margin={margin} /></>;
}

/** How far a shape reaches to one side at a given height. */
const reach = (points: readonly (readonly [number, number])[], side: number, y: number) => {
  let far = 0;
  points.forEach((p, i) => { const q = points[(i + 1) % points.length]!; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const x = p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]); if (x * side > far) far = x * side; } });
  return side * far;
};
/** Paint that fades out towards the middle of the tooth, so that a joint has no inner edge. */
const Fade = ({ id, from, to }: { id: string; from: number; to: number }) => <><linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
  <mask id={id} maskUnits="userSpaceOnUse" x="-40" y="-40" width="80" height="100"><rect x="-40" y="-40" width="80" height="100" fill={`url(#${id}f)`} /></mask></>;
/** A tooth of a bridge that has no root: its underside is rounded and only touches the gum. */
const pontic = (a: Anatomy): Anatomy => {
  const first = a.contour[0]!, last = a.contour.at(-1)!;
  return { ...a, crown: `${a.rim}C${last[0] * .84} 1.2 ${last[0] * .44} .5 0 .5S${first[0] * .84} 1.2 ${first[0]} ${first[1]}Z` };
};
export function BridgeFront({ id, a, mark, before, after, hangs }: { id: string; a: Anatomy; mark: Mark; before: boolean; after: boolean; hangs: boolean }) {
  const work = workOf(mark), half = a.width / 2, glued = at(mark, "design") === "adhesive", sides = [before && -1, after && 1].filter(Boolean) as number[];
  // Where two units meet, porcelain runs on from one to the next: only the upper and lower edge of the joint are drawn.
  const joint = (side: number) => { const y = 11.5, z = [28, 26, 24, 22, 20].find(at => Math.abs(reach(a.contour, side, at)) > half * .84) ?? 20, [p, q] = [reach(a.contour, side, y), reach(a.contour, side, z)], out = side * (half + .8), over = `M${p} ${y}Q${side * half * .985} ${y + 3.4} ${out} 15.4`, under = `${out} ${Math.min(23.6, z - .6)}Q${side * half * .985} ${z - 2} ${q} ${z}`;
    return <g key={side}><Fade id={`${id}m${side + 1}`} from={side * (half - 11)} to={side * (half - 3)} /><path d={`${over}L${under}L${side * (half - 11)} ${z}V${y}Z`} fill={`url(#${id}j)`} mask={`url(#${id}m${side + 1})`} /><path d={`${over}M${under}`} fill="none" stroke={work.edge} strokeWidth="1.5" strokeDasharray={work.dash} strokeLinecap="round" /></g>; };
  if (glued && !hangs) return <g><Stuff id={`${id}j`} work={work} from={10} to={34} />{sides.map(side => <path key={side} d={`M${side * (half + .8)} 12H${side * half * .55}Q${side * half * .2} 12.6 ${side * half * .18} 18.5Q${side * half * .2} 26 ${side * half * .6} 26.4H${side * (half + .8)}`} fill={`url(#${id}j)`} fillOpacity=".72" stroke={work.edge} strokeWidth="1.4" strokeDasharray={work.dash ?? "2.6 1.6"} strokeLinejoin="round" />)}</g>;
  return <><Stuff id={`${id}j`} work={work} from={-5} to={a.crownHeight} />
    <CrownFront id={id} a={hangs ? pontic(a) : a} mark={mark} natural={!hangs} />{sides.map(joint)}</>;
}

/** Bent wire or a cast arm: dark at both edges, bright along the middle. */
export const Wire = ({ d, edge, dash, w = 3.2 }: { d: string; edge: string; dash?: string | undefined; w?: number }) => <g fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke={edge} strokeWidth={w} strokeDasharray={dash} />{!dash && <><path d={d} stroke={c.steelSoft} strokeWidth={w * .56} /><path d={d} stroke="#fff" strokeWidth={w * .18} opacity=".9" /></>}</g>;

/** A removable denture: teeth set in a pink base that runs on from tooth to tooth, or the clasp that holds it to a standing one. */
export function DentureFront({ id, a, mark, before, after, hangs }: { id: string; a: Anatomy; mark: Mark; before: boolean; after: boolean; hangs: boolean }) {
  const work = workOf(mark), half = a.width / 2, h = a.crownHeight, n = a.neck, kind = at(mark, "base"), line = { stroke: work.edge, strokeDasharray: work.dash, strokeWidth: 1.5, fill: "none", strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (!hangs) {
    const s = before && !after ? -1 : 1;
    return <><Wire edge={work.edge} dash={work.dash} w={2.8} d={`M${s * half * .93} ${h * .06}V${h * .7}Q${s * half * .92} ${h * .82} ${s * half * .58} ${h * .83}`} /><Wire edge={work.edge} dash={work.dash} d={`M${s * half * .93} ${h * .5}C${s * half * .5} ${h * .6} ${-s * half * .3} ${h * .5} ${-s * half * .7} ${h * .22}`} /></>;
  }
  const tall = kind === "full" ? 25 : 15, x0 = before ? -half - .8 : -half + 1.6, x1 = after ? half + .8 : half - 1.6;
  const border = `M${x0} 9.4${before ? `V${-tall}` : `C${x0 - .6} 0 ${x0} ${-tall} ${x0 + 9} ${-tall}`}H${after ? x1 : x1 - 9}${after ? "" : `C${x1} ${-tall} ${x1 + .6} 0 ${x1} 9.4`}${after ? "V9.4" : ""}`;
  const margin = `C${half - 4} 9.4 ${n + 1} 6.4 ${n - .4} 2Q${n * .62} -2.6 0 -2.6Q${-n * .62} -2.6 ${-n + .4} 2C${-n - 1} 6.4 ${-half + 4} 9.4 ${x0} 9.4`, ends = `${before ? `M${x0} ${-tall}` : `M${x0} 9.4C${x0 - .6} 0 ${x0} ${-tall} ${x0 + 9} ${-tall}`}H${after ? x1 : x1 - 9}${after ? "" : `C${x1} ${-tall} ${x1 + .6} 0 ${x1} 9.4`}`;
  const acrylic: Work = { ...work, stuff: "temporary" };
  return <g>
    <Piece id={id} a={a} work={work.plan ? acrylic : { plan: false, edge: work.edge, stuff: "temporary" }} alone />
    <linearGradient id={`${id}p`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={-tall} y2="9"><stop offset="0" stopColor={work.plan ? c.planSoft : "#c9685f"} /><stop offset=".22" stopColor={work.plan ? c.planSoft : "#e99c92"} /><stop offset="1" stopColor={work.plan ? c.planSoft : "#dd8379"} /></linearGradient>
    <clipPath id={`${id}q`}><path d={`${border}${margin}Z`} /></clipPath>
    <path d={`${border}${margin}Z`} fill={`url(#${id}p)`} />
    {kind === "frame" && <g clipPath={`url(#${id}q)`} stroke={work.plan ? c.plan : c.steelSoft} strokeWidth="1.5" opacity=".95">{Array.from({ length: Math.ceil(a.width / 5) + 6 }, (_, i) => { const x = -half - 14 + i * 5.2; return <path key={i} d={`M${x} ${-tall + 1.5}L${x + 9} ${-2.5}M${x + 9} ${-tall + 1.5}L${x} ${-2.5}`} />; })}</g>}
    {!work.plan && <path d={`M${before ? x0 : x0 + 6} ${-tall + 4.2}H${after ? x1 : x1 - 6}`} stroke="#fff" strokeWidth="1.6" opacity=".4" />}
    <path d={ends} {...line} /><path d={`M${x1} 9.4${margin}`} {...line} strokeWidth="1.1" />
  </g>;
}

/** A screw of titanium with real threads, and the cap it carries while nothing stands on it. */
export function ImplantFront({ id, mark, carries }: { id: string; mark: Mark; carries: "crown" | "denture" | null }) {
  const work: Work = { ...workOf(mark), stuff: "steel" }, turns = 9, pitch = 3.9, top = -5.5;
  const edge = (k: 1 | -1) => Array.from({ length: turns }, (_, i) => { const y = top - i * pitch, w = 6.9 - i * .24; return [[k * (w - 1.7), y], [k * w, y - pitch * .5]] as const; }).flat();
  const left = edge(-1), right = edge(1), end = top - turns * pitch;
  const body = `M${left.map(p => p.map(v => v.toFixed(1)).join(" ")).join("L")}L-3.4 ${end}Q-2.6 ${end - 5.4} 0 ${end - 5.6}Q2.6 ${end - 5.4} 3.4 ${end}L${[...right].reverse().map(p => p.map(v => v.toFixed(1)).join(" ")).join("L")}Z`;
  const cap = carries === "crown" ? "M-5.2 -5.5H5.2L4.6 7Q0 8.6 -4.6 7Z" : carries === "denture" ? "M-5.2 -5.5H5.2V-2H3.6V1.4H4.6V4.6H-4.6V1.4H-3.6V-2H-5.2Z" : "M-5.4 -5.5H5.4L7 .8Q6.6 3.2 0 3.2T-7 .8Z";
  return <g strokeLinejoin="round" stroke={work.edge} strokeDasharray={work.dash}>
    <Stuff id={`${id}s`} work={work} from={-7} to={7} across />
    <path d={body} fill={`url(#${id}s)`} strokeWidth="1.1" />
    <path d={right.filter((_, i) => i % 2).map((p, i) => `M${(-p[0] + .3).toFixed(1)} ${(p[1] + 1.1).toFixed(1)}L${(p[0] - .3).toFixed(1)} ${(p[1] - (i === turns - 1 ? 0 : 1.1)).toFixed(1)}`).join("")} fill="none" strokeWidth=".9" strokeDasharray="none" opacity=".75" />
    <path d={cap} fill={`url(#${id}s)`} strokeWidth="1.2" />
  </g>;
}

/** A bracket bonded to the crown, with its wings, its slot and the wire that runs through. */
export function BracketFront({ a, mark, id }: { a: Anatomy; mark: Mark; id: string }) {
  const work: Work = { ...workOf(mark), stuff: "steel" }, half = a.width / 2, y = a.crownHeight * .48;
  return <g strokeLinejoin="round"><Stuff id={`${id}s`} work={work} from={y - 6} to={y + 6} />
    <path d={`M-5.4 ${y - 5.6}H-1.2V${y - 4.2}H1.2V${y - 5.6}H5.4V${y + 5.6}H1.2V${y + 4.2}H-1.2V${y + 5.6}H-5.4Z`} fill={`url(#${id}s)`} stroke={work.edge} strokeWidth="1.2" strokeDasharray={work.dash} />
    <Wire edge={work.edge} dash={work.dash} w={2.4} d={`M${-half - .5} ${y}H${half + .5}`} /></g>;
}

/* From the biting side */

/** The outline of an inlay or onlay in the biting face: a waist between two boxes, open to the contacts it reaches. */
function cavity(a: Anatomy, faces: string, covers?: "buccal" | "lingual"): string {
  const W = a.width, rx = a.table.rx, ry = a.table.ry, { x: mx, y: my } = a.middle, b = ry * .7, s = ry * .4, e = rx * .86;
  const right = (k: 1 | -1) => faces.includes("M") ? [`L${mx + e - 4} ${my + k * s}`, `L${mx + e} ${my + k * b}`, `L${W} ${my + k * b}`] : [`L${mx + rx * .5} ${my + k * s}`, `Q${mx + rx * .9} ${my + k * s * 1.8} ${mx + rx * .9} ${my}`];
  const left = (k: 1 | -1) => faces.includes("D") ? [`L${mx - e + 4} ${my + k * s}`, `L${mx - e} ${my + k * b}`, `L${-W} ${my + k * b}`] : [`L${mx - rx * .5} ${my + k * s}`, `Q${mx - rx * .9} ${my + k * s * 1.8} ${mx - rx * .9} ${my}`];
  // From one end along one side to the other, and back along the other side.
  const along = (k: 1 | -1) => { const flip = (list: string[]) => list.length === 3 ? [`L${-W} ${my + k * b}`, `L${mx - e} ${my + k * b}`, `L${mx - e + 4} ${my + k * s}`] : [`L${mx - rx * .9} ${my}`, `Q${mx - rx * .9} ${my + k * s * 1.8} ${mx - rx * .5} ${my + k * s}`]; return [...flip(left(k)), ...right(k)].join(""); };
  const back = (k: 1 | -1) => [...faces.includes("M") ? [`L${W} ${my + k * b}`, `L${mx + e} ${my + k * b}`, `L${mx + e - 4} ${my + k * s}`] : [`L${mx + rx * .9} ${my}`, `Q${mx + rx * .9} ${my + k * s * 1.8} ${mx + rx * .5} ${my + k * s}`], ...left(k)].join("");
  if (covers === "buccal") return `M${-W} ${-W}H${W}${back(1)}Z`;
  if (covers === "lingual") return `M${-W} ${W}H${W}${back(-1)}Z`;
  return `M${along(-1).slice(1)}${back(1)}Z`;
}
/** Laboratory work on the map of the biting side. `shape` is trimmed by the outline of the tooth. */
export function WorkOnTop({ id, a, mark, kind, natural, fine }: { fine?: boolean | undefined; id: string; a: Anatomy; mark: Mark; kind: "crown" | "inlay" | "onlay" | "overlay" | "endocrown"; natural: boolean }) {
  const work = workOf(mark), d = a.depth / 2, line = { fill: "none", stroke: work.edge, strokeDasharray: work.dash, strokeWidth: 1.5, strokeLinejoin: "round" as const };
  const whole = kind === "crown" || kind === "endocrown", thin = at(mark, "form") === "tabletop" ? .8 : .88, wrap = at(mark, "form") === "vonlay";
  const small = `translate(${a.middle.x * (1 - thin)} ${a.middle.y * (1 - thin)}) scale(${thin})`, shape = kind === "inlay" ? cavity(a, at(mark, "faces") || "MOD") : kind === "onlay" ? cavity(a, "MOD", at(mark, "cusps") === "lingual" ? "lingual" : "buccal") : "";
  const fill = { fill: `url(#${id}s)`, fillOpacity: work.plan ? .4 : 1 }, tone = shiny(work) ? c.dark : c.done;
  return <g>
    <Stuff id={`${id}s`} work={work} from={-d * 1.1} to={d * 1.1} /><clipPath id={`${id}o`}><path d={a.outline} /></clipPath>{shape && <clipPath id={`${id}z`}><path d={shape} /></clipPath>}
    <radialGradient id={`${id}h`}><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#fff" stopOpacity=".5" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
    {whole ? <path d={a.outline} {...fill} /> : shape ? <g clipPath={`url(#${id}o)`}><path d={shape} {...fill} /></g> : <><path d={a.outline} transform={small} {...fill} />{wrap && <g clipPath={`url(#${id}o)`}><path d={`M${-a.width} ${-a.width}H${a.width}V${-d * .4}H${-a.width}Z`} {...fill} /></g>}</>}
    {!work.plan && <g clipPath={`url(#${id}o)`}><g clipPath={shape ? `url(#${id}z)` : undefined}>
      {a.cusps.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${id}h)`} opacity={shiny(work) ? .6 : .9} />)}
      <path d={a.fissures} fill="none" stroke={tone} strokeWidth="2.6" strokeLinecap="round" opacity=".13" /><path d={a.fissures} fill="none" stroke={tone} strokeWidth=".9" strokeLinecap="round" opacity={kind === "inlay" ? .4 : .6} />
      {whole && <Round id={`${id}w`} d={a.outline} tone={tone} deep={.7} fine={fine} />}
    </g></g>}
    {whole ? <path d={a.outline} {...line} /> : shape ? <g clipPath={`url(#${id}o)`}><path d={shape} {...line} /><path d={a.outline} clipPath={`url(#${id}z)`} {...line} strokeWidth="2.6" /></g>
      : wrap ? <><path d={a.outline} transform={small} {...line} strokeWidth={1.5 / thin} /><clipPath id={`${id}y`}><rect x={-a.width} y={-a.width} width={a.width * 2} height={a.width - d * .4} /></clipPath><path d={a.outline} clipPath={`url(#${id}y)`} {...line} /></> : <path d={a.outline} transform={small} {...line} strokeWidth={1.5 / thin} />}
    {kind === "endocrown" && <rect x={a.middle.x - a.table.rx * .5} y={a.middle.y - a.table.ry * .5} width={a.table.rx} height={a.table.ry} rx="4" {...line} strokeWidth="1.2" strokeDasharray="2 1.6" />}
    {kind === "crown" && !natural && a.back && <><circle cx={a.middle.x} cy={a.middle.y} r="2.7" fill={c.enamel} stroke={work.edge} strokeWidth="1.1" /><path d={`M${a.middle.x - 1.2} ${a.middle.y}h2.4`} stroke={work.edge} strokeWidth=".9" /></>}
  </g>;
}
export function JointsOnTop({ id, a, mark, before, after, hangs }: { id: string; a: Anatomy; mark: Mark; before: boolean; after: boolean; hangs: boolean }) {
  const work = workOf(mark), x = a.width / 2, d = a.depth / 2, glued = at(mark, "design") === "adhesive" && !hangs;
  return <><Stuff id={`${id}s`} work={work} from={-d * 1.1} to={d * 1.1} />{([before && -1, after && 1].filter(Boolean) as number[]).map(s => {
    if (glued || (hangs && at(mark, "design") === "adhesive")) return <path key={s} d={hangs ? `M${s * (x + .6)} 1.5H${s * x * .7}Q${s * x * .6} 4 ${s * x * .7} 7H${s * (x + .6)}` : `M${s * (x + .5)} 1.5H${s * x * .82}C${s * x * .72} ${d * .5} ${s * x * .5} ${d * .74} ${s * x * .1} ${d * .84}L${s * x * .12} ${d * 1.02}C${s * x * .7} ${d * .96} ${s * x * .96} ${d * .6} ${s * (x + .5)} 7`} fill={`url(#${id}s)`} stroke={work.edge} strokeWidth="1.3" strokeDasharray={work.dash} strokeLinejoin="round" />;
    const [p, q] = [reach(a.around, s, -7), reach(a.around, s, 7)], out = s * (x + .6), over = `M${p} -7Q${s * x * .97} -4.6 ${out} -4`, under = `${out} 4Q${s * x * .97} 4.6 ${q} 7`;
    return <g key={s}><Fade id={`${id}m${s + 1}`} from={s * (x - 10)} to={s * (x - 2.5)} /><path d={`${over}L${under}L${s * (x - 10)} 7V-7Z`} fill={`url(#${id}s)`} mask={`url(#${id}m${s + 1})`} /><path d={`${over}M${under}`} fill="none" stroke={work.edge} strokeWidth="1.5" strokeDasharray={work.dash} strokeLinecap="round" /></g>;
  })}</>;
}
export function DentureOnTop({ id, a, mark, before, after, hangs }: { id: string; a: Anatomy; mark: Mark; before: boolean; after: boolean; hangs: boolean }) {
  const work = workOf(mark), x = a.width / 2, d = a.depth / 2, kind = at(mark, "base"), line = { fill: "none", stroke: work.edge, strokeDasharray: work.dash, strokeWidth: 1.4, strokeLinejoin: "round" as const };
  if (!hangs) {
    const s = before && !after ? -1 : 1;
    return <><Wire edge={work.edge} dash={work.dash} w={2.8} d={`M${s * x * .93} 0C${s * x * .98} ${-d * .7} ${s * x * .5} ${-d * .97} 0 ${-d * .95}S${-s * x * .7} ${-d * .86} ${-s * x * .82} ${-d * .5}`} /><Wire edge={work.edge} dash={work.dash} w={2.8} d={`M${s * x * .93} 0C${s * x * .98} ${d * .7} ${s * x * .5} ${d * .95} ${-s * x * .1} ${d * .93}`} /><ellipse cx={s * x * .74} cy={a.middle.y} rx={x * .2} ry={d * .2} fill={work.plan ? c.planSoft : c.steelSoft} stroke={work.edge} strokeWidth="1.2" /></>;
  }
  const top = -13.5, foot = 23.8, x0 = before ? -x - .5 : -x + .8, x1 = after ? x + .5 : x - .8, base = `M${x0} ${top + (before ? 0 : 5)}${before ? "" : `Q${x0} ${top} ${x0 + 5} ${top}`}H${after ? x1 : x1 - 5}${after ? "" : `Q${x1} ${top} ${x1} ${top + 5}`}V${after ? foot : foot - 5}${after ? "" : `Q${x1} ${foot} ${x1 - 5} ${foot}`}H${before ? x0 : x0 + 5}${before ? "" : `Q${x0} ${foot} ${x0} ${foot - 5}`}Z`;
  const teeth: Work = work.plan ? { ...work, stuff: "temporary" } : { plan: false, edge: work.edge, stuff: "temporary" };
  return <g><linearGradient id={`${id}p`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={top} y2={foot}><stop offset="0" stopColor={work.plan ? c.planSoft : "#e99c92"} /><stop offset="1" stopColor={work.plan ? c.planSoft : "#d5786e"} /></linearGradient>
    <clipPath id={`${id}q`}><path d={base} /></clipPath><path d={base} fill={`url(#${id}p)`} />
    {kind === "frame" && <g clipPath={`url(#${id}q)`}><rect x={-x - 1} y={foot - 7.6} width={a.width + 2} height="9" fill={work.plan ? c.planSoft : c.steelSoft} /><path d={`M${-x - 1} ${foot - 7.6}H${x + 1}`} stroke={work.edge} strokeWidth="1.1" /></g>}
    <path d={`${before ? `M${x0} ${top}` : `M${x0} ${foot - 5}V${top + 5}Q${x0} ${top} ${x0 + 5} ${top}`}H${after ? x1 : x1 - 5}${after ? "" : `Q${x1} ${top} ${x1} ${top + 5}V${foot - 5}`}M${after ? x1 : x1 - 5} ${foot}H${before ? x0 : x0 + 5}`} {...line} />
    <g transform="scale(.84)"><Stuff id={`${id}s`} work={teeth} from={-d} to={d} /><path d={a.outline} fill={`url(#${id}s)`} />{!work.plan && <Round id={`${id}w`} d={a.outline} tone={c.shade} deep={.7} />}<path d={a.fissures} fill="none" stroke={c.edge} strokeWidth="1.1" strokeLinecap="round" opacity=".55" /><path d={a.outline} {...line} strokeWidth="1.4" /></g>
  </g>;
}
