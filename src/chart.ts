import { archOf, isPrimary, isTooth, surfacesOf } from "./anatomy";
import { choiceText, contradicts, faceById, facesGone, findingById, bridge as bridgeFinding, isTreatment, isWork, say, statusText } from "./catalog";
import type { GeneralAssessmentState, LegacyOdontogramData, OdontogramData, OdontogramDataInput, OdontogramEntry as Entry, OdontogramRegion, OdontogramSurface } from "./data-model";

type Attributes = NonNullable<Entry["attributes"]>;
const dentition = (tooth: string) => (isPrimary(tooth) ? "primary" : "adult") as "primary" | "adult";

export const emptyAssessment = (): GeneralAssessmentState => ({ both: {}, upper: {}, lower: {}, notes: { both: "", upper: "", lower: "" } });
export const emptyChart = (): OdontogramData => ({ version: 2, entries: [], generalAssessment: emptyAssessment() });

export const faceId = (tooth: string, surface: OdontogramSurface) => `surface:${tooth}:${surface}`;
export const markId = (tooth: string, id: string) => `marker:${tooth}:${id}`;

/** What an entry is about. Entries this version does not know are kept as they came and shown by name. */
export function conceptOf(entry: Entry): { type: "face" | "mark" | "bridge" | "region" | "perio" | "other"; id: string } {
  const { scope } = entry.target;
  if (entry.conceptId === "periodontal") return { type: "perio", id: "periodontal" };
  if (entry.conceptId === "bridge" && scope === "span") return { type: "bridge", id: "bridge" };
  const marker = entry.attributes?.markerId ?? (entry.conceptId.startsWith("marker.") ? entry.conceptId.slice(7) : undefined);
  if (findingById(marker) && (scope === "tooth" || scope === "region")) return { type: "mark", id: String(marker) };
  const condition = faceById(entry.attributes?.conditionId)?.id ?? conditionByConcept(entry);
  if (condition && scope === "surface" && entry.target.surface) return { type: "face", id: condition };
  if (condition && scope === "region") return { type: "region", id: condition };
  return { type: "other", id: entry.conceptId };
}
const byConcept: Record<string, string> = { caries: "caries", restoration: "existing", "inlay-onlay": "inlayOnlay", sealant: "sealant", veneer: "veneer", wear: "wear", sound: "sound", treatment: "planned", watch: "watch" };
const conditionByConcept = (entry: Entry) => byConcept[entry.conceptId];

export function faceEntry(tooth: string, surface: OdontogramSurface, id: string, attributes: Attributes = {}, planned = false): Entry {
  const finding = faceById(id)!;
  return {
    id: faceId(tooth, surface), conceptId: finding.conceptId, kind: finding.kind, status: planned && isWork(id) ? "planned" : finding.status,
    target: { scope: "surface", teeth: [tooth], surface, dentition: dentition(tooth) }, attributes: { conditionId: id, ...attributes },
  };
}
export function markEntry(tooth: string, id: string, region?: OdontogramRegion, attributes: Attributes = {}, planned = false): Entry {
  const finding = findingById(id)!, part = (finding.regions && region) || finding.region;
  return {
    id: markId(tooth, id), conceptId: `marker.${id}`, kind: finding.kind, status: planned && isTreatment(id) ? "planned" : finding.status,
    target: { scope: part ? "region" : "tooth", teeth: [tooth], ...(part ? { region: part } : {}), dentition: dentition(tooth) }, attributes: { markerId: id, ...attributes },
  };
}
export function bridgeEntry(teeth: string[], attributes?: Attributes, planned = false): Entry {
  const kind = dentition(teeth[0]!);
  return {
    id: `bridge:${kind}:${teeth.join("-")}`, conceptId: "bridge", kind: "prosthesis", status: planned ? "planned" : "existing",
    target: { scope: "span", teeth: [...teeth], dentition: kind }, ...(attributes && Object.keys(attributes).length ? { attributes } : {}),
  };
}
/** Neighbouring teeth of one arch, in order; anything else cannot carry a bridge. */
export function span(teeth: readonly string[]): string[] | null {
  if (teeth.length < 2) return null;
  const arch = archOf(teeth[0]!), at = [...new Set(teeth)].map(tooth => arch.indexOf(tooth)).sort((a, b) => a - b);
  return at[0]! >= 0 && at.every((place, i) => i === 0 || place === at[i - 1]! + 1) ? at.map(place => arch[place]!) : null;
}

