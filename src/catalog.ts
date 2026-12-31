import { anatomy, isPrimary, position } from "./anatomy";
import type { OdontogramEntry, OdontogramEntryKind, OdontogramEntryStatus, OdontogramRegion } from "./data-model";

export type Words = readonly [vi: string, en: string];
export type Choice = { key: string; label: Words; values: readonly (readonly [value: string, vi: string, en: string])[] };
export type Finding = {
  id: string; label: Words; kind: OdontogramEntryKind; status: OdontogramEntryStatus;
  group: "disease" | "gum" | "place" | "treatment";
  /** Which part of the tooth it sits on when nothing more exact was chosen. */
  region?: OdontogramRegion; regions?: true;
  choices?: readonly Choice[];
  fits?: (tooth: string) => boolean;
};
const choice = (key: string, vi: string, en: string, ...values: [string, string, string][]): Choice => ({ key, label: [vi, en], values });
const grade = (vi: string, en: string) => choice("grade", vi, en, ["1", "Độ I", "Grade I"], ["2", "Độ II", "Grade II"], ["3", "Độ III", "Grade III"]);

export const materials = choice("material", "Vật liệu", "Material",
  ["composite", "Composite", "Composite"], ["gic", "Glass ionomer", "Glass ionomer"], ["amalgam", "Amalgam", "Amalgam"], ["ceramic", "Sứ", "Ceramic"],
  ["gold", "Vàng", "Gold"], ["metal", "Kim loại", "Metal"], ["temporary", "Tạm", "Temporary"]);
const crowns = choice("material", "Vật liệu", "Material",
  ["ceramic", "Toàn sứ", "All-ceramic"], ["pfm", "Sứ kim loại", "Metal-ceramic"], ["metal", "Kim loại", "Metal"], ["gold", "Vàng", "Gold"], ["temporary", "Mão tạm", "Temporary"]);
const icdas = choice("icdas", "Mức sâu", "ICDAS",
  ["1", "1 · Đổi màu men khi khô", "1 · Visible when dry"], ["2", "2 · Đổi màu men khi ướt", "2 · Visible when wet"], ["3", "3 · Vỡ men", "3 · Enamel breakdown"],
  ["4", "4 · Bóng ngà", "4 · Dentine shadow"], ["5", "5 · Lỗ sâu thấy ngà", "5 · Cavity into dentine"], ["6", "6 · Lỗ sâu rộng", "6 · Extensive cavity"]);

/** What a single face of a tooth can carry. */
export const faceFindings: readonly (Omit<Finding, "group"> & { conceptId: string; short: Words })[] = [
  { id: "caries", label: ["Sâu răng", "Caries"], short: ["Sâu", "Caries"], conceptId: "caries", kind: "condition", status: "observed", choices: [icdas, choice("origin", "Loại", "Type", ["recurrent", "Sâu tái phát", "Recurrent"])] },
  { id: "existing", label: ["Mối hàn", "Filling"], short: ["Hàn", "Filling"], conceptId: "restoration", kind: "restoration", status: "existing", choices: [materials] },
  { id: "inlayOnlay", label: ["Inlay / Onlay", "Inlay / Onlay"], short: ["Inlay", "Inlay"], conceptId: "inlay-onlay", kind: "restoration", status: "existing", choices: [materials] },
  { id: "sealant", label: ["Trám bít hố rãnh", "Sealant"], short: ["Bít rãnh", "Sealant"], conceptId: "sealant", kind: "restoration", status: "existing" },
  { id: "veneer", label: ["Mặt dán", "Veneer"], short: ["Mặt dán", "Veneer"], conceptId: "veneer", kind: "prosthesis", status: "existing", choices: [materials] },
  { id: "wear", label: ["Mòn răng", "Wear"], short: ["Mòn", "Wear"], conceptId: "wear", kind: "condition", status: "observed" },
  { id: "sound", label: ["Lành mạnh", "Sound"], short: ["Lành", "Sound"], conceptId: "sound", kind: "condition", status: "observed" },
  // Two colours of the first versions. They are still shown, no longer offered.
  { id: "planned", label: ["Điều trị dự kiến", "Planned treatment"], short: ["Dự kiến", "Planned"], conceptId: "treatment", kind: "procedure", status: "planned" },
  { id: "watch", label: ["Theo dõi", "Watch"], short: ["Theo dõi", "Watch"], conceptId: "watch", kind: "condition", status: "monitoring" },
];
export const brushes = faceFindings.slice(0, 7);

