import type { OdontogramSurface } from "./data-model";

/**
 * Every tooth is drawn once, as an upper right tooth seen from the front: the neck lies on y = 0, the crown hangs
 * down (positive y), the roots go up, and mesial is on the right. The other three quadrants are mirrored from it.
 */
export type Root = { d: string; canal: string; tip: [number, number]; behind?: boolean };
export type Anatomy = {
  /** Room the tooth takes in the arch; neighbours touch. */
  width: number;
  crown: string;
  crownHeight: number;
  neck: number;
  rootLength: number;
  roots: Root[];
  chamber: string;
  /** Where the roots part, for teeth that have more than one. */
  fork?: number;
  outline: string;
  depth: number;
  fissures: string;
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

const n = (value: number) => Math.round(value * 100) / 100;
type Point = [number, number];

/** A root from the neck to a rounded tip. `from`/`to` are its edges at the start, `lean` carries the tip sideways. */
function rootShape(from: number, to: number, length: number, tip: number, start = 0, thick = 1): string {
  const w = (to - from) / 2, end = -length, r = 2.5 * thick;
  return `M${n(from)} ${n(start)}C${n(from - .3)} ${n(end * .34)} ${n(tip - w * .62 * thick)} ${n(end * .68)} ${n(tip - r)} ${n(end + 2.6)}`
    + `Q${n(tip)} ${n(end - 1.8)} ${n(tip + r)} ${n(end + 2.6)}C${n(tip + w * .62 * thick)} ${n(end * .68)} ${n(to + .3)} ${n(end * .34)} ${n(to)} ${n(start)}Z`;
}
/** The canal follows the same line and stops short of the tip. */
function canalShape(from: number, length: number, tip: number, wide: number, start: number): string {
  const end = -length + 4.5;
  return `M${n(from - wide)} ${n(start)}C${n(from - wide * .8)} ${n(end * .4)} ${n(tip - 1.5)} ${n(end * .72)} ${n(tip - .5)} ${n(end)}`
    + `L${n(tip + .5)} ${n(end)}C${n(tip + 1.5)} ${n(end * .72)} ${n(from + wide * .8)} ${n(end * .4)} ${n(from + wide)} ${n(start)}Z`;
}
const smooth = (points: Point[]) => {
  // Closed curve through the points (Catmull-Rom), so an outline is a short list of landmarks.
  const at = (i: number) => points[(i + points.length) % points.length]!;
  return points.map((p, i) => {
    const [a, b, c, d] = [at(i - 1), p, at(i + 1), at(i + 2)];
    const head = i === 0 ? `M${n(b[0])} ${n(b[1])}` : "";
    return `${head}C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (d[0] - b[0]) / 6)} ${n(c[1] - (d[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }).join("") + "Z";
};

/** The biting edge from distal to mesial, as landmarks in shares of the crown's half width and height. */
type Edge = Point[];
const edges = {
  incisor: [[-1, .62], [-.98, .84], [-.8, .97], [-.3, 1], [.35, 1], [.82, .99], [.98, .88], [1, .66]],
  lateral: [[-1, .56], [-.95, .78], [-.7, .94], [-.1, 1], [.5, .99], [.84, .95], [.98, .82], [1, .6]],
  lowerIncisor: [[-1, .72], [-1, .9], [-.82, .99], [-.2, 1], [.3, 1], [.84, .99], [1, .9], [1, .72]],
  canine: [[-1, .5], [-.96, .64], [-.6, .82], [-.16, .97], [.06, 1], [.26, .96], [.66, .82], [.96, .68], [1, .52]],
  premolar: [[-1, .5], [-.98, .7], [-.7, .84], [-.2, .97], [0, 1], [.2, .97], [.7, .85], [.98, .72], [1, .5]],
  twoCusps: [[-1, .52], [-.99, .78], [-.8, .94], [-.5, 1], [-.2, .91], [0, .85], [.2, .92], [.52, 1], [.82, .95], [.99, .78], [1, .5]],
  threeCusps: [[-1, .52], [-.99, .76], [-.84, .92], [-.66, .97], [-.46, .88], [-.3, .92], [-.06, 1], [.16, .87], [.34, .93], [.58, 1], [.84, .93], [.99, .76], [1, .5]],
} satisfies Record<string, Edge>;

type Make = {
  w: number; h: number; neck: number; root: number; edge: keyof typeof edges;
  roots?: "one" | "two" | "three" | "buccalPalatal" | "fused"; spread?: number; lean?: number; rise?: number;
  depth: number; top: "blade" | "canine" | "premolar" | "molar" | "lowerMolar" | "lowerFive";
};

function crownShape({ w, h, neck, edge, rise = 4.6 }: Make): string {
  const half = w / 2, line = edges[edge].map(([x, y]) => [x * half, y * h] as Point);
  const [first, last] = [line[0]!, line.at(-1)!];
  let d = `M${n(-neck)} 0C${n(-neck - 1.4)} ${n(h * .16)} ${n(first[0])} ${n(h * .3)} ${n(first[0])} ${n(first[1])}`;
  for (let i = 0; i < line.length - 1; i++) {
    const [a, b, c, e] = [line[i - 1] ?? line[i]!, line[i]!, line[i + 1]!, line[i + 2] ?? line[i + 1]!];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return d + `C${n(last[0])} ${n(h * .3)} ${n(neck + 1.4)} ${n(h * .16)} ${n(neck)} 0C${n(neck * .5)} ${n(-rise)} ${n(-neck * .5)} ${n(-rise)} ${n(-neck)} 0Z`;
}

/** Seen from the biting side; the cheek is at the top. */
function table(w: number, depth: number, top: Make["top"]): { outline: string; fissures: string } {
  const x = w / 2, y = depth / 2;
  if (top === "blade" || top === "canine") {
    const peak = top === "canine" ? .12 : 0;
    return {
      outline: smooth([[-x * .96, -y * .3], [-x * .6, -y * (.86 - peak)], [0, -y], [x * .6, -y * (.86 - peak)], [x * .96, -y * .3], [x * .66, y * .42], [x * .24, y * .94], [-x * .24, y * .94], [-x * .66, y * .42]]),
      fissures: top === "canine" ? `M${n(-x * .62)} ${n(-y * .2)}Q0 ${n(-y * .52)} ${n(x * .62)} ${n(-y * .2)}M0 ${n(-y * .36)}V${n(y * .5)}`
        : `M${n(-x * .74)} ${n(-y * .3)}Q0 ${n(-y * .5)} ${n(x * .74)} ${n(-y * .3)}M${n(-x * .34)} ${n(y * .36)}Q0 ${n(y * .62)} ${n(x * .34)} ${n(y * .36)}`,
    };
  }
  if (top === "premolar") return {
    outline: smooth([[-x * .8, -y * .62], [-x * .3, -y * .98], [x * .3, -y * .98], [x * .8, -y * .62], [x * .96, 0], [x * .72, y * .66], [x * .28, y * .98], [-x * .28, y * .98], [-x * .72, y * .66], [-x * .96, 0]]),
    fissures: `M${n(-x * .4)} 0Q0 ${n(y * .07)} ${n(x * .4)} 0M${n(-x * .54)} ${n(-y * .16)}L${n(-x * .4)} 0L${n(-x * .52)} ${n(y * .17)}M${n(x * .54)} ${n(-y * .16)}L${n(x * .4)} 0L${n(x * .52)} ${n(y * .17)}`,
  };
  if (top === "molar") return {
    outline: smooth([[-x * .84, -y * .7], [-x * .42, -y * .96], [0, -y * .86], [x * .46, -y * .98], [x * .92, -y * .7], [x * .97, 0], [x * .84, y * .74], [x * .42, y * .98], [0, y * .88], [-x * .5, y * .92], [-x * .94, y * .56], [-x * .92, -y * .06]]),
    fissures: `M${n(-x * .06)} ${n(-y * .56)}Q${n(-x * .02)} ${n(-y * .22)} ${n(x * .1)} ${n(-y * .04)}Q${n(x * .34)} ${n(-y * .02)} ${n(x * .54)} ${n(-y * .2)}M${n(x * .1)} ${n(-y * .04)}Q${n(-x * .1)} ${n(y * .16)} ${n(-x * .4)} ${n(-y * .02)}M${n(-x * .56)} ${n(y * .18)}Q${n(-x * .28)} ${n(y * .26)} ${n(-x * .2)} ${n(y * .56)}`,
  };
  const five = top === "lowerFive";
  return {
    outline: smooth([[-x * .9, -y * .6], [-x * .56, -y * .94], [-x * .1, -y * .92], [x * .4, -y * .98], [x * .88, -y * .7], [x * .97, 0], [x * .88, y * .7], [x * .42, y * .97], [0, y * .9], [-x * .42, y * .97], [-x * .88, y * .68], [-x * .97, 0]]),
    fissures: `M${n(-x * .58)} ${n(y * .04)}Q${n(-x * .3)} ${n(-y * .12)} 0 ${n(y * .03)}Q${n(x * .3)} ${n(y * .14)} ${n(x * .58)} ${n(-y * .02)}M0 ${n(y * .03)}Q${n(-x * .05)} ${n(y * .3)} ${n(x * .02)} ${n(y * .56)}M${n(x * .14)} ${n(y * .08)}Q${n(x * .17)} ${n(-y * .24)} ${n(x * .1)} ${n(-y * .56)}`
      + (five ? `M${n(-x * .3)} ${n(-y * .05)}Q${n(-x * .42)} ${n(-y * .28)} ${n(-x * .44)} ${n(-y * .54)}` : ""),
  };
}

function make(spec: Make): Anatomy {
  const { w, h, neck, root, roots = "one", spread = 0, lean = -1.6, depth, top } = spec;
  const list: Root[] = [];
  const branch = (from: number, to: number, length: number, tip: number, canal: number, behind?: boolean, start = 0) =>
    list.push({ d: rootShape(from, to, length, tip, start), canal: canalShape(canal, length, tip, behind ? 1.8 : 2.1, start - 1), tip: [tip, -length], ...(behind ? { behind } : {}) });
  let fork: number | undefined;
  if (roots === "one" || roots === "fused") branch(-neck, neck, root, lean, 0);
  if (roots === "buccalPalatal") {
    branch(-neck * .2, neck, root * .97, neck * .46, neck * .34, true);
    branch(-neck, neck * .72, root, -neck * .34, -neck * .2);
    fork = root * .52;
  }
  if (roots === "two" || roots === "three") {
    if (roots === "three") branch(-neck * .5, neck * .5, root * 1.06, 0, 0, true);
    fork = root * .3;
    const tipM = spread * .82, tipD = -spread;
    // Both front roots share one trunk: a single outline with the fork cut into it.
    const inner = fork, L = root, S = root * .95;
    const trunk = `M${n(-neck)} 0C${n(-neck - .6)} ${n(-S * .3)} ${n(tipD - 5.6)} ${n(-S * .66)} ${n(tipD - 2.4)} ${n(-S + 2.4)}Q${n(tipD)} ${n(-S - 1.6)} ${n(tipD + 2.4)} ${n(-S + 2.6)}`
      + `C${n(tipD + 5)} ${n(-S * .66)} ${n(-4.4)} ${n(-inner - 9)} 0 ${n(-inner)}C${n(4.4)} ${n(-inner - 9)} ${n(tipM - 4.8)} ${n(-L * .66)} ${n(tipM - 2.4)} ${n(-L + 2.6)}`
      + `Q${n(tipM)} ${n(-L - 1.6)} ${n(tipM + 2.4)} ${n(-L + 2.4)}C${n(tipM + 5.6)} ${n(-L * .66)} ${n(neck + .6)} ${n(-L * .3)} ${n(neck)} 0Z`;
    list.push({ d: trunk, canal: canalShape(-neck * .5, S, tipD, 2.1, 0), tip: [tipD, -S] });
    list.push({ d: "", canal: canalShape(neck * .5, L, tipM, 2.1, 0), tip: [tipM, -L] });
  }
  const many = roots !== "one", cw = many ? neck * .68 : neck * .42, low = h * (many ? .34 : .46);
  const chamber = many
    ? `M${n(-cw)} -2Q0 ${n(-4.5)} ${n(cw)} -2C${n(cw + 1)} ${n(low * .5)} ${n(cw * 1.02)} ${n(low * .8)} ${n(cw * .92)} ${n(low * 1.12)}Q${n(cw * .5)} ${n(low * .74)} 0 ${n(low * .72)}Q${n(-cw * .5)} ${n(low * .74)} ${n(-cw * .92)} ${n(low * 1.12)}C${n(-cw * 1.02)} ${n(low * .8)} ${n(-cw - 1)} ${n(low * .5)} ${n(-cw)} -2Z`
    : `M-2.1 -2C${n(-cw)} ${n(low * .2)} ${n(-cw)} ${n(low * .7)} ${n(-cw * .7)} ${n(low)}Q0 ${n(low * .86)} ${n(cw * .7)} ${n(low)}C${n(cw)} ${n(low * .7)} ${n(cw)} ${n(low * .2)} 2.1 -2Z`;
  return { width: w + 1.6, crown: crownShape(spec), crownHeight: h, neck, rootLength: root, roots: list, chamber, ...(fork ? { fork } : {}), depth, ...table(w, depth, top) };
}

const upper: Make[] = [
  { w: 35, h: 37, neck: 12.4, root: 45, edge: "incisor", depth: 27, top: "blade" },
  { w: 27, h: 33, neck: 9.8, root: 44, edge: "lateral", lean: -2.6, depth: 24, top: "blade" },
  { w: 31, h: 37, neck: 11.6, root: 54, edge: "canine", lean: -2, depth: 30, top: "canine" },
  { w: 29, h: 31, neck: 11.4, root: 46, edge: "premolar", roots: "buccalPalatal", depth: 36, top: "premolar" },
  { w: 28, h: 29, neck: 11, root: 46, edge: "premolar", depth: 35, top: "premolar" },
  { w: 44, h: 28, neck: 17.6, root: 43, edge: "twoCusps", roots: "three", spread: 14.5, rise: 3, depth: 42, top: "molar" },
  { w: 41, h: 27, neck: 16.4, root: 41, edge: "twoCusps", roots: "three", spread: 10.5, rise: 3, depth: 41, top: "molar" },
  { w: 36, h: 25, neck: 14, root: 35, edge: "twoCusps", roots: "three", spread: 6, rise: 3, depth: 37, top: "molar" },
];
const lower: Make[] = [
  { w: 22, h: 31, neck: 8, root: 42, edge: "lowerIncisor", lean: -1, depth: 24, top: "blade" },
  { w: 24, h: 32, neck: 8.6, root: 45, edge: "lowerIncisor", depth: 25, top: "blade" },
  { w: 29, h: 38, neck: 10.8, root: 52, edge: "canine", lean: -2, depth: 30, top: "canine" },
  { w: 29, h: 32, neck: 10.8, root: 46, edge: "premolar", lean: -2.2, depth: 31, top: "premolar" },
  { w: 30, h: 30, neck: 11.2, root: 46, edge: "premolar", lean: -2.4, depth: 33, top: "premolar" },
  { w: 47, h: 28, neck: 18.6, root: 45, edge: "threeCusps", roots: "two", spread: 13.5, rise: 3, depth: 40, top: "lowerFive" },
  { w: 44, h: 27, neck: 17.4, root: 43, edge: "twoCusps", roots: "two", spread: 10.5, rise: 3, depth: 39, top: "lowerMolar" },
  { w: 40, h: 25, neck: 15.4, root: 36, edge: "twoCusps", roots: "two", spread: 7, rise: 3, depth: 36, top: "lowerMolar" },
];
// Milk teeth: smaller, rounder, with a tight neck and roots that spread wide around the tooth to come.
const milkUpper: Make[] = [
  { w: 30, h: 25, neck: 10, root: 35, edge: "incisor", depth: 24, top: "blade" },
  { w: 25, h: 24, neck: 8.4, root: 35, edge: "lateral", lean: -2, depth: 22, top: "blade" },
  { w: 29, h: 27, neck: 9.6, root: 41, edge: "canine", depth: 26, top: "canine" },
  { w: 34, h: 22, neck: 12, root: 32, edge: "twoCusps", roots: "three", spread: 14, rise: 2.4, depth: 34, top: "molar" },
  { w: 41, h: 24, neck: 14.4, root: 35, edge: "twoCusps", roots: "three", spread: 16.5, rise: 2.4, depth: 39, top: "molar" },
];
const milkLower: Make[] = [
  { w: 21, h: 23, neck: 7.2, root: 34, edge: "lowerIncisor", lean: -1, depth: 21, top: "blade" },
  { w: 23, h: 24, neck: 7.8, root: 35, edge: "lowerIncisor", depth: 22, top: "blade" },
  { w: 27, h: 27, neck: 9, root: 40, edge: "canine", depth: 25, top: "canine" },
  { w: 37, h: 23, neck: 12.6, root: 33, edge: "twoCusps", roots: "two", spread: 14, rise: 2.4, depth: 32, top: "lowerMolar" },
  { w: 44, h: 24, neck: 15.2, root: 35, edge: "threeCusps", roots: "two", spread: 16.5, rise: 2.4, depth: 37, top: "lowerFive" },
];
const cache = new Map<string, Anatomy>();
export function anatomy(tooth: string): Anatomy {
  const set = isPrimary(tooth) ? (isUpper(tooth) ? milkUpper : milkLower) : isUpper(tooth) ? upper : lower;
  const key = `${isPrimary(tooth) ? "m" : "a"}${isUpper(tooth) ? "u" : "l"}${position(tooth)}`;
  let made = cache.get(key);
  if (!made) cache.set(key, made = make(set[position(tooth) - 1]!));
  return made;
}
/** One height for every cell, so that necks line up along the arch. */
export const view = { rootRoom: 58, crownRoom: 41, table: 46 } as const;