const readable = (entry: unknown): entry is Entry => {
  const { id, conceptId, kind, status, target } = (entry ?? {}) as Partial<Entry>;
  return typeof id === "string" && !!id && typeof conceptId === "string" && !!conceptId && ["condition", "restoration", "procedure", "prosthesis"].includes(kind!)
    && ["observed", "existing", "planned", "monitoring"].includes(status!) && ["tooth", "surface", "region", "span"].includes(target?.scope as string)
    && Array.isArray(target?.teeth) && target.teeth.every(isTooth);
};
/** Reads a chart of either version. Nothing is dropped or tidied on the way in: opening a chart is not an edit. */
export function readChart(value?: OdontogramDataInput): OdontogramData {
  if (!value) return emptyChart();
  const notes = (from: Partial<GeneralAssessmentState> | undefined): GeneralAssessmentState => ({
    both: { ...from?.both }, upper: { ...from?.upper }, lower: { ...from?.lower }, notes: { both: from?.notes?.both ?? "", upper: from?.notes?.upper ?? "", lower: from?.notes?.lower ?? "" },
  });
  if (value.version === 1) return { version: 2, entries: fromFirstVersion(value), generalAssessment: notes(value.quickDiagnosis as Partial<GeneralAssessmentState>) };
  return { version: 2, entries: (Array.isArray(value.entries) ? value.entries : []).filter(readable), generalAssessment: notes(value.generalAssessment) };
}
function fromFirstVersion(old: LegacyOdontogramData): Entry[] {
  const pairs = (state: object | undefined) => Object.entries(state ?? {}).map(([key, value]) => [...key.split("."), value] as [string, string, unknown]).filter(([tooth]) => isTooth(tooth));
  return [
    ...pairs(old.surfaceState).filter(([tooth, face, id]) => faceById(id) && surfacesOf(tooth).includes(face as OdontogramSurface)).map(([tooth, face, id]) => faceEntry(tooth, face as OdontogramSurface, String(id))),
    ...pairs(old.anatomyState).filter(([, region, id]) => faceById(id) && (region === "crown" || region === "root")).map(([tooth, region, id]): Entry => {
      const finding = faceById(id)!;
      return { id: `region:${tooth}:${region}:condition`, conceptId: finding.conceptId, kind: finding.kind, status: finding.status, target: { scope: "region", teeth: [tooth], region: region as OdontogramRegion, dentition: dentition(tooth) }, attributes: { conditionId: String(id) } };
    }),
    ...pairs(old.markerState).filter(([, id, on]) => on === true && findingById(id)).map(([tooth, id]) => markEntry(tooth, id)),
    ...(old.bridges ?? []).flatMap(item => { const teeth = item.teeth.every(isTooth) ? span(item.teeth) : null; return teeth ? [bridgeEntry(teeth)] : []; }),
  ];
}

export type Mark = { entry: Entry; id: string; look: "bad" | "done" | "plan" | "worn" };
/** Everything there is to draw on one tooth. */
export type Look = { marks: Record<string, Mark>; faces: Partial<Record<OdontogramSurface, Mark>>; regions: Partial<Record<OdontogramRegion, Mark>>; bridge?: Mark & { before: boolean; after: boolean }; denture?: { before: boolean; after: boolean } };
const lookOf = (entry: Entry, work: boolean): Mark["look"] => entry.status === "planned" ? "plan" : entry.attributes?.replace ? "worn" : work ? "done" : "bad";
export const nothing: Look = { marks: {}, faces: {}, regions: {} };
export function looks(entries: readonly Entry[]): Map<string, Look> {
  const all = new Map<string, Look>();
  const of = (tooth: string) => all.get(tooth) ?? all.set(tooth, { marks: {}, faces: {}, regions: {} }).get(tooth)!;
  for (const entry of entries) {
    const { type, id } = conceptOf(entry), tooth = entry.target.teeth[0];
    if (!tooth) continue;
    if (type === "mark") of(tooth).marks[id] = { entry, id, look: lookOf(entry, isTreatment(id)) };
    if (type === "face") of(tooth).faces[entry.target.surface!] = { entry, id, look: lookOf(entry, isWork(id)) };
    if (type === "region") of(tooth).regions[entry.target.region!] = { entry, id, look: lookOf(entry, isWork(id)) };
    if (type === "bridge") entry.target.teeth.forEach((each, i, teeth) => { of(each).bridge = { entry, id, look: lookOf(entry, true), before: i > 0, after: i < teeth.length - 1 }; });
  }
  // A denture runs on through neighbouring teeth, so each of them has to know the next.
  for (const [tooth, look] of all) if (look.marks.denture) { const arch = archOf(tooth), i = arch.indexOf(tooth), has = (other?: string) => !!other && !!all.get(other)?.marks.denture; look.denture = { before: has(arch[i - 1]), after: has(arch[i + 1]) }; }
  return all;
}