const seen = { kind: "condition", status: "observed" } as const;
const work = { kind: "procedure", status: "existing", group: "treatment" } as const;
const made = { kind: "prosthesis", status: "existing", group: "treatment" } as const;
/** What a whole tooth, its crown or its root can carry. */
export const findings: readonly Finding[] = [
  { id: "caries", label: ["Sâu thân, chân răng", "Crown or root caries"], ...seen, group: "disease", region: "crown", regions: true },
  { id: "pulpitis", label: ["Viêm tủy", "Pulpitis"], ...seen, group: "disease", choices: [choice("stage", "Mức độ", "Stage", ["reversible", "Có hồi phục", "Reversible"], ["irreversible", "Không hồi phục", "Irreversible"], ["necrosis", "Tủy hoại tử", "Necrosis"])] },
  { id: "periapical", label: ["Tổn thương quanh chóp", "Periapical lesion"], ...seen, group: "disease", region: "root", choices: [choice("form", "Dạng", "Form", ["lesion", "Tổn thương", "Lesion"], ["abscess", "Áp xe, có lỗ dò", "Abscess with sinus tract"])] },
  { id: "fracture", label: ["Nứt / gãy", "Fracture"], ...seen, group: "disease", region: "crown", regions: true, choices: [choice("form", "Dạng", "Form", ["crack", "Nứt", "Crack"], ["break", "Gãy vỡ", "Broken"])] },
  { id: "hypoplasia", label: ["Thiểu sản men", "Enamel hypoplasia"], ...seen, group: "disease" },
  { id: "discolored", label: ["Đổi màu", "Discoloured"], ...seen, group: "disease" },

  { id: "calculus", label: ["Cao răng", "Calculus"], ...seen, group: "gum" },
  { id: "periodontitis", label: ["Viêm quanh răng", "Periodontitis"], ...seen, group: "gum" },
  { id: "recession", label: ["Tụt lợi", "Recession"], ...seen, group: "gum", choices: [choice("grade", "Mức", "Extent", ["1", "Nhẹ", "Mild"], ["2", "Vừa", "Moderate"], ["3", "Nặng", "Severe"])] },
  { id: "boneLoss", label: ["Tiêu xương", "Bone loss"], ...seen, group: "gum", choices: [choice("grade", "Mức", "Extent", ["1", "1/3 chân răng", "1/3 of the root"], ["2", "1/2 chân răng", "1/2 of the root"], ["3", "Trên 2/3", "Over 2/3"])] },
  { id: "mobility", label: ["Lung lay", "Mobility"], ...seen, group: "gum", choices: [grade("Độ", "Grade")] },
  { id: "furcation", label: ["Chẽ chân răng", "Furcation"], ...seen, group: "gum", choices: [grade("Độ", "Grade")], fits: tooth => anatomy(tooth).fork !== undefined },

  { id: "missing", label: ["Mất răng", "Missing"], ...seen, group: "place", choices: [choice("space", "Khoảng", "Space", ["open", "Còn khoảng", "Open"], ["closed", "Đã đóng khoảng", "Closed"])] },
  { id: "erupting", label: ["Đang mọc", "Erupting"], ...seen, group: "place" },
  { id: "unerupted", label: ["Chưa mọc", "Unerupted"], ...seen, group: "place" },
  { id: "impacted", label: ["Mọc ngầm / lệch", "Impacted"], ...seen, group: "place", choices: [choice("tilt", "Hướng", "Direction", ["mesial", "Nghiêng gần", "Mesial"], ["distal", "Nghiêng xa", "Distal"], ["horizontal", "Nằm ngang", "Horizontal"], ["vertical", "Thẳng", "Vertical"])] },
  { id: "remnant", label: ["Còn chân răng", "Root remnant"], ...seen, group: "place" },
  { id: "displaced", label: ["Lệch vị trí", "Displaced"], ...seen, group: "place", choices: [choice("way", "Hướng", "Direction", ["mesial", "Về phía gần", "Mesial"], ["distal", "Về phía xa", "Distal"], ["buccal", "Ra ngoài", "Buccal"], ["lingual", "Vào trong", "Lingual"], ["rotated", "Xoay", "Rotated"], ["extruded", "Trồi", "Extruded"], ["intruded", "Lún", "Intruded"])] },
  { id: "supernumerary", label: ["Răng thừa kề bên", "Supernumerary"], ...seen, group: "place" },

  { id: "rootCanal", label: ["Điều trị tủy", "Root canal"], ...work, region: "root", choices: [choice("quality", "Trám ống tủy", "Filling", ["good", "Đạt", "Adequate"], ["short", "Thiếu", "Short"], ["over", "Quá chóp", "Overfilled"])] },
  { id: "post", label: ["Chốt / cùi giả", "Post and core"], ...made, region: "root", choices: [choice("material", "Vật liệu", "Material", ["fiber", "Chốt sợi", "Fibre"], ["metal", "Chốt kim loại", "Metal"])] },
  { id: "apicoectomy", label: ["Cắt chóp", "Apicoectomy"], ...work, region: "root" },
  { id: "crown", label: ["Mão răng", "Crown"], ...made, region: "crown", choices: [crowns] },
  { id: "implant", label: ["Implant", "Implant"], ...made },
  { id: "denture", label: ["Hàm giả tháo lắp", "Removable denture"], ...made },
  { id: "bracket", label: ["Mắc cài", "Bracket"], ...made, region: "crown" },
  { id: "extraction", label: ["Chỉ định nhổ", "Extraction planned"], kind: "procedure", status: "planned", group: "treatment" },
];
export const bridge = { id: "bridge", label: ["Cầu răng", "Bridge"], ...made, choices: [crowns] } as const satisfies Finding;

