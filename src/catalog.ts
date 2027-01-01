import { anatomy, isPrimary, position } from "./anatomy";
import type { OdontogramEntry, OdontogramEntryKind, OdontogramEntryStatus, OdontogramRegion } from "./data-model";

export type Words = readonly [vi: string, en: string];
export type Choice = { key: string; label: Words; values: readonly (readonly [value: string, vi: string, en: string])[] };
export type Finding = {
  id: string; label: Words; kind: OdontogramEntryKind; status: OdontogramEntryStatus;
  group: "disease" | "gum" | "place" | "treatment" | "prosthetic";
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
  ["ceramic", "Toàn sứ", "All-ceramic"], ["zirconia", "Zirconia", "Zirconia"], ["pfm", "Sứ kim loại", "Metal-ceramic"], ["metal", "Kim loại", "Metal"], ["gold", "Vàng", "Gold"], ["temporary", "Mão tạm", "Temporary"]);
const icdas = choice("icdas", "Mức sâu", "ICDAS",
  ["1", "1 · Đổi màu men khi khô", "1 · Visible when dry"], ["2", "2 · Đổi màu men khi ướt", "2 · Visible when wet"], ["3", "3 · Vỡ men", "3 · Enamel breakdown"],
  ["4", "4 · Bóng ngà", "4 · Dentine shadow"], ["5", "5 · Lỗ sâu thấy ngà", "5 · Cavity into dentine"], ["6", "6 · Lỗ sâu rộng", "6 · Extensive cavity"]);

/** What a single face of a tooth can carry. */
export const faceFindings: readonly (Omit<Finding, "group"> & { conceptId: string; short: Words })[] = [
  { id: "caries", label: ["Sâu răng", "Caries"], short: ["Sâu", "Caries"], conceptId: "caries", kind: "condition", status: "observed", choices: [icdas, choice("origin", "Loại", "Type", ["recurrent", "Sâu tái phát", "Recurrent"])] },
  { id: "existing", label: ["Mối hàn", "Filling"], short: ["Hàn", "Filling"], conceptId: "restoration", kind: "restoration", status: "existing", choices: [materials] },
  { id: "sealant", label: ["Trám bít hố rãnh", "Sealant"], short: ["Bít rãnh", "Sealant"], conceptId: "sealant", kind: "restoration", status: "existing" },
  { id: "veneer", label: ["Mặt dán", "Veneer"], short: ["Mặt dán", "Veneer"], conceptId: "veneer", kind: "prosthesis", status: "existing", choices: [materials] },
  { id: "wear", label: ["Mòn răng", "Wear"], short: ["Mòn", "Wear"], conceptId: "wear", kind: "condition", status: "observed" },
  { id: "sound", label: ["Lành mạnh", "Sound"], short: ["Lành", "Sound"], conceptId: "sound", kind: "condition", status: "observed" },
  // Marks of earlier versions. They are still shown, no longer offered: inlays and onlays are now drawn as such.
  { id: "inlayOnlay", label: ["Inlay / Onlay", "Inlay / Onlay"], short: ["Inlay", "Inlay"], conceptId: "inlay-onlay", kind: "restoration", status: "existing", choices: [materials] },
  { id: "planned", label: ["Điều trị dự kiến", "Planned treatment"], short: ["Dự kiến", "Planned"], conceptId: "treatment", kind: "procedure", status: "planned" },
  { id: "watch", label: ["Theo dõi", "Watch"], short: ["Theo dõi", "Watch"], conceptId: "watch", kind: "condition", status: "monitoring" },
];
export const brushes = faceFindings.slice(0, 6);

