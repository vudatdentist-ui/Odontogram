import type { OdontogramSurface } from "./data-model";

import { shapes, type P, type RootShape, type ToothShape } from "./tooth-shapes";

/**
 * Every tooth is drawn once, as an upper right tooth seen from the front: the neck lies on y = 0, the crown hangs
 * down (positive y), the roots go up, and mesial is on the right. The other three quadrants are mirrored from it.
 */
export type Root = { d: string; canal: string; tip: [number, number]; behind?: boolean };
type Swell = { x: number; y: number; rx: number; ry: number };
export type Anatomy = {
  /** Room the tooth takes in the arch; neighbours touch. */
  width: number;
  crown: string;
  /** The crown without its neck line. */
  rim: string;
  /** Cusps of the far side that show between those in front. */
  back?: string;
  crownHeight: number;
  /** Half the width of the neck. */
  neck: number;
  rootLength: number;
  roots: Root[];
  chamber: string;
  /** Where the roots part, for teeth that have more than one. */
  fork?: number;
  /** Shallow lines and raised parts that give the front of the crown its shape. */
  grooves: string;
  swell: Swell[];
  outline: string;
  /** The five faces as seen from the biting side, each with its own closed outline: together they fill the tooth. */
  faces: Record<"B" | "L" | "M" | "D" | "top", string>;
  /** Where the four outer faces part. */
  seams: string;
  middle: { x: number; y: number };
  /** Half the size of the biting face. */
  table: { rx: number; ry: number };
  depth: number;
  fissures: string;
  cusps: Swell[];
  /** From the top of each cusp towards the middle, and the pits where grooves meet. */
  ridges: string;
  pits: { x: number; y: number }[];
  /** The crown's outline as a row of points, for work that ends part of the way down. */
  contour: P[];
  /** The outline seen from the biting side, in the same way. */
  around: P[];
};

export const arches = {
  adult: {
    upper: ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"],
    lower: ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"],
  },
  primary: {
    upper: ["55", "54", "53", "52", "51", "61", "62", "63", "64", "65"],
    lower: ["85", "84", "83", "82", "81", "71", "72", "73", "74", "75"],
  },
} as const;
export const allTeeth: readonly string[] = [arches.adult, arches.primary].flatMap(set => [...set.upper, ...set.lower]);

export const isTooth = (tooth: unknown): tooth is string => typeof tooth === "string" && allTeeth.includes(tooth);
export const isPrimary = (tooth: string) => Number(tooth[0]) > 4;
export const isUpper = (tooth: string) => "1256".includes(tooth[0]!);
export const isRight = (tooth: string) => "1458".includes(tooth[0]!);
export const position = (tooth: string) => Number(tooth[1]);
export const isFront = (tooth: string) => position(tooth) <= 3;
export const archOf = (tooth: string): readonly string[] => arches[isPrimary(tooth) ? "primary" : "adult"][isUpper(tooth) ? "upper" : "lower"];
export const surfacesOf = (tooth: string): OdontogramSurface[] => ["M", "D", "B", "L", isFront(tooth) ? "I" : "O"];
export const hasFork = (tooth: string) => anatomy(tooth).fork !== undefined;

/** Units of the drawing in one millimetre: across, down the crown, along the root, and cheek to tongue. Roots are a little shortened. */
const X = 4.4, CROWN = 4.2, ROOT = 3.6, DEEP = 4.2;
const n = (value: number) => Math.round(value * 100) / 100;
const front = (p: P): P => [p[0] * X, p[1] * (p[1] > 0 ? CROWN : ROOT)];
const above = (p: P): P => [p[0] * X, p[1] * DEEP];