/** Planned work contradicts nothing that is there now; a tooth to be extracted must still be there. */
const real = (entry: Entry) => entry.status !== "planned" || conceptOf(entry).id === "extraction";
/** Adds findings, taking away what they contradict. */
export function add(entries: readonly Entry[], ...fresh: Entry[]): Entry[] {
  let next = [...entries];
  for (const entry of fresh) {
    const { type, id } = conceptOf(entry), tooth = entry.target.teeth[0]!;
    next = next.filter(old => {
      if (old.id === entry.id) return false;
      if (type === "bridge") return conceptOf(old).type !== "bridge" || !old.target.teeth.some(each => entry.target.teeth.includes(each));
      if (old.target.teeth.length !== 1 || old.target.teeth[0] !== tooth || !real(entry) || !real(old)) return true;
      const other = conceptOf(old);
      if (type === "face") return !(other.type === "mark" && facesGone.includes(other.id));
      if (type !== "mark") return true;
      if (other.type === "mark") return !contradicts(id, other.id);
      return other.type === "perio" ? id !== "missing" && id !== "implant" : other.type === "other" || !facesGone.includes(id);
    });
    next.push(entry);
  }
  return next;
}
export const remove = (entries: readonly Entry[], ...ids: string[]) => entries.filter(entry => !ids.includes(entry.id));
export const touching = (entries: readonly Entry[], teeth: readonly string[]) => entries.filter(entry => entry.target.teeth.some(tooth => teeth.includes(tooth)));

const faceWords = {
  M: ["Mặt gần", "Mesial"], D: ["Mặt xa", "Distal"], B: ["Mặt ngoài", "Buccal"], L: ["Mặt trong", "Lingual / Palatal"], O: ["Mặt nhai", "Occlusal"], I: ["Rìa cắn", "Incisal"],
} as const;
export const faceName = (surface: OdontogramSurface, english: boolean) => say(faceWords[surface], english);
export const regionName = (region: OdontogramRegion, english: boolean) => region === "crown" ? (english ? "Crown" : "Thân răng") : english ? "Root" : "Chân răng";
/** One finding in words: what, where, which kind, and whether it is still to be done. */
export function describe(entry: Entry, english = false): string {
  const { type, id } = conceptOf(entry), { surface, region, teeth } = entry.target;
  const face = type === "face" || type === "region", finding = face ? faceById(id) : type === "bridge" ? bridgeFinding : findingById(id);
  if (!finding) return type === "perio" ? (english ? "Periodontal measurements" : "Số đo nha chu") : entry.conceptId;
  const where = type === "face" ? faceName(surface!, english) : type === "region" || ("regions" in finding && finding.regions && region) ? regionName(region!, english) : type === "bridge" ? `${teeth[0]}–${teeth.at(-1)}` : "";
  const watch = entry.attributes?.followUp === "monitor" ? (english ? "monitor" : "theo dõi") : "";
  return [say(finding.label, english), where, ...choiceText(finding, entry, english), statusText(entry, english), watch].filter(Boolean).join(" · ");
}
export const describeTooth = (entries: readonly Entry[], tooth: string, english = false) => touching(entries, [tooth]).map(entry => describe(entry, english));