const seen = { kind: "condition", status: "observed" } as const;
const work = { kind: "procedure", status: "existing", group: "treatment" } as const;
const made = { kind: "prosthesis", status: "existing", group: "prosthetic" } as const;
const lab = choice("material", "Vật liệu", "Material", ["ceramic", "Sứ", "Ceramic"], ["zirconia", "Zirconia", "Zirconia"], ["composite", "Composite", "Composite"], ["gold", "Vàng", "Gold"], ["metal", "Kim loại", "Metal"]);
const behind = (tooth: string) => position(tooth) > 3;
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
  { id: "apicoectomy", label: ["Cắt chóp", "Apicoectomy"], ...work, region: "root" },
  { id: "bracket", label: ["Mắc cài", "Bracket"], ...made, group: "treatment", region: "crown" },
  { id: "extraction", label: ["Chỉ định nhổ", "Extraction planned"], kind: "procedure", status: "planned", group: "treatment" },

  { id: "inlay", label: ["Inlay", "Inlay"], ...made, region: "crown", fits: behind, choices: [choice("faces", "Mặt", "Faces", ["O", "O", "O"], ["MO", "MO", "MO"], ["DO", "DO", "DO"], ["MOD", "MOD", "MOD"]), lab] },
  { id: "onlay", label: ["Onlay", "Onlay"], ...made, region: "crown", fits: behind, choices: [choice("cusps", "Phủ múi", "Cusps covered", ["buccal", "Múi ngoài", "Buccal"], ["lingual", "Múi trong", "Lingual"]), lab] },
  { id: "overlay", label: ["Overlay", "Overlay"], ...made, region: "crown", fits: behind, choices: [choice("form", "Kiểu", "Form", ["overlay", "Phủ mọi múi", "All cusps"], ["tabletop", "Table-top, mỏng", "Table-top"], ["vonlay", "Vonlay, ôm mặt ngoài", "Vonlay"]), lab] },
  { id: "endocrown", label: ["Endocrown", "Endocrown"], ...made, region: "crown", fits: behind, choices: [lab] },
  { id: "crown", label: ["Mão răng", "Crown"], ...made, region: "crown", choices: [crowns] },
  { id: "post", label: ["Chốt / cùi giả", "Post and core"], ...made, region: "root", choices: [choice("material", "Vật liệu", "Material", ["fiber", "Chốt sợi", "Fibre"], ["metal", "Chốt kim loại", "Metal"])] },
  { id: "implant", label: ["Implant", "Implant"], ...made },
  { id: "denture", label: ["Hàm tháo lắp", "Removable denture"], ...made, choices: [choice("base", "Loại hàm", "Type", ["acrylic", "Nhựa bán phần", "Acrylic partial"], ["frame", "Khung kim loại", "Metal framework"], ["full", "Toàn hàm", "Complete"])] },
];
export const bridge = { id: "bridge", label: ["Cầu răng", "Bridge"], ...made, choices: [choice("design", "Kiểu cầu", "Design", ["fixed", "Trụ mão", "Crown-retained"], ["adhesive", "Cánh dán", "Resin-bonded"]), crowns] } as const satisfies Finding;

export const groups = [
  ["disease", ["Bệnh lý", "Disease"]], ["gum", ["Lợi, xương", "Gum"]], ["place", ["Vị trí", "Position"]], ["treatment", ["Điều trị", "Treatment"]], ["prosthetic", ["Phục hình", "Prosthetics"]],
] as const satisfies readonly (readonly [Finding["group"], Words])[];

export const findingById = (id: unknown) => findings.find(item => item.id === id);
export const faceById = (id: unknown) => faceFindings.find(item => item.id === id);
export const isTreatment = (id: string) => id !== "extraction" && (id === "bridge" || ["treatment", "prosthetic"].includes(findingById(id)?.group ?? ""));
export const isWork = (faceId: string) => ["existing", "inlayOnlay", "sealant", "veneer"].includes(faceId);

const places = ["missing", "unerupted", "impacted", "erupting", "remnant", "implant"];
/** A tooth carries one of these at a time. */
const covers = ["inlay", "onlay", "overlay", "endocrown", "crown"];
const naturalOnly = ["inlay", "onlay", "overlay", "endocrown", "caries", "pulpitis", "periapical", "fracture", "hypoplasia", "discolored", "furcation", "supernumerary", "rootCanal", "post", "apicoectomy", "bracket", "extraction", "calculus"];
const standing = [...naturalOnly, "periodontitis", "recession", "mobility", "displaced", "crown"];
/** Findings that cannot be true at once. What is only planned never contradicts what is there. */
export function contradicts(a: string, b: string): boolean {
  if (a === b) return false;
  const either = (one: string, others: readonly string[]) => (a === one && others.includes(b)) || (b === one && others.includes(a));
  return (places.includes(a) && places.includes(b)) || either("missing", standing) || either("implant", naturalOnly) || either("rootCanal", ["pulpitis"]) || (covers.includes(a) && covers.includes(b))
    || either("unerupted", [...covers, "bracket", "denture", "calculus", "recession"]) || either("remnant", [...covers, "bracket", "hypoplasia"]);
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