/** A smooth line through landmarks (Catmull-Rom), so that a shape stays a short list of measured points. */
function curve(points: P[], closed = false): string {
  const at = (i: number) => closed ? points[(i + points.length) % points.length]! : points[Math.max(0, Math.min(points.length - 1, i))]!;
  let d = `M${n(points[0]![0])} ${n(points[0]![1])}`;
  for (let i = 0; i < points.length - (closed ? 0 : 1); i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}
/** A canal is widest at the chamber and draws in towards the tip. */
function canal(line: P[], wide: number): string {
  const middle = line.map(front), sides = middle.map((p, i) => {
    const a = middle[Math.max(0, i - 1)]!, b = middle[Math.min(middle.length - 1, i + 1)]!, long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wide * (1 - .72 * i / (middle.length - 1));
    return [(b[1] - a[1]) / long * w, -(b[0] - a[0]) / long * w] as const;
  });
  return curve([...middle.map((p, i): P => [p[0] + sides[i]![0], p[1] + sides[i]![1]]), ...middle.map((p, i): P => [p[0] - sides[i]![0], p[1] - sides[i]![1]]).reverse()]) + "Z";
}
const swells = (list: ToothShape["swell"], place: (p: P) => P): Swell[] => list.map(([x, y, rx, ry]) => { const at = place([x, y]), size = place([rx, ry]); return { x: n(at[0]), y: n(at[1]), rx: n(size[0]), ry: n(size[1]) }; });

function make(shape: ToothShape): Anatomy {
  const crown = shape.crown.map(front), [first, last] = [crown[0]!, crown.at(-1)!], rise = -shape.rise * ROOT;
  const xs = shape.crown.map(p => p[0]), half = Math.max(...xs.map(Math.abs));
  const root = ({ line, canal: middle, behind }: RootShape): Root => {
    const end = front(middle.at(-1)!);
    // The tip lies where the canal ends, at the deepest point of the outline there.
    const tips = (line.length ? line : shape.roots.find(other => other.line.length && !other.behind)!.line).map(front).filter(p => Math.abs(p[0] - end[0]) < 6), tip = tips.reduce((a, b) => b[1] < a[1] ? b : a, end);
    return { d: line.length ? `${curve(line.map(front))}L${n(front(line.at(-1)!)[0])} 6H${n(front(line[0]!)[0])}Z` : "", canal: canal(middle, behind ? 1.7 : shape.roots.length > 1 ? 1.9 : 2.1), tip: [n(end[0]), n(tip[1])], ...(behind ? { behind } : {}) };
  };
  const outline = shape.top.outline.map(above);
  return {
    width: n(half * 2 * X + 1), rim: curve(crown), crown: `${curve(crown)}C${n(last[0] * .62)} ${n(rise * .78)} ${n(last[0] * .34)} ${n(rise)} 0 ${n(rise)}S${n(first[0] * .62)} ${n(rise * .78)} ${n(first[0])} ${n(first[1])}Z`,
    ...(shape.back ? { back: `${curve(shape.back.map(front))}Z` } : {}), crownHeight: n(Math.max(...crown.map(p => p[1]))), neck: n((last[0] - first[0]) / 2), rootLength: n(-Math.min(...shape.roots.filter(r => !r.behind).flatMap(r => r.line.map(p => front(p)[1])))),
    roots: shape.roots.map(root), chamber: curve(shape.pulp.map(front), true), ...(shape.fork ? { fork: n(shape.fork * ROOT) } : {}),
    grooves: shape.grooves.map(line => curve(line.map(front))).join(""), swell: swells(shape.swell, p => [p[0] * X, p[1] * CROWN]),
    outline: curve(outline, true), ...parts(shape.top.table.map(above), outline, shape.top.table.length === 8),
    depth: n(Math.max(...outline.map(p => Math.abs(p[1]))) * 2), fissures: shape.top.fissures.map(line => curve(line.map(above))).join(""), cusps: swells(shape.top.cusps, above), ridges: shape.top.table.length === 8 ? "" : shape.top.cusps.map(([x, y]) => { const [a, b] = [above([x * 1.02, y * 1.06]), above([x * .36, y * .34])]; return `M${n(a[0])} ${n(a[1])}Q${n((a[0] + b[0]) / 2 + (b[1] - a[1]) * .1)} ${n((a[1] + b[1]) / 2)} ${n(b[0])} ${n(b[1])}`; }).join(""),
    pits: meetings(shape.top.fissures).map(p => { const at = above(p); return { x: n(at[0]), y: n(at[1]) }; }), around: steps(outline, 6), contour: steps(crown, 6).slice(0, (crown.length - 1) * 6),
  };
}
/** The same smooth line as a row of short steps, to cut faces from. */
function steps(points: P[], each = 7): P[] {
  const at = (i: number) => points[(i + points.length) % points.length]!;
  return points.flatMap((_, i) => Array.from({ length: each }, (_, k): P => {
    const s = k / each, [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const on = (q: 0 | 1) => .5 * (2 * b[q] + (c[q] - a[q]) * s + (2 * a[q] - 5 * b[q] + 4 * c[q] - e[q]) * s * s + (3 * b[q] - a[q] - 3 * c[q] + e[q]) * s ** 3);
    return [on(0), on(1)];
  }));
}
/** Where a groove starts from another one lies a pit. */
const meetings = (lines: P[][]): P[] => lines.length < 3 ? [] : [...new Map(lines.slice(1).map(line => line[0]!).filter(p => lines.filter(line => line.some(q => q[0] === p[0] && q[1] === p[1])).length > 1).map(p => [p.join(), p])).values()];
/** The four outer faces lie between the rim of the biting face and the outline; they part at four corners. */
function parts(rim: P[], outline: P[], isFront: boolean): Pick<Anatomy, "faces" | "seams" | "middle" | "table"> {
  const inside = steps(rim), outside = steps(outline), box = (list: P[], q: 0 | 1) => [Math.min(...list.map(p => p[q])), Math.max(...list.map(p => p[q]))] as const;
  const [[left, right], [high, low], [, far], [, deep]] = [box(inside, 0), box(inside, 1), box(outside, 0), box(outside, 1)], middle: P = [(left + right) / 2, (high + low) / 2];
  const corners = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([sx, sy]) => {
    const wanted: P = isFront ? [middle[0] + sx * (right - left) / 2 * (sy < 0 ? .7 : .62), sy < 0 ? high : low] : [middle[0] + sx * (right - left) / 2, middle[1] + sy * (low - high) / 2];
    const from = inside.reduce((best, p, i) => Math.hypot(p[0] - wanted[0], p[1] - wanted[1]) < Math.hypot(inside[best]![0] - wanted[0], inside[best]![1] - wanted[1]) ? i : best, 0), start = inside[from]!;
    const way: P = isFront ? [sx * far * (sy < 0 ? .55 : .2), sy * deep] : [start[0] - middle[0], start[1] - middle[1]];
    // Where this line leaves the tooth.
    let hit = 0, end: P = start, reach = Infinity;
    outside.forEach((p, i) => {
      const q = outside[(i + 1) % outside.length]!, [ex, ey] = [q[0] - p[0], q[1] - p[1]], cross = way[0] * ey - way[1] * ex;
      if (Math.abs(cross) < 1e-9) return;
      const t = ((p[0] - start[0]) * ey - (p[1] - start[1]) * ex) / cross, s = ((p[0] - start[0]) * way[1] - (p[1] - start[1]) * way[0]) / cross;
      if (t > 0 && s >= 0 && s <= 1 && t < reach) [reach, hit, end] = [t, i, [start[0] + way[0] * t, start[1] + way[1] * t]];
    });
    return { from, start, hit, end };
  });
  const walk = (list: P[], a: number, b: number): P[] => { const out: P[] = []; for (let i = (a + 1) % list.length; i !== (b + 1) % list.length; i = (i + 1) % list.length) out.push(list[i]!); return out; };
  const draw = (list: P[]) => `M${list.map(p => `${n(p[0])} ${n(p[1])}`).join("L")}Z`;
  const face = (i: number) => { const [a, b] = [corners[i]!, corners[(i + 1) % 4]!]; return draw([a.end, ...walk(outside, a.hit, b.hit), b.end, ...[a.start, ...walk(inside, a.from, b.from)].reverse()]); };
  return { faces: { B: face(0), M: face(1), L: face(2), D: face(3), top: curve(rim, true) }, seams: corners.map(({ start, end }) => `M${n(start[0])} ${n(start[1])}L${n(end[0])} ${n(end[1])}`).join(""), middle: { x: n(middle[0]), y: n(middle[1]) }, table: { rx: n((right - left) / 2), ry: n((low - high) / 2) } };
}
const cache = new Map<string, Anatomy>();
export function anatomy(tooth: string): Anatomy {
  const set = isPrimary(tooth) ? (isUpper(tooth) ? "milkUpper" : "milkLower") : isUpper(tooth) ? "upper" : "lower", key = set + position(tooth);
  let made = cache.get(key);
  if (!made) cache.set(key, made = make(shapes[set][position(tooth) - 1]!));
  return made;
}
/** One height for every cell, so that necks line up along the arch. */
export const view = { rootRoom: 66, crownRoom: 50, table: 50 } as const;