export const groups = [
  ["disease", ["Bệnh lý", "Disease"]], ["gum", ["Lợi, xương", "Gum and bone"]], ["place", ["Vị trí răng", "Position"]], ["treatment", ["Điều trị", "Treatment"]],
] as const satisfies readonly (readonly [Finding["group"], Words])[];

export const findingById = (id: unknown) => findings.find(item => item.id === id);
export const faceById = (id: unknown) => faceFindings.find(item => item.id === id);
export const isTreatment = (id: string) => id !== "extraction" && (id === "bridge" || findingById(id)?.group === "treatment");
export const isWork = (faceId: string) => ["existing", "inlayOnlay", "sealant", "veneer"].includes(faceId);

const places = ["missing", "unerupted", "impacted", "erupting", "remnant", "implant"];
const naturalOnly = ["caries", "pulpitis", "periapical", "fracture", "hypoplasia", "discolored", "furcation", "supernumerary", "rootCanal", "post", "apicoectomy", "bracket", "extraction", "calculus"];
const standing = [...naturalOnly, "periodontitis", "recession", "mobility", "displaced", "crown"];
/** Findings that cannot be true at once. What is only planned never contradicts what is there. */
export function contradicts(a: string, b: string): boolean {
  if (a === b) return false;
  const either = (one: string, others: readonly string[]) => (a === one && others.includes(b)) || (b === one && others.includes(a));
  return (places.includes(a) && places.includes(b)) || either("missing", standing) || either("implant", naturalOnly) || either("rootCanal", ["pulpitis"])
    || either("unerupted", ["crown", "bracket", "denture", "calculus", "recession"]) || either("remnant", ["crown", "bracket", "hypoplasia"]);
}
/** A tooth without its own crown has no faces to mark. */
export const facesGone = ["missing", "implant", "unerupted", "impacted", "remnant"];

export const say = (words: Words, english: boolean) => words[english ? 1 : 0];
export function choiceText(finding: { choices?: readonly Choice[] }, entry: OdontogramEntry, english: boolean): string[] {
  return (finding.choices ?? []).flatMap(item => {
    const value = item.values.find(([id]) => id === String(entry.attributes?.[item.key] ?? ""));
    return value ? [value[english ? 2 : 1]] : [];
  });
}
export function statusText(entry: OdontogramEntry, english: boolean): string {
  if (entry.attributes?.replace) return english ? "needs replacing" : "cần thay";
  return entry.status === "planned" ? (english ? "planned" : "cần làm") : "";
}
export function toothName(tooth: string, english: boolean): string {
  const at = position(tooth), milk = isPrimary(tooth);
  const [vi, en] = at <= 2 ? ["Răng cửa", "incisor"] : at === 3 ? ["Răng nanh", "canine"] : milk ? ["Răng hàm", "molar"] : at <= 5 ? ["Răng hàm nhỏ", "premolar"] : at === 8 ? ["Răng khôn", "third molar"] : ["Răng hàm lớn", "molar"];
  if (english) return `${milk ? "Primary " : ""}${milk ? en : en![0]!.toUpperCase() + en!.slice(1)}`;
  return milk ? `${vi} sữa` : vi!;
}
