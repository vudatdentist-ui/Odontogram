"use client";

import {
  ClipboardList, Eraser,
  Trash2,
  Undo2, Redo2,
  X,
} from "lucide-react";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  GeneralAssessmentScope,
  GeneralAssessmentState,
  LegacyOdontogramData,
  OdontogramData,
  OdontogramDataInput,
  OdontogramEntry,
} from "./data-model";
import { createPortal } from "react-dom";
import { translate } from "./translate";
import { Display, BrushDetails, Sign, SymbolMark, describeDetail, displayNumber, notations,
  surfaceDetails, type Detail, type Details, type Notation } from "./clinical";
import { artwork } from "./artwork";
import { Perio } from "./Perio";
import styles from "./odontogram.module.css";

const adultUpperTeeth = [
  "18", "17", "16", "15", "14", "13", "12", "11",
  "21", "22", "23", "24", "25", "26", "27", "28",
] as const;

const adultLowerTeeth = [
  "48", "47", "46", "45", "44", "43", "42", "41",
  "31", "32", "33", "34", "35", "36", "37", "38",
] as const;

const primaryUpperTeeth = [
  "55", "54", "53", "52", "51", "61", "62", "63", "64", "65",
] as const;

const primaryLowerTeeth = [
  "85", "84", "83", "82", "81", "71", "72", "73", "74", "75",
] as const;

export const allTeeth = [
  ...adultUpperTeeth,
  ...adultLowerTeeth,
  ...primaryUpperTeeth,
  ...primaryLowerTeeth,
] as const;

export const surfaceConditionOptions = [
  {id:"sound",label:"Lành mạnh",shortLabel:"Lành",color:"#117968",conceptId:"sound",kind:"condition",status:"observed"},
  {
    id: "caries",
    label: "Sâu răng",
    shortLabel: "Sâu",
    color: "#d64045",
    conceptId: "caries",
    kind: "condition",
    status: "observed",
  },
  {
    id: "existing",
    label: "Mối hàn",
    shortLabel: "Hàn",
    color: "#2878b5",
    conceptId: "restoration",
    kind: "restoration",
    status: "existing",
  },
  {
    id: "inlayOnlay",
    label: "Inlay / Onlay",
    shortLabel: "Inlay",
    color: "#a86f16",
    conceptId: "inlay-onlay",
    kind: "restoration",
    status: "existing",
  },
  {id:"wear",label:"Mòn răng",shortLabel:"Mòn",color:"#954107",conceptId:"wear",kind:"condition",status:"observed"},
  {id:"sealant",label:"Trám bít hố rãnh",shortLabel:"Bít",color:"#6d4ca3",conceptId:"sealant",kind:"restoration",status:"existing"},
  {id:"veneer",label:"Mặt dán",shortLabel:"Mặt dán",color:"#256876",conceptId:"veneer",kind:"prosthesis",status:"existing"},
] as const;

// Kept for backward compatibility with snapshots created before surface
// conditions were narrowed to the three clinically visible color codes.
const legacyConditionOptions = [
  {
    id: "planned",
    label: "Điều trị dự kiến",
    shortLabel: "Dự kiến",
    color: "#d18a12",
    conceptId: "treatment",
    kind: "procedure",
    status: "planned",
  },
  {
    id: "watch",
    label: "Theo dõi",
    shortLabel: "Theo dõi",
    color: "#14866d",
    conceptId: "watch",
    kind: "condition",
    status: "monitoring",
  },
] as const;

export const conditionOptions = [
  ...surfaceConditionOptions,
  ...legacyConditionOptions,
] as const;

export const clinicalMarkerOptions = [
  {
    id: "caries",
    label: "Sâu răng",
    shortLabel: "SR",
    color: "#15191b",
    targets: ["crown", "root"],
    defaultTarget: "crown",
    kind: "condition",
    status: "observed",
  },
  {
    id: "pulpitis",
    label: "Viêm tủy",
    shortLabel: "VT",
    color: "#d64045",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "condition",
    status: "observed",
  },
  {
    id: "periodontitis",
    label: "Viêm quanh răng",
    shortLabel: "QR",
    color: "#c0363c",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "condition",
    status: "observed",
  },
  {
    id: "boneLoss",
    label: "Tiêu xương",
    shortLabel: "TX",
    color: "#b65b36",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "condition",
    status: "observed",
  },
  {
    id: "periapical",
    label: "Tổn thương quanh chóp",
    shortLabel: "QC",
    color: "#b8323a",
    targets: ["root"],
    defaultTarget: "root",
    kind: "condition",
    status: "observed",
  },
  {
    id: "implant",
    label: "Implant",
    shortLabel: "IM",
    color: "#2878b5",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "prosthesis",
    status: "existing",
  },
  {
    id: "rootCanal",
    label: "Đã điều trị tủy",
    shortLabel: "TT",
    color: "#7256a8",
    targets: ["root"],
    defaultTarget: "root",
    kind: "procedure",
    status: "existing",
  },
  {
    id: "crown",
    label: "Mão răng",
    shortLabel: "MR",
    color: "#d18a12",
    targets: ["crown"],
    defaultTarget: "crown",
    kind: "prosthesis",
    status: "existing",
  },
  {
    id: "missing",
    label: "Mất răng",
    shortLabel: "MT",
    color: "#68777c",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "condition",
    status: "observed",
  },
  {
    id: "extraction",
    label: "Chỉ định nhổ",
    shortLabel: "CN",
    color: "#d64045",
    targets: ["tooth"],
    defaultTarget: "tooth",
    kind: "procedure",
    status: "planned",
  },
  {
    id: "fracture",
    label: "Nứt / gãy",
    shortLabel: "NG",
    color: "#d36b28",
    targets: ["crown", "root"],
    defaultTarget: "crown",
    kind: "condition",
    status: "observed",
  },
] as const;

type ToothId = (typeof allTeeth)[number];
type Dentition = "adult" | "primary";
type SurfaceCode = "M" | "D" | "B" | "L" | "O" | "I";
type AnatomyZone = "crown" | "root";
type ConditionId = (typeof conditionOptions)[number]["id"];
type Palette = "tooth" | "paint" | {tooth:ToothId; surface:SurfaceCode};
type SurfaceTool = (typeof surfaceConditionOptions)[number]["id"] | "erase";
type ClinicalMarkerId = (typeof clinicalMarkerOptions)[number]["id"];
type MarkerTarget = "tooth" | AnatomyZone;
type NativeMarkerId =
  | "pulpitis"
  | "periodontitis"
  | "periapical"
  | "rootCanal"
  | "crown"
  | "extraction";
type SurfaceState = Record<string, ConditionId>;
type AnatomyState = Record<string, ConditionId>;
type MarkerState = Record<string, true>;
type MarkerTargetState = Record<string, MarkerTarget>;
type BridgeSpan = {
  id: string;
  dentition: Dentition;
  teeth: ToothId[];
};
type QuickDiagnosisScope = GeneralAssessmentScope;
type QuickDiagnosisState = GeneralAssessmentState;
export type OdontogramProps = {
  english?:boolean;
  assetBaseUrl?:string;
  initialDentition?:Dentition|"mixed";
  defaultNotation?:Notation;
  hideResetAction?:boolean;
  actions?:(value:OdontogramData,dentition:Dentition|"mixed")=>ReactNode;
  beforeToolbar?: ReactNode;
  chartFooter?: ReactNode;
  defaultSelectedTeeth?: string[];
  defaultValue?: OdontogramDataInput;
  onChange?: (data: OdontogramData) => void;
  onSelectionChange?: (teeth: string[]) => void;
  readOnly?: boolean;
  selectedTeeth?: string[];
};
type HistoryEntry = {
  details:Details;
  surfaceState: SurfaceState;
  anatomyState: AnatomyState;
  markerState: MarkerState;
  markerTargetState: MarkerTargetState;
  bridges: BridgeSpan[];
  quickDiagnosis: QuickDiagnosisState;
  extraEntries: OdontogramEntry[];
};

type QuickDiagnosisGroup = {
  id: string;
  label: string;
  options: readonly {
    value: string;
    label: string;
    summary: string;
  }[];
};

const quickDiagnosisGroups: Record<
  QuickDiagnosisScope,
  readonly QuickDiagnosisGroup[]
> = {
  both: [
    {
      id: "gingiva",
      label: "Tình trạng lợi",
      options: [
        { value: "healthy", label: "Bình thường", summary: "Lợi bình thường" },
        {
          value: "localized",
          label: "Viêm khu trú",
          summary: "Viêm lợi khu trú",
        },
        {
          value: "generalized",
          label: "Viêm toàn bộ",
          summary: "Viêm lợi toàn bộ",
        },
      ],
    },
    {
      id: "calculus",
      label: "Cao răng",
      options: [
        { value: "none", label: "Không", summary: "Không thấy cao răng" },
        { value: "light", label: "Ít", summary: "Cao răng ít" },
        { value: "moderate", label: "Vừa", summary: "Cao răng mức vừa" },
        { value: "heavy", label: "Nhiều", summary: "Cao răng nhiều" },
      ],
    },
    {
      id: "plaque",
      label: "Mảng bám",
      options: [
        { value: "low", label: "Ít", summary: "Mảng bám ít" },
        { value: "moderate", label: "Vừa", summary: "Mảng bám mức vừa" },
        { value: "high", label: "Nhiều", summary: "Mảng bám nhiều" },
      ],
    },
    {
      id: "oral-hygiene",
      label: "Vệ sinh răng miệng",
      options: [
        { value: "good", label: "Tốt", summary: "Vệ sinh răng miệng tốt" },
        {
          value: "fair",
          label: "Trung bình",
          summary: "Vệ sinh răng miệng trung bình",
        },
        { value: "poor", label: "Kém", summary: "Vệ sinh răng miệng kém" },
      ],
    },
    {
      id: "angle",
      label: "Tương quan Angle",
      options: [
        { value: "class-i", label: "Loại I", summary: "Angle I" },
        { value: "class-ii-1", label: "Loại II/1", summary: "Angle II/1" },
        { value: "class-ii-2", label: "Loại II/2", summary: "Angle II/2" },
        { value: "class-iii", label: "Loại III", summary: "Angle III" },
      ],
    },
    {
      id: "overjet",
      label: "Độ cắn chìa",
      options: [
        { value: "normal", label: "Bình thường", summary: "Cắn chìa bình thường" },
        { value: "increased", label: "Tăng", summary: "Cắn chìa tăng" },
        { value: "reverse", label: "Cắn ngược", summary: "Cắn ngược" },
      ],
    },
    {
      id: "overbite",
      label: "Độ cắn phủ",
      options: [
        { value: "normal", label: "Bình thường", summary: "Cắn phủ bình thường" },
        { value: "deep", label: "Cắn sâu", summary: "Cắn sâu" },
        { value: "open", label: "Cắn hở", summary: "Cắn hở" },
      ],
    },
    {
      id: "crossbite",
      label: "Cắn chéo",
      options: [{ value: "present", label: "Có", summary: "Cắn chéo" }],
    },
    {
      id: "midline",
      label: "Đường giữa",
      options: [{ value: "deviated", label: "Lệch", summary: "Lệch đường giữa" }],
    },
  ],
  upper: [],
  lower: [],
};

const archDiagnosisGroups: readonly QuickDiagnosisGroup[] = [
  {
    id: "crowding",
    label: "Chen chúc",
    options: [
      { value: "mild", label: "Nhẹ", summary: "Chen chúc nhẹ" },
      { value: "moderate", label: "Vừa", summary: "Chen chúc vừa" },
      { value: "severe", label: "Nặng", summary: "Chen chúc nặng" },
    ],
  },
  {
    id: "spacing",
    label: "Khe thưa",
    options: [
      { value: "mild", label: "Ít", summary: "Khe thưa ít" },
      { value: "moderate", label: "Vừa", summary: "Khe thưa vừa" },
      { value: "severe", label: "Nhiều", summary: "Khe thưa nhiều" },
    ],
  },
  {
    id: "narrow",
    label: "Cung hàm hẹp",
    options: [{ value: "present", label: "Có", summary: "Cung hàm hẹp" }],
  },
  {
    id: "asymmetry",
    label: "Bất đối xứng",
    options: [{ value: "present", label: "Có", summary: "Bất đối xứng" }],
  },
];

quickDiagnosisGroups.upper = archDiagnosisGroups;
quickDiagnosisGroups.lower = archDiagnosisGroups;

const nativeMarkerIds = new Set<ClinicalMarkerId>([
  "pulpitis",
  "periodontitis",
  "periapical",
  "rootCanal",
  "crown",
  "extraction",
]);

const markerConflicts: Record<ClinicalMarkerId, ClinicalMarkerId[]> = {
  missing: clinicalMarkerOptions
    .map((marker) => marker.id)
    .filter((marker) => marker !== "missing" && marker !== "boneLoss"),
  implant: [
    "missing",
    "caries",
    "pulpitis",
    "rootCanal",
    "periapical",
    "fracture",
    "extraction",
  ],
  caries: ["missing", "implant"],
  pulpitis: ["missing", "implant"],
  rootCanal: ["missing", "implant"],
  crown: ["missing"],
  fracture: ["missing", "implant"],
  extraction: ["missing", "implant"],
  periodontitis: ["missing"],
  periapical: ["missing", "implant"],
  boneLoss: [],
};

export const surfaceNames: Record<SurfaceCode, string> = {
  M: "Mesial",
  D: "Distal",
  B: "Buccal",
  L: "Lingual / Palatal",
  O: "Occlusal",
  I: "Incisal",
};

const viSurfaceNames: Record<SurfaceCode,string> = {
  M:"Mặt gần", D:"Mặt xa", B:"Mặt ngoài", L:"Mặt trong", O:"Mặt nhai", I:"Rìa cắn",
};

export const anatomyNames: Record<AnatomyZone, string> = {
  crown: "Thân răng",
  root: "Chân răng",
};

const English = createContext(false);

function emptyQuickDiagnosis(): QuickDiagnosisState {
  return {
    both: {},
    upper: {},
    lower: {},
    notes: {
      both: "",
      upper: "",
      lower: "",
    },
  };
}

function isToothId(value: string | undefined): value is ToothId {
  if (!value) return false;
  return allTeeth.includes(value as ToothId);
}

function normalizeSelectedTeeth(
  values: readonly string[] | undefined,
) {
  return [...new Set(values?.filter(isToothId) ?? [])];
}

function isConditionId(value: unknown): value is ConditionId {
  return conditionOptions.some((condition) => condition.id === value);
}

function isClinicalMarkerId(value: unknown): value is ClinicalMarkerId {
  return clinicalMarkerOptions.some((marker) => marker.id === value);
}

function archTeethFor(tooth: ToothId): readonly ToothId[] {
  if (adultUpperTeeth.includes(tooth as (typeof adultUpperTeeth)[number])) {
    return adultUpperTeeth;
  }
  if (adultLowerTeeth.includes(tooth as (typeof adultLowerTeeth)[number])) {
    return adultLowerTeeth;
  }
  if (primaryUpperTeeth.includes(tooth as (typeof primaryUpperTeeth)[number])) {
    return primaryUpperTeeth;
  }
  return primaryLowerTeeth;
}

function normalizeBridgeTeeth(teeth: readonly ToothId[]) {
  if (teeth.length < 2) {
    return null;
  }

  const unique = [...new Set(teeth)];
  if (!unique[0]) return null;
  const arch = archTeethFor(unique[0]);

  if (!unique.every((tooth) => arch.includes(tooth))) {
    return null;
  }

  const sorted = [...unique].sort(
    (left, right) => arch.indexOf(left) - arch.indexOf(right),
  );
  const indexes = sorted.map((tooth) => arch.indexOf(tooth));
  const contiguous = indexes.every(
    (index, position) => position === 0 || index === indexes[position - 1]! + 1,
  );

  return contiguous ? sorted : null;
}

function bridgeIdFor(dentition: Dentition, teeth: readonly ToothId[]) {
  return `${dentition}:${teeth.join("-")}`;
}

function parseStoredState(value: string | null): SurfaceState {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as unknown;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(([key, condition]) => {
        const [tooth, surface] = key.split(".");
        return (
          isToothId(tooth) &&
          isSurfaceCode(surface) &&
          isConditionId(condition)
        );
      }),
    ) as SurfaceState;
  } catch {
    return {};
  }
}

function parseStoredAnatomyState(value: string | null): AnatomyState {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as unknown;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(([key, condition]) => {
        const [tooth, zone, extra] = key.split(".");
        return (
          extra === undefined &&
          isToothId(tooth) &&
          (zone === "crown" || zone === "root") &&
          isConditionId(condition)
        );
      }),
    ) as AnatomyState;
  } catch {
    return {};
  }
}

function parseStoredMarkerState(value: string | null): MarkerState {
  if (!value) {
    return {};
  }

  try {
    const parsed = JSON.parse(value) as unknown;

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter(([key, enabled]) => {
        const [tooth, marker] = key.split(".");
        return isToothId(tooth) && isClinicalMarkerId(marker) && enabled === true;
      }),
    ) as MarkerState;
  } catch {
    return {};
  }
}

function parseStoredBridges(value: string | null): BridgeSpan[] {
  if (!value) {
    return [];
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.flatMap((entry) => {
      if (!entry || typeof entry !== "object") {
        return [];
      }

      const candidate = entry as { dentition?: unknown; teeth?: unknown };
      if (
        (candidate.dentition !== "adult" &&
          candidate.dentition !== "primary") ||
        !Array.isArray(candidate.teeth) ||
        !candidate.teeth.every(
          (tooth): tooth is ToothId =>
            typeof tooth === "string" && isToothId(tooth),
        )
      ) {
        return [];
      }

      const teeth = normalizeBridgeTeeth(candidate.teeth);
      if (
        !teeth ||
        teeth.some(
          (tooth) =>
            (candidate.dentition === "primary") !== isPrimaryTooth(tooth),
        )
      ) {
        return [];
      }

      return [
        {
          id: bridgeIdFor(candidate.dentition, teeth),
          dentition: candidate.dentition,
          teeth,
        },
      ];
    });
  } catch {
    return [];
  }
}

function parseStoredQuickDiagnosis(value: string | null): QuickDiagnosisState {
  const result = emptyQuickDiagnosis();
  if (!value) {
    return result;
  }

  try {
    const parsed = JSON.parse(value) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return result;
    }

    for (const scope of ["both", "upper", "lower"] as const) {
      const scopeValue = (parsed as Record<string, unknown>)[scope];
      if (
        !scopeValue ||
        typeof scopeValue !== "object" ||
        Array.isArray(scopeValue)
      ) {
        continue;
      }

      for (const group of quickDiagnosisGroups[scope]) {
        const selected = (scopeValue as Record<string, unknown>)[group.id];
        if (
          typeof selected === "string" &&
          group.options.some((option) => option.value === selected)
        ) {
          result[scope][group.id] = selected;
        }
      }
    }

    const notesValue = (parsed as Record<string, unknown>).notes;
    if (
      notesValue &&
      typeof notesValue === "object" &&
      !Array.isArray(notesValue)
    ) {
      for (const scope of ["both", "upper", "lower"] as const) {
        const note = (notesValue as Record<string, unknown>)[scope];
        if (typeof note === "string") {
          result.notes[scope] = note.slice(0, 500);
        }
      }
    }

    return result;
  } catch {
    return result;
  }
}

function normalizeStoredState(
  surfaceState: SurfaceState,
  anatomyState: AnatomyState,
  markerState: MarkerState,
) {
  const nextSurfaces = { ...surfaceState };
  const nextAnatomy = { ...anatomyState };
  const nextMarkers = { ...markerState };

  for (const tooth of allTeeth) {
    if (hasMarker(nextMarkers, tooth, "missing")) {
      for (const marker of clinicalMarkerOptions) {
        if (marker.id !== "missing" && marker.id !== "boneLoss") {
          delete nextMarkers[markerKey(tooth, marker.id)];
        }
      }
      for (const surface of toothSurfaces(tooth)) {
        delete nextSurfaces[surfaceKey(tooth, surface)];
      }
      delete nextAnatomy[anatomyKey(tooth, "crown")];
      delete nextAnatomy[anatomyKey(tooth, "root")];
      continue;
    }

    if (hasMarker(nextMarkers, tooth, "implant")) {
      for (const conflict of markerConflicts.implant) {
        delete nextMarkers[markerKey(tooth, conflict)];
      }
      for (const surface of toothSurfaces(tooth)) {
        delete nextSurfaces[surfaceKey(tooth, surface)];
      }
      delete nextAnatomy[anatomyKey(tooth, "crown")];
      delete nextAnatomy[anatomyKey(tooth, "root")];
    }

  }

  return {
    surfaceState: nextSurfaces,
    anatomyState: nextAnatomy,
    markerState: nextMarkers,
  };
}

type NormalizedOdontogramData = {
  surfaceState: SurfaceState;
  anatomyState: AnatomyState;
  markerState: MarkerState;
  markerTargetState: MarkerTargetState;
  bridges: BridgeSpan[];
  quickDiagnosis: QuickDiagnosisState;
  extraEntries: OdontogramEntry[];
};

export function normalizeDefaultValue(
  value?: OdontogramDataInput,
): NormalizedOdontogramData {
  if (!value) {
    return {
      surfaceState: {},
      anatomyState: {},
      markerState: {},
      markerTargetState: {},
      bridges: [],
      quickDiagnosis: emptyQuickDiagnosis(),
      extraEntries: [],
    };
  }

  if (value.version === 1) {
    return normalizeLegacyValue(value);
  }

  const surfaceState: SurfaceState = {};
  const anatomyState: AnatomyState = {};
  const markerState: MarkerState = {};
  const markerTargetState: MarkerTargetState = {};
  const bridges: BridgeSpan[] = [];
  const extraEntries: OdontogramEntry[] = [];

  for (const entry of Array.isArray(value.entries) ? value.entries : []) {
    if (!isValidEntry(entry)) {
      continue;
    }

    const condition = conditionIdFromEntry(entry);
    if (
      condition &&
      entry.target.scope === "surface" &&
      entry.target.teeth.length === 1 &&
      entry.target.surface
    ) {
      const tooth = entry.target.teeth[0];
      if (isToothId(tooth) && toothSurfaces(tooth).includes(entry.target.surface)) {
        surfaceState[surfaceKey(tooth, entry.target.surface)] = condition;
        continue;
      }
    }

    if (
      condition &&
      entry.target.scope === "region" &&
      entry.target.teeth.length === 1 &&
      entry.target.region
    ) {
      const tooth = entry.target.teeth[0];
      if (isToothId(tooth)) {
        anatomyState[anatomyKey(tooth, entry.target.region)] = condition;
        continue;
      }
    }

    const marker = markerIdFromEntry(entry);
    if (
      marker &&
      entry.target.teeth.length === 1 &&
      (entry.target.scope === "tooth" || entry.target.scope === "region")
    ) {
      const tooth = entry.target.teeth[0];
      if (isToothId(tooth)) {
        const key = markerKey(tooth, marker);
        markerState[key] = true;
        markerTargetState[key] =
          entry.target.scope === "region" && entry.target.region
            ? entry.target.region
            : "tooth";
        continue;
      }
    }

    if (
      entry.conceptId === "bridge" &&
      entry.target.scope === "span" &&
      entry.target.dentition
    ) {
      const parsed = parseStoredBridges(
        JSON.stringify([
          {
            dentition: entry.target.dentition,
            teeth: entry.target.teeth,
          },
        ]),
      );
      if (parsed[0]) {
        bridges.push(parsed[0]);
        continue;
      }
    }

    extraEntries.push(cloneEntry(entry));
  }

  const normalized = normalizeStoredState(
    surfaceState,
    anatomyState,
    markerState,
  );

  return {
    ...normalized,
    markerTargetState: Object.fromEntries(
      Object.entries(markerTargetState).filter(([key]) => normalized.markerState[key]),
    ),
    bridges: parseStoredBridges(JSON.stringify(bridges)),
    quickDiagnosis: parseStoredQuickDiagnosis(
      JSON.stringify(value.generalAssessment),
    ),
    extraEntries,
  };
}

function normalizeLegacyValue(
  value: LegacyOdontogramData,
): NormalizedOdontogramData {
  const normalized = normalizeStoredState(
    parseStoredState(JSON.stringify(value.surfaceState)),
    parseStoredAnatomyState(JSON.stringify(value.anatomyState ?? {})),
    parseStoredMarkerState(JSON.stringify(value.markerState)),
  );
  const markerTargetState: MarkerTargetState = {};

  for (const key of Object.keys(normalized.markerState)) {
    const marker = key.split(".")[1] as ClinicalMarkerId;
    markerTargetState[key] = markerFor(marker)?.defaultTarget ?? "tooth";
  }

  return {
    ...normalized,
    markerTargetState,
    bridges: parseStoredBridges(JSON.stringify(value.bridges)),
    quickDiagnosis: parseStoredQuickDiagnosis(
      JSON.stringify(value.quickDiagnosis),
    ),
    extraEntries: [],
  };
}

export function createDataSnapshot(
  surfaceState: SurfaceState,
  anatomyState: AnatomyState,
  markerState: MarkerState,
  markerTargetState: MarkerTargetState,
  bridges: BridgeSpan[],
  quickDiagnosis: QuickDiagnosisState,
  extraEntries: OdontogramEntry[],
  details:Details={},
): OdontogramData {
  const generatedEntries: OdontogramEntry[] = [
    ...Object.entries(surfaceState).flatMap(([key, condition]) => {
      const [tooth, surface] = key.split(".");
      const option = conditionFor(condition);
      if (!option || !isToothId(tooth) || !isSurfaceCode(surface)) {
        return [];
      }
      return [
        {
          id: `surface:${tooth}:${surface}`,
          conceptId: option.conceptId,
          kind: option.kind,
          status: option.status,
          target: {
            scope: "surface",
            teeth: [tooth],
            surface,
            dentition: isPrimaryTooth(tooth) ? "primary" : "adult",
          },
          attributes: { conditionId: condition, ...details[key] },
        } satisfies OdontogramEntry,
      ];
    }),
    ...Object.entries(anatomyState).flatMap(([key, condition]) => {
      const [tooth, region] = key.split(".");
      const option = conditionFor(condition);
      if (
        !option ||
        !isToothId(tooth) ||
        (region !== "crown" && region !== "root")
      ) {
        return [];
      }
      return [
        {
          id: `region:${tooth}:${region}:condition`,
          conceptId: option.conceptId,
          kind: option.kind,
          status: option.status,
          target: {
            scope: "region",
            teeth: [tooth],
            region,
            dentition: isPrimaryTooth(tooth) ? "primary" : "adult",
          },
          attributes: { conditionId: condition },
        } satisfies OdontogramEntry,
      ];
    }),
    ...Object.keys(markerState).flatMap((key) => {
      const [tooth, marker] = key.split(".");
      if (!isToothId(tooth) || !isClinicalMarkerId(marker)) {
        return [];
      }
      const option = markerFor(marker);
      const target = markerTargetState[key] ?? option.defaultTarget;
      return [
        {
          id: `marker:${tooth}:${marker}`,
          conceptId: `marker.${marker}`,
          kind: option.kind,
          status: option.status,
          target: {
            scope: target === "tooth" ? "tooth" : "region",
            teeth: [tooth],
            ...(target === "tooth" ? {} : { region: target }),
            dentition: isPrimaryTooth(tooth) ? "primary" : "adult",
          },
          attributes: { markerId: marker },
        } satisfies OdontogramEntry,
      ];
    }),
    ...bridges.map(
      (bridge): OdontogramEntry => ({
        id: `bridge:${bridge.id}`,
        conceptId: "bridge",
        kind: "prosthesis",
        status: "existing",
        target: {
          scope: "span",
          teeth: [...bridge.teeth],
          dentition: bridge.dentition,
        },
      }),
    ),
  ];
  const generatedIds = new Set(generatedEntries.map((entry) => entry.id));

  return {
    version: 2,
    entries: [
      ...extraEntries
        .filter((entry) => !generatedIds.has(entry.id))
        .map(cloneEntry),
      ...generatedEntries,
    ],
    generalAssessment: cloneQuickDiagnosis(quickDiagnosis),
  };
}

function cloneQuickDiagnosis(
  value: QuickDiagnosisState,
): QuickDiagnosisState {
  return {
    both: { ...value.both },
    upper: { ...value.upper },
    lower: { ...value.lower },
    notes: { ...value.notes },
  };
}

function cloneEntry(entry: OdontogramEntry): OdontogramEntry {
  return {
    ...entry,
    target: {
      ...entry.target,
      teeth: [...entry.target.teeth],
    },
    ...(entry.attributes ? { attributes: { ...entry.attributes } } : {}),
  };
}

function isValidEntry(value: unknown): value is OdontogramEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const entry = value as Partial<OdontogramEntry>;
  const target = entry.target;
  return (
    typeof entry.id === "string" &&
    entry.id.length > 0 &&
    typeof entry.conceptId === "string" &&
    entry.conceptId.length > 0 &&
    ["condition", "restoration", "procedure", "prosthesis"].includes(
      entry.kind ?? "",
    ) &&
    ["observed", "existing", "planned", "monitoring"].includes(
      entry.status ?? "",
    ) &&
    Boolean(target) &&
    ["tooth", "surface", "region", "span"].includes(target?.scope ?? "") &&
    Array.isArray(target?.teeth) &&
    target.teeth.every((tooth) => typeof tooth === "string" && isToothId(tooth))
  );
}

function conditionIdFromEntry(entry: OdontogramEntry) {
  const conditionId = entry.attributes?.conditionId;
  if (isConditionId(conditionId)) {
    return conditionId;
  }
  return conditionOptions.find(
    (option) =>
      option.conceptId === entry.conceptId &&
      option.kind === entry.kind &&
      option.status === entry.status,
  )?.id;
}

function markerIdFromEntry(entry: OdontogramEntry) {
  const markerId = entry.attributes?.markerId;
  if (isClinicalMarkerId(markerId)) {
    return markerId;
  }
  const conceptMarker = entry.conceptId.startsWith("marker.")
    ? entry.conceptId.slice("marker.".length)
    : "";
  return isClinicalMarkerId(conceptMarker) ? conceptMarker : undefined;
}

function isSurfaceCode(value: string | undefined): value is SurfaceCode {
  if (!value) return false;
  return ["M", "D", "B", "L", "O", "I"].includes(value);
}

function surfaceKey(tooth: ToothId, surface: SurfaceCode) {
  return `${tooth}.${surface}`;
}

function anatomyKey(tooth: ToothId, zone: AnatomyZone) {
  return `${tooth}.${zone}`;
}

function markerKey(tooth: ToothId, marker: ClinicalMarkerId) {
  return `${tooth}.${marker}`;
}

function hasMarker(
  state: MarkerState,
  tooth: ToothId,
  marker: ClinicalMarkerId,
) {
  return state[markerKey(tooth, marker)] === true;
}

function isToothUnavailable(state: MarkerState, tooth: ToothId) {
  return hasMarker(state, tooth, "missing") || hasMarker(state, tooth, "implant");
}

function toothPosition(tooth: ToothId) {
  return Number(tooth[1]);
}

function isPrimaryTooth(tooth: ToothId) {
  return Number(tooth[0]) >= 5;
}

function isUpperTooth(tooth: ToothId) {
  return [1, 2, 5, 6].includes(Number(tooth[0]));
}

function isRightQuadrant(tooth: ToothId) {
  return [1, 4, 5, 8].includes(Number(tooth[0]));
}

function isPatientLeft(tooth: ToothId) {
  return [2, 3, 6, 7].includes(Number(tooth[0]));
}

function isAnterior(tooth: ToothId) {
  return toothPosition(tooth) <= 3;
}

function toothType(tooth: ToothId) {
  const position = toothPosition(tooth);

  if (isPrimaryTooth(tooth)) {
    if (position <= 2) return "Răng cửa sữa";
    if (position === 3) return "Răng nanh sữa";
    return "Răng hàm sữa";
  }

  if (position <= 2) return "Răng cửa";
  if (position === 3) return "Răng nanh";
  if (position <= 5) return "Răng hàm nhỏ";
  return "Răng hàm lớn";
}

type ToothTemplate = "11" | "13" | "14" | "16";

function toothTemplate(tooth: ToothId): ToothTemplate {
  const position = toothPosition(tooth);

  if (position <= 2) return "11";
  if (position === 3) return "13";
  if (isPrimaryTooth(tooth) || position <= 5) return "14";
  return "16";
}

type ToothAnatomyGeometry = {
  width: number;
  height: number;
  outline: string;
  cervicalY: number;
  cervicalCenterY: number;
};

const adultToothOutlines: Record<ToothTemplate, string> = {
  "11":
    "M17.2.9c-2.4,4.5-3.3,9.5-3.6,14.5-.3,4.6-.9,9-1.3,13.6-.3,3.2-1.3,6.2-2.8,9-1.6,3.5-3.1,8.2-3.3,12.3-.3,6,2,11.1,8.1,11.1s16.5,1.1,16.5-4.3-.3-11.8-2.3-17-.3-.8-.5-1.2c-1.1-2.4-2.1-5.9-1.9-8.3.5-6.5-1.8-13.8-3-20.3-.4-3.6-1.2-7.1-4.2-9.4",
  "13":
    "M17.1,2.3c-.7,1.2-1.6,2.5-2.1,3.9-1.6,5-1.9,11-2.9,16-.7,6.7-3.6,11.9-4.6,18.3-.7,4.1.9,7.7,2.3,11.5,1.4,5.1,4.2,13.2,10.3,11,4.9-2.1,8.4-11.8,9.1-16.8.5-3.6.5-7.8-1.2-11.2s-3-4.9-3.3-8.1c-.8-4.7-1.3-13.3-2.3-17.9-.4-2.6-1.9-4.6-3.6-6.4",
  "14":
    "M13.2,18.8c.3,1.9.9,4.3,2.6,5.3,1.5.9,2.9-.4,3.4-1.8,1.7-4.8.3-10.7,2.2-15.5.8-1.7,2.6-1.5,3.4.2,1,1.9,1.1,4.3,1.4,6.5.3,3.8-.7,7.3-1.6,11-1,4-1.2,8.3,0,12.4,1.8,8,7.5,21.1-2,24.4-1.4.2-2.9-.5-4.5-.9-3-1-5.1,1-8,1.5-8.9,1.4-6.7-14.5-4.9-19.4.9-2.3,1.9-4.7,2.1-7.3.3-5.2-1.1-10.8-.8-15.9,0-3.3.5-6.8,1.2-10.1.2-1.7,2.2-5.9,3.9-3.2,1.4,3.9.9,8.8,1.6,12.6,0,0,0,.2,0,.2Z",
  "16":
    "M20.1,24.1c1.9.9,3.6-.4,4.2-1.8,2.1-4.8.4-10.7,2.7-15.5,1-1.7,3.2-1.5,4.2.2,1.2,1.9,1.4,4.3,1.7,6.5.4,3.8-.9,7.3-2,11-1.2,4-1.5,8.3,0,12.4,2.2,8,9.3,21.1-2.6,24.4-1.7.2-3.6-.5-5.6-.9-3.7-1-6.4,1-10,1.5-11.1,1.4-8.4-14.5-6-19.4,1.1-2.3,2.4-4.7,2.6-7.3.4-5.2-1.4-10.8-1-15.9,0-3.3.6-6.8,1.5-10.1.2-1.7,2.7-5.9,4.9-3.2,1.7,3.9,1.1,8.8,2,12.6,0,0,1.3,4.5,3.4,5.5Z",
};

const primaryToothOutlines: Partial<Record<ToothTemplate, string>> = {
  "11":
    "M16.4.6c-2.4,4.5-2.5,9.8-2.8,14.8-.3,4.6-.9,9-1.3,13.6-.3,3.2-1.3,6.2-2.8,9-1.6,3.5-3.1,8.2-3.3,12.3-.3,6,2,11.1,8.1,11.1s16.5,1.1,16.5-4.3-.3-11.8-2.3-17-.3-.8-.5-1.2c-1.1-2.4-2.1-5.9-1.9-8.3.5-6.5-1.8-13.8-3-20.3-.4-3.6-1.6-7-4.6-9.3",
  "13": adultToothOutlines["13"],
  "14":
    "M13.1,18.3c.4,3.5,3.9,7.9,6.5,3.3,2.1-4.7.3-10.6,2.6-15.3.4-.8,1.3-1.4,2.2-1.1,2.5,1,2.6,4.6,3,7,.8,5.4-1.8,10.5-2.4,15.8-.4,3.1.2,6.3.9,9.3.7,5.1,4.1,11.4,4.4,16.8.5,6.1-5.3,8.4-10.2,6-1-.6-1.7-1.8-2.9-2-1.9-.2-4.5,2.5-7,3.2-1,.3-2.2.3-3.2,0-6.5-1.9-4.6-13.7-3-18.6,1-2.6,2.3-5.2,2.5-8,.4-5.6-1.2-11.3-.8-16.8,0-2.5.4-5.1.9-7.6.4-1.8.8-3.9,2.2-5.1,1.2-1.1,2.4,0,2.8,1.3,1.2,3.8.8,8,1.5,11.7v.2h0Z",
};

const toothTemplateWidths: Record<ToothTemplate, number> = {
  "11": 36,
  "13": 36,
  "14": 32.3,
  "16": 40.6,
};

function toothAnatomyGeometry(tooth: ToothId): ToothAnatomyGeometry {
  const template = toothTemplate(tooth);
  const primaryOutline = primaryToothOutlines[template];

  return {
    width: toothTemplateWidths[template],
    height: 64,
    outline:
      isPrimaryTooth(tooth) && primaryOutline
        ? primaryOutline
        : adultToothOutlines[template],
    cervicalY: template === "11" || template === "13" ? 32 : 33,
    cervicalCenterY: template === "11" || template === "13" ? 30 : 31,
  };
}

function anatomyClipPath(
  geometry: ToothAnatomyGeometry,
  zone: AnatomyZone,
) {
  const { width, height, cervicalY, cervicalCenterY } = geometry;
  const left = -1;
  const right = width + 1;
  const firstControl = width * 0.25;
  const secondControl = width * 0.75;

  if (zone === "root") {
    return `M${left} -1 H${right} V${cervicalY} C${secondControl} ${cervicalCenterY}, ${firstControl} ${cervicalCenterY}, ${left} ${cervicalY} Z`;
  }

  return `M${left} ${cervicalY} C${firstControl} ${cervicalCenterY}, ${secondControl} ${cervicalCenterY}, ${right} ${cervicalY} V${
    height + 1
  } H${left} Z`;
}

function cariesLesionPath(
  geometry: ToothAnatomyGeometry,
  target: AnatomyZone,
) {
  const { width, height, cervicalY } = geometry;
  const centerX = width * (target === "root" ? 0.75 : 0.89);
  const centerY =
    target === "root"
      ? cervicalY * 0.68
      : cervicalY + (height - cervicalY) * 0.42;
  const radiusX = width * (target === "root" ? 0.18 : 0.23);
  const radiusY = height * (target === "root" ? 0.11 : 0.135);

  return [
    `M${centerX - radiusX} ${centerY - radiusY * 0.34}`,
    `C${centerX - radiusX * 0.72} ${centerY - radiusY * 1.04},`,
    `${centerX + radiusX * 0.05} ${centerY - radiusY * 1.12},`,
    `${centerX + radiusX * 0.42} ${centerY - radiusY * 0.64}`,
    `C${centerX + radiusX * 0.9} ${centerY - radiusY * 0.28},`,
    `${centerX + radiusX} ${centerY + radiusY * 0.34},`,
    `${centerX + radiusX * 0.28} ${centerY + radiusY * 0.92}`,
    `C${centerX - radiusX * 0.18} ${centerY + radiusY * 1.08},`,
    `${centerX - radiusX * 0.88} ${centerY + radiusY * 0.56},`,
    `${centerX - radiusX} ${centerY - radiusY * 0.34} Z`,
  ].join(" ");
}

function toothArtworkPath(
  base:string,
  tooth: ToothId,
  variant?:
    | "implant"
    | "bone"
    | "boneLoss"
    | "boneLossOnly"
    | "implantBoneLoss"
    | NativeMarkerId,
) {
  return artwork(base,toothTemplate(tooth),isPrimaryTooth(tooth),variant);
}

function toothSurfaces(tooth: ToothId): SurfaceCode[] {
  return ["M", "D", "B", "L", isAnterior(tooth) ? "I" : "O"];
}

export function surfaceLayout(tooth: ToothId) {
  const upper = isUpperTooth(tooth);
  const rightQuadrant = isRightQuadrant(tooth);

  return {
    top: upper ? "B" : "L",
    right: rightQuadrant ? "M" : "D",
    bottom: upper ? "L" : "B",
    left: rightQuadrant ? "D" : "M",
    center: isAnterior(tooth) ? "I" : "O",
  } satisfies Record<"top" | "right" | "bottom" | "left" | "center", SurfaceCode>;
}

function conditionFor(id?: ConditionId) {
  return conditionOptions.find((condition) => condition.id === id);
}

function markerFor(id: ClinicalMarkerId) {
  return clinicalMarkerOptions.find((marker) => marker.id === id)!;
}

function markerTargetForSelection(
  marker: ClinicalMarkerId,
  selectedZone: AnatomyZone | null,
): MarkerTarget {
  const option = markerFor(marker);
  const targets = option.targets as readonly MarkerTarget[];
  return selectedZone && targets.includes(selectedZone)
    ? selectedZone
    : option.defaultTarget;
}

export function quickDiagnosisSummary(
  state: QuickDiagnosisState,
  scope: QuickDiagnosisScope,
  english=false,
) {
  const summaries = quickDiagnosisGroups[scope].flatMap((group) => {
    const selected = state[scope][group.id];
    const option = group.options.find((item) => item.value === selected);
    return option ? [english?translate(group.label)+" · "+translate(option.label):option.summary] : [];
  });
  const note = state.notes[scope].trim();
  return note ? [...summaries, note] : summaries;
}

export function Odontogram({
  english=false,assetBaseUrl="/odontogram-assets",initialDentition="mixed",defaultNotation="FDI",actions,hideResetAction=true,
  beforeToolbar,
  chartFooter,
  defaultSelectedTeeth,
  defaultValue,
  onChange,
  onSelectionChange,
  readOnly = false,
  selectedTeeth: controlledSelectedTeeth,
}: OdontogramProps) {
  const tr=english?translate:(s:string)=>s;
  const [initialData] = useState(() => normalizeDefaultValue(defaultValue));
  const [notation,numberAs]=useState<Notation>(defaultNotation);
  const [perio,showPerio]=useState(false);
  const [details,setDetails]=useState<Details>(()=>surfaceDetails(defaultValue?.version===2 ? defaultValue : undefined));
  const [brush,setBrush]=useState<Detail>({});
  const noteEdited=useRef(false);
  const [future,setFuture]=useState<HistoryEntry[]>([]);
  const [surfaceState, setSurfaceState] = useState<SurfaceState>(
    initialData.surfaceState,
  );
  const [anatomyState, setAnatomyState] = useState<AnatomyState>(
    initialData.anatomyState,
  );
  const [markerState, setMarkerState] = useState<MarkerState>(
    initialData.markerState,
  );
  const [markerTargetState, setMarkerTargetState] =
    useState<MarkerTargetState>(initialData.markerTargetState);
  const [bridges, setBridges] = useState<BridgeSpan[]>(initialData.bridges);
  const [quickDiagnosis, setQuickDiagnosis] = useState<QuickDiagnosisState>(
    initialData.quickDiagnosis,
  );
  const [extraEntries, setExtraEntries] = useState<OdontogramEntry[]>(
    initialData.extraEntries,
  );
  const [quickDiagnosisScope, setQuickDiagnosisScope] =
    useState<QuickDiagnosisScope | null>(null);
  const [selectedAnatomyZone, setSelectedAnatomyZone] =
    useState<AnatomyZone | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [condition, setCondition] = useState<SurfaceTool>("caries");
  const [palette,setPalette]=useState<Palette>("tooth");
  const pending=typeof palette==="object"?palette:null;
  const panel=useRef<HTMLDivElement>(null);
  function switchPalette(next:"tooth"|"paint") {
    setPalette(next);
    setSelectedAnatomyZone(null);
    setBrush({});
    setCondition("caries");
  }
  const [dentition, setDentition] = useState<Dentition|"mixed">(initialDentition);
  const [internalSelectedTeeth, setInternalSelectedTeeth] = useState<ToothId[]>(
    () => normalizeSelectedTeeth(defaultSelectedTeeth),
  );
  const lastNotifiedSnapshot = useRef(JSON.stringify(createDataSnapshot(initialData.surfaceState,initialData.anatomyState,initialData.markerState,initialData.markerTargetState,initialData.bridges,initialData.quickDiagnosis,initialData.extraEntries,details)));
  const selectedTeeth = (controlledSelectedTeeth
    ? normalizeSelectedTeeth(controlledSelectedTeeth)
    : internalSelectedTeeth).filter(tooth=>dentition==="mixed" || isPrimaryTooth(tooth)===(dentition==="primary"));
  const selectedTooth = selectedTeeth.at(-1);
  const previewTooth = selectedTooth ?? (dentition !== "primary" ? "16" : "55");

  const setSelectedTeeth = (
    update: ToothId[] | ((current: ToothId[]) => ToothId[]),
  ) => {
    const next =
      typeof update === "function" ? update(selectedTeeth) : update;
    const normalized = normalizeSelectedTeeth(next);

    if (!controlledSelectedTeeth) {
      setInternalSelectedTeeth(normalized);
    }
    onSelectionChange?.(normalized);
  };

  const snapshot=useMemo(()=>createDataSnapshot(
      surfaceState,
      anatomyState,
      markerState,
      markerTargetState,
      bridges,
      quickDiagnosis,
      extraEntries, details,
    ),[surfaceState,anatomyState,markerState,markerTargetState,bridges,quickDiagnosis,extraEntries,details]);
  useEffect(() => {
    const serialized = JSON.stringify(snapshot);
    if (serialized === lastNotifiedSnapshot.current) {
      return;
    }
    lastNotifiedSnapshot.current = serialized;

    onChange?.(snapshot);
  },[snapshot,onChange]);

  const commitSurfaceState = (
    update: (current: SurfaceState) => SurfaceState,
  ) => {
    setSurfaceState(update);
  };

  const commitAnatomyState = (
    update: (current: AnatomyState) => AnatomyState,
  ) => {
    setAnatomyState(update);
  };

  const commitMarkerState = (
    update: (current: MarkerState) => MarkerState,
  ) => {
    setMarkerState(update);
  };

  const commitMarkerTargetState = (
    update: (current: MarkerTargetState) => MarkerTargetState,
  ) => {
    setMarkerTargetState(update);
  };

  const commitBridges = (
    update: (current: BridgeSpan[]) => BridgeSpan[],
  ) => {
    setBridges(update);
  };

  const commitQuickDiagnosis = (
    update: (current: QuickDiagnosisState) => QuickDiagnosisState,
  ) => {
    setQuickDiagnosis(update);
  };

  const capture = ():HistoryEntry=>({
      details,
      surfaceState: { ...surfaceState },
      anatomyState: { ...anatomyState },
      markerState: { ...markerState },
      markerTargetState: { ...markerTargetState },
      bridges: bridges.map((bridge) => ({
        ...bridge,
        teeth: [...bridge.teeth],
      })),
      quickDiagnosis: cloneQuickDiagnosis(quickDiagnosis),
      extraEntries: extraEntries.map(cloneEntry),
    });
  const saveHistory = () => {
    const saved=capture();
    setFuture([]);
    setHistory((current) => [...current.slice(-49), saved]);
  };

  const upperTeeth =
    dentition !== "primary" ? adultUpperTeeth : primaryUpperTeeth;
  const lowerTeeth =
    dentition !== "primary" ? adultLowerTeeth : primaryLowerTeeth;
  const activeToothSet = useMemo(
    () => new Set<ToothId>(dentition==="mixed" ? allTeeth : [...upperTeeth, ...lowerTeeth]),
    [dentition, upperTeeth, lowerTeeth],
  );
  const activeSurfaceState = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(surfaceState).filter(([key]) =>
          activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as SurfaceState,
    [activeToothSet, surfaceState],
  );
  const activeMarkerState = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(markerState).filter(([key]) =>
          activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as MarkerState,
    [activeToothSet, markerState],
  );
  const activeBridges = useMemo(
    () => bridges.filter((bridge) => dentition==="mixed" || bridge.dentition === dentition),
    [bridges, dentition],
  );
  const markedSurfaceCount = Object.keys(activeSurfaceState).length;
  const periodontal=extraEntries.filter(e=>e.conceptId==="periodontal" && activeToothSet.has(e.target.teeth[0] as ToothId));
  const markedMarkerCount = Object.keys(activeMarkerState).length;
  const quickDiagnosisCount =
    (["both", "upper", "lower"] as const).reduce(
      (total, scope) => total + Object.keys(quickDiagnosis[scope]).length,
      0,
    ) +
    (["both", "upper", "lower"] as const).filter(
      (scope) => quickDiagnosis.notes[scope].trim().length > 0,
    ).length;
  const markedToothCount = new Set(
    [
      ...Object.keys(activeSurfaceState),
      ...Object.keys(anatomyState).filter(key=>activeToothSet.has(key.split(".")[0] as ToothId)),
      ...Object.keys(activeMarkerState),
      ...periodontal.map(e=>e.target.teeth[0]!),
      ...activeBridges.flatMap((bridge) => bridge.teeth),
    ].map((key) => key.split(".")[0]),
  ).size;

  const selectedToothUnavailable =
    !selectedTooth || isToothUnavailable(markerState, selectedTooth);
  const normalizedSelectedBridgeTeeth = normalizeBridgeTeeth(selectedTeeth);
  const selectedBridge = normalizedSelectedBridgeTeeth
    ? activeBridges.find(
        (bridge) =>
          bridge.teeth.length === normalizedSelectedBridgeTeeth.length &&
          bridge.teeth.every(
            (tooth, index) => tooth === normalizedSelectedBridgeTeeth[index],
          ),
      )
    : undefined;
  const bridgeAvailable = normalizedSelectedBridgeTeeth !== null;
  const displayedSelectedTeeth =
    normalizedSelectedBridgeTeeth ?? selectedTeeth;
  const selectedToothSet = useMemo(
    () => new Set<ToothId>(selectedTeeth),
    [selectedTeeth],
  );
  const selectedTeethHaveState =
    selectedTeeth.length > 0 &&
    (Object.keys(surfaceState).some((key) =>
      selectedToothSet.has(key.split(".")[0] as ToothId),
    ) ||
      Object.keys(anatomyState).some((key) =>
        selectedToothSet.has(key.split(".")[0] as ToothId),
      ) ||
      Object.keys(markerState).some((key) =>
        selectedToothSet.has(key.split(".")[0] as ToothId),
      ) ||
      bridges.some((bridge) =>
        bridge.teeth.some((tooth) => selectedToothSet.has(tooth)),
      ) ||
      extraEntries.some((entry) =>
        entry.target.teeth.some((tooth) =>
          selectedToothSet.has(tooth as ToothId),
        ),
      ));

  const selectTooth = (tooth: ToothId) => {
    if (palette!=="paint" || !selectedTeeth.includes(tooth)) switchPalette("tooth");
    setSelectedTeeth((current) => {
      if (current.includes(tooth)) {
        return current.filter((selected) => selected !== tooth);
      }
      return [...current, tooth];
    });
  };

  const clearSelection = () => {
    switchPalette("tooth");
    setSelectedTeeth([]);
  };

  const clearSelectedTeethState = () => {
    if (readOnly || !selectedTeethHaveState) {
      return;
    }

    const affectedBridgeCount = bridges.filter((bridge) =>
      bridge.teeth.some((tooth) => selectedToothSet.has(tooth)),
    ).length;
    const bridgeNote =
      affectedBridgeCount > 0
        ? ` ${affectedBridgeCount} cầu răng liên quan cũng sẽ bị xóa.`
        : "";
    if (
      !window.confirm(
        english ? "Clear all selected findings and related bridges?" : `Xóa mọi trạng thái của ${selectedTeeth.length} răng đang chọn?${bridgeNote}`,
      )
    ) {
      return;
    }

    saveHistory();
    setDetails(current=>Object.fromEntries(Object.entries(current).filter(([key])=>!selectedToothSet.has(key.split(".")[0] as ToothId))));
    commitSurfaceState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !selectedToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as SurfaceState,
    );
    commitAnatomyState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !selectedToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as AnatomyState,
    );
    commitMarkerState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !selectedToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as MarkerState,
    );
    commitMarkerTargetState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !selectedToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as MarkerTargetState,
    );
    commitBridges((current) =>
      current.filter(
        (bridge) =>
          !bridge.teeth.some((tooth) => selectedToothSet.has(tooth)),
      ),
    );
    setExtraEntries((current) =>
      current.filter(
        (entry) =>
          !entry.target.teeth.some((tooth) =>
            selectedToothSet.has(tooth as ToothId),
          ),
      ),
    );
    clearSelection();
  };

  const setSurface = (tooth: ToothId, surface: SurfaceCode) => {
    if (readOnly || isToothUnavailable(markerState, tooth)) {
      return;
    }

    if (palette!=="paint") {
      // Direct selection is a preview until confirmed in the palette.
      const key=surfaceKey(tooth,surface);
      const tool=surfaceConditionOptions.find(o=>o.id===surfaceState[key]);
      setSelectedTeeth([tooth]);
      setSelectedAnatomyZone(null);
      setCondition(tool?.id ?? "caries");
      setBrush(tool?details[key] ?? {}:{});
      setPalette({tooth,surface});
      requestAnimationFrame(()=>panel.current?.focus());
      return;
    }
    applySurface(tooth,surface,true);
  };

  const applySurface = (tooth:ToothId,surface:SurfaceCode,toggle:boolean) => {
    if (readOnly || isToothUnavailable(markerState,tooth)) return;
    if (condition==="erase") {
      clearSurface(tooth,surface);
      return;
    }
    const key=surfaceKey(tooth,surface);
    const previous=surfaceState[key];
    if (previous === condition && details[key]?.icdas===brush.icdas && details[key]?.material===brush.material && details[key]?.followUp===brush.followUp) {
      if(toggle) clearSurface(tooth, surface);
      return;
    }

    setSelectedTeeth((current) =>
      current.includes(tooth) ? current : [...current, tooth],
    );
    setSelectedAnatomyZone(null);
    saveHistory();
    setDetails(current=>({...current,[key]:brush}));
    commitSurfaceState((current) => ({ ...current, [key]: condition }));
  };

  const clearSurface = (tooth: ToothId, surface: SurfaceCode) => {
    if (readOnly || isToothUnavailable(markerState, tooth)) {
      return;
    }

    const key = surfaceKey(tooth, surface);
    const previous = surfaceState[key];

    if (!previous) {
      return;
    }

    saveHistory();
    setDetails(current=>{const next={...current};delete next[key];return next;});
    commitSurfaceState((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const selectAnatomy = (tooth: ToothId, zone: AnatomyZone) => {
    if (readOnly || isToothUnavailable(markerState, tooth)) {
      return;
    }

    setSelectedTeeth((current) =>
      current.includes(tooth) ? current : [...current, tooth],
    );
    switchPalette("tooth");
    setSelectedAnatomyZone(zone);
  };

  const toggleMarker = (marker: ClinicalMarkerId) => {
    if (readOnly || selectedTeeth.length === 0) {
      return;
    }
    const markerTarget = markerTargetForSelection(marker, selectedAnatomyZone);
    const removeFromAll = selectedTeeth.every((tooth) => {
      const key = markerKey(tooth, marker);
      return (
        markerState[key] === true &&
        (markerTargetState[key] ?? markerFor(marker).defaultTarget) ===
          markerTarget
      );
    });
    const nextMarkers = { ...markerState };
    const nextMarkerTargets = { ...markerTargetState };
    const nextSurfaces = { ...surfaceState };
    const nextAnatomy = { ...anatomyState };
    for (const tooth of selectedTeeth) {
      const key = markerKey(tooth, marker);
      if (removeFromAll) {
        delete nextMarkers[key];
        delete nextMarkerTargets[key];
      } else {
        for (const conflict of markerConflicts[marker]) {
          const conflictKey = markerKey(tooth, conflict);
          delete nextMarkers[conflictKey];
          delete nextMarkerTargets[conflictKey];
        }
        nextMarkers[key] = true;
        nextMarkerTargets[key] = markerTarget;

        if (marker === "missing" || marker === "implant") {
          for (const surface of toothSurfaces(tooth)) {
            delete nextSurfaces[surfaceKey(tooth, surface)];
          }
          delete nextAnatomy[anatomyKey(tooth, "crown")];
          delete nextAnatomy[anatomyKey(tooth, "root")];
        }
      }
    }

    if (!removeFromAll && (marker==="implant" || marker==="missing") &&
      periodontal.some(e=>selectedToothSet.has(e.target.teeth[0] as ToothId))) {
      if (!window.confirm(english?"Remove periodontal measurements for the affected teeth?":"Xóa số đo nha chu trên các răng bị ảnh hưởng?")) return;
      setExtraEntries(current=>current.filter(e=>e.conceptId!=="periodontal" || !selectedToothSet.has(e.target.teeth[0] as ToothId)));
    }
    saveHistory();
    setDetails(current=>Object.fromEntries(Object.entries(current).filter(([key])=>nextSurfaces[key])));
    commitMarkerState(() => nextMarkers);
    commitMarkerTargetState(() => nextMarkerTargets);
    commitSurfaceState(() => nextSurfaces);
    commitAnatomyState(() => nextAnatomy);
  };

  const toggleBridge = () => {
    if (readOnly || !normalizedSelectedBridgeTeeth) {
      return;
    }

    saveHistory();
    if (selectedBridge) {
      commitBridges((current) =>
        current.filter((bridge) => bridge.id !== selectedBridge.id),
      );
      return;
    }

    const bridgeDentition = isPrimaryTooth(normalizedSelectedBridgeTeeth[0]!) ? "primary" : "adult";
    const bridge: BridgeSpan = {
      id: bridgeIdFor(bridgeDentition, normalizedSelectedBridgeTeeth),
      dentition:bridgeDentition,
      teeth: normalizedSelectedBridgeTeeth,
    };
    commitBridges((current) => [
      ...current.filter(
        (item) =>
          item.dentition !== bridgeDentition ||
          !item.teeth.some((tooth) => bridge.teeth.includes(tooth)),
      ),
      bridge,
    ]);
  };

  const toggleQuickDiagnosis = (groupId: string, value: string) => {
    if (readOnly || !quickDiagnosisScope) {
      return;
    }

    saveHistory();
    commitQuickDiagnosis((current) => {
      const next = {
        both: { ...current.both },
        upper: { ...current.upper },
        lower: { ...current.lower },
        notes: { ...current.notes },
      };

      if (next[quickDiagnosisScope][groupId] === value) {
        delete next[quickDiagnosisScope][groupId];
      } else {
        next[quickDiagnosisScope][groupId] = value;
      }

      return next;
    });
  };

  const updateAssessmentNote = (value: string) => {
    if (readOnly || !quickDiagnosisScope) {
      return;
    }

    const nextValue = value.slice(0, 500);
    if(!noteEdited.current) {saveHistory();noteEdited.current=true;}
    commitQuickDiagnosis((current) => ({
      ...current,
      notes: {
        ...current.notes,
        [quickDiagnosisScope]: nextValue,
      },
    }));
  };

  const restore = (forward:boolean) => {
    if (readOnly) return;
    const last = (forward?future:history).at(-1);
    if (!last) return;

    const current=capture();
    if (pending) switchPalette("tooth");
    setDetails(last.details);
    commitSurfaceState(() => last.surfaceState);
    commitAnatomyState(() => last.anatomyState);
    commitMarkerState(() => last.markerState);
    commitMarkerTargetState(() => last.markerTargetState);
    commitBridges(() => last.bridges);
    commitQuickDiagnosis(() => last.quickDiagnosis);
    setExtraEntries(last.extraEntries.map(cloneEntry));
    setHistory(items=>forward?[...items,current]:items.slice(0,-1));
    setFuture(items=>forward?items.slice(0,-1):[...items,current]);
  };
  const reset = () => {
    if(readOnly || !window.confirm(english?"Clear the displayed dentition and general assessment?":"Xóa đánh dấu trên bộ răng đang mở và đánh giá tổng quát?")) return;
    saveHistory();
    setDetails(current=>Object.fromEntries(Object.entries(current).filter(([key])=>!activeToothSet.has(key.split(".")[0] as ToothId))));
    commitSurfaceState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as SurfaceState,
    );
    commitAnatomyState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as AnatomyState,
    );
    commitMarkerState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as MarkerState,
    );
    commitMarkerTargetState((current) =>
      Object.fromEntries(
        Object.entries(current).filter(
          ([key]) => !activeToothSet.has(key.split(".")[0] as ToothId),
        ),
      ) as MarkerTargetState,
    );
    commitBridges((current) =>
      current.filter((bridge) => dentition!=="mixed" && bridge.dentition !== dentition),
    );
    setExtraEntries((current) =>
      current.filter(
        (entry) =>
          !entry.target.teeth.some((tooth) =>
            activeToothSet.has(tooth as ToothId),
          ),
      ),
    );
    commitQuickDiagnosis(() => emptyQuickDiagnosis());
    clearSelection();
  };

  const selectDentition = (nextDentition: Dentition|"mixed") => {
    if (nextDentition === dentition) {
      return;
    }

    switchPalette("tooth");
    setDentition(nextDentition);
    setSelectedTeeth([]);
    setSelectedAnatomyZone(null);
  };

  return (
    <English.Provider value={english}>
    <Display.Provider value={{notation,details,assetBaseUrl,pendingFace:pending?surfaceKey(pending.tooth,pending.surface):""}}>
    <div className={styles.shell+" "+styles.embedded} data-odontogram="v2" data-notation={notation} lang={english?"en":"vi"}>
      {beforeToolbar}

      <section className={styles.toolbar} aria-label={english?"Chart controls":"Điều khiển sơ đồ"}>
        <div className={styles.toolbarControls}>
          <div className={styles.dentitionControl} aria-label={english?"Dentition":"Loại bộ răng"}>
            <button
              type="button"
              className={dentition === "adult" ? styles.dentitionActive : undefined}
              onClick={() => selectDentition("adult")}
              aria-pressed={dentition === "adult"}
            >
              {english?"Permanent":"Răng vĩnh viễn"}
            </button>
            <button
              type="button"
              className={dentition === "primary" ? styles.dentitionActive : undefined}
              onClick={() => selectDentition("primary")}
              aria-pressed={dentition === "primary"}
            >
              {english?"Primary":"Răng sữa"}
            </button>
            <button type="button" className={dentition==="mixed"?styles.dentitionActive:undefined}
              onClick={()=>selectDentition("mixed")} aria-pressed={dentition==="mixed"}>
              {english?"Mixed":"Hỗn hợp"}
            </button>
          </div>
          <select className={styles.notation} aria-label={english?"Numbering":"Hệ đánh số"} value={notation}
            onChange={e=>numberAs(e.target.value as Notation)}>
            {notations.map(n=><option key={n} value={n}>{n}</option>)}
          </select>
          {!readOnly && <button type="button" className={styles.iconButton} onClick={()=>restore(false)} disabled={!history.length}
            title={english?"Undo":"Hoàn tác"} aria-label={english?"Undo":"Hoàn tác"}><Undo2 size={18}/></button>}
          {!readOnly && <button type="button" className={styles.iconButton} onClick={()=>restore(true)} disabled={!future.length}
            title={english?"Redo":"Làm lại"} aria-label={english?"Redo":"Làm lại"}><Redo2 size={18}/></button>}
          {!readOnly && !hideResetAction && <button type="button" className={styles.iconButton} onClick={reset}
            aria-label={english?"Clear dentition":"Xóa bộ răng đang mở"}><Trash2 size={18}/></button>}
          <button
            type="button"
            className={styles.quickDiagnosisButton}
            onClick={() => setQuickDiagnosisScope("both")}
          >
            <ClipboardList size={16} />
            {english?"General assessment":"Đánh giá tổng quát"}
            {quickDiagnosisCount > 0 ? <strong>{quickDiagnosisCount}</strong> : null}
          </button>
          <button type="button" className={styles.quickDiagnosisButton} aria-pressed={perio}
            onClick={()=>{switchPalette("tooth");showPerio(!perio);}}>
            {perio?(english?"Back to teeth":"Về sơ đồ răng"):(english?"Periodontal":"Nha chu")}
            {periodontal.length>0 && <strong aria-hidden="true">{periodontal.length}</strong>}
          </button>
        </div>
        <div className={styles.toolbarStats}>
          <span><strong>{markedToothCount}</strong> {english?"teeth":"răng"}</span>
          <span><strong>{markedSurfaceCount}</strong> {english?"surfaces":"mặt"}</span>
          <span><strong>{markedMarkerCount}</strong> {english?"markers":"dấu"}</span>
          <span><strong>{activeBridges.length}</strong> {english?"bridges":"cầu"}</span>
        </div>
      </section>

      {perio?<Perio en={english} notation={notation} start={selectedTooth}
        teeth={[...activeToothSet].filter(t=>!isToothUnavailable(markerState,t))}
        entries={extraEntries} readOnly={readOnly}
        change={next=>{if(!readOnly){saveHistory();setExtraEntries(next);}}}/>
      :<div className={styles.workspace}>
        <section className={styles.chartPanel} aria-label={english?"Dental chart":"Sơ đồ răng"}>
          {quickDiagnosisSummary(quickDiagnosis, "both",english).length > 0 ? (
            <button
              type="button"
              className={styles.interarchSummary}
              onClick={() => setQuickDiagnosisScope("both")}
            >
              <span>{english?"General assessment":"Đánh giá tổng quát"}</span>
              <strong>
                {quickDiagnosisSummary(quickDiagnosis, "both",english).join(" · ")}
              </strong>
            </button>
          ) : null}
          <div className={styles.orientation}>
            <span>{english?"Patient right":"Phải bệnh nhân"}</span>
            <span>{english?"Midline":"Đường giữa"}</span>
            <span>{english?"Patient left":"Trái bệnh nhân"}</span>
          </div>

          {(["upper","lower"] as const).map(jaw=>{
            const top=jaw==="upper";
            const sets=dentition==="mixed" ? (top?[adultUpperTeeth,primaryUpperTeeth]:[primaryLowerTeeth,adultLowerTeeth]) : [top?upperTeeth:lowerTeeth];
            return <div key={jaw}>
              {!top && <div className={styles.occlusalPlane}><span/><strong>{english?"Occlusal plane":"Mặt phẳng cắn"}</strong><span/></div>}
              {sets.map((teeth,i)=><Arch key={teeth[0]}
                label={(top?(english?"Upper":"Hàm trên"):(english?"Lower":"Hàm dưới"))+
                  (dentition==="mixed"?" · "+(teeth.length===10?(english?"Primary":"Răng sữa"):(english?"Permanent":"Vĩnh viễn")):"")}
                teeth={teeth} selectedTeeth={selectedTeeth} state={surfaceState}
                markerState={markerState} markerTargetState={markerTargetState} bridges={activeBridges}
                readOnly={readOnly} selectedAnatomyZone={selectedAnatomyZone}
                diagnosisSummary={i===0?quickDiagnosisSummary(quickDiagnosis,jaw,english):[]}
                onOpenDiagnosis={()=>setQuickDiagnosisScope(jaw)}
                onSelectTooth={selectTooth} onSelectAnatomy={selectAnatomy}
                onSetSurface={setSurface} onClearSurface={clearSurface}
              />)}
            </div>;
          })}

          {chartFooter ? (
            <div className={styles.chartFooter}>{chartFooter}</div>
          ) : null}
        </section>

        <aside className={styles.inspector} data-single={selectedTeeth.length===1}
          onKeyDown={event=>{
            if (event.key==="Escape" && palette!=="tooth") {
              event.stopPropagation();
              switchPalette("tooth");
              panel.current?.focus();
            }
          }}>
          {selectedTeeth.length>0 && <div className={styles.selectedFindings}>
            {displayedSelectedTeeth.map(n=><div key={n} className={styles.findingLine}>
              <b>{notation} {displayNumber(n,notation)}{notation!=="FDI" && " · FDI "+n}</b>
              {selectedTeeth.length===1 && <em>{tr(toothType(n))}</em>}
              {pending?.tooth===n && <strong>{english?surfaceNames[pending.surface]:viSurfaceNames[pending.surface]} · {pending.surface}</strong>}
              {toothSurfaces(n).map(code=>{
                const key=surfaceKey(n,code), option=conditionFor(surfaceState[key]);
                if(!option) return null;
                const detail=describeDetail(details[key],english);
                return <span key={code}><Sign color={option.color} id={option.id}/>{code} · {tr(option.label)}{detail && " · "+detail}
                  {!readOnly && <button type="button" aria-label={(english?"Clear ":"Bỏ ")+n+" "+code} onClick={()=>clearSurface(n,code)}><X size={14}/></button>}
                </span>;
              })}
              {clinicalMarkerOptions.filter(m=>hasMarker(markerState,n,m.id)).map(m=>{
                const region=markerTargetState[markerKey(n,m.id)] ?? m.defaultTarget;
                return <span key={m.id}><Sign color={m.color} id={m.id}/>{tr(m.label)}{region!=="tooth" && " · "+tr(anatomyNames[region])}
                  {!readOnly && <button type="button" aria-label={(english?"Remove ":"Bỏ ")+n+" "+tr(m.label)}
                    onClick={()=>{
                      const key=markerKey(n,m.id);
                      saveHistory();
                      commitMarkerState(state=>{const next={...state};delete next[key];return next;});
                      commitMarkerTargetState(state=>{const next={...state};delete next[key];return next;});
                    }}><X size={14}/></button>}
                </span>;
              })}
              {bridges.filter(b=>b.teeth.includes(n)).map(b=><span key={b.id}><Sign id="bridge" color="#775621"/>{english?"Bridge":"Cầu răng"} · {b.teeth.join("–")}</span>)}
              {selectedTeeth.length===1 && <button type="button" className={styles.deselect}
                aria-label={english?"Deselect tooth":"Bỏ chọn răng"} onClick={clearSelection}><X size={16}/></button>}
            </div>)}
          </div>}

          {selectedTeeth.length > 0 && selectedAnatomyZone ? (
            <div className={styles.selectionScope}>
              <span>{english?"Selection":"Phạm vi đang chọn"}</span>
              <strong>
                {tr(anatomyNames[selectedAnatomyZone])} ·{" "}
                {notation} {displayedSelectedTeeth.map(tooth=>displayNumber(tooth,notation)).join(", ")}
              </strong>
              <button
                type="button"
                onClick={() => setSelectedAnatomyZone(null)}
              >
                {english?"Whole tooth":"Toàn răng"}
              </button>
            </div>
          ) : null}

          {selectedTeeth.length === 0 ? null : selectedTeeth.length > 1 ? (
            <div className={styles.multiSelectionSummary}>
              <div className={styles.multiSelectionActions}>
                <button type="button" onClick={clearSelection}>
                  <X size={14} />
                  {english?"Clear selection":"Bỏ chọn tất cả"}
                </button>
                <button
                  className={styles.destructiveAction}
                  disabled={readOnly || !selectedTeethHaveState}
                  onClick={clearSelectedTeethState}
                  type="button"
                >
                  <Trash2 size={14} />
                  {english?"Clear findings":"Xóa trạng thái"}
                </button>
              </div>
              <div className={styles.selectedToothChips}>
                {displayedSelectedTeeth.map((tooth) => (
                  <button
                    type="button"
                    key={tooth}
                    onClick={() => selectTooth(tooth)}
                    aria-label={english?"Deselect tooth "+tooth:`Bỏ chọn răng ${tooth}`}
                  >
                    {displayNumber(tooth,notation)}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className={styles.focusTooth}>
                <ToothIllustration zoom tooth={previewTooth} markerState={markerState}
                  markerTargetState={markerTargetState} readOnly={readOnly}
                  selectedAnatomyZone={selectedAnatomyZone} onSelectAnatomy={selectAnatomy}
                  bridgeUnit={activeBridges.some(b=>b.teeth.includes(previewTooth))?{first:true,last:true}:undefined}/>
                <SurfaceMap
                  tooth={previewTooth}
                  state={surfaceState}
                  large
                  disabled={readOnly || selectedToothUnavailable}
                  onSetSurface={setSurface}
                  onClearSurface={clearSurface}
                />
              </div>
            </>
          )}

          <div ref={panel} tabIndex={-1} className={styles.clinicalMarkers} data-palette={palette==="tooth"?"tooth":"surface"}>
            <div className={styles.clinicalMarkersHeading}>
              <span>{english?"Clinical symbols":"Ký hiệu lâm sàng"}</span>
              <div className={styles.dentitionControl} role="group" aria-label={english?"Target":"Phạm vi"}>
                <button type="button" aria-pressed={palette==="tooth"} className={palette==="tooth"?styles.dentitionActive:undefined}
                  onClick={()=>{if (palette!=="tooth") switchPalette("tooth");}}>{english?"Tooth":"Răng"}</button>
                <button type="button" aria-pressed={palette!=="tooth"} className={palette!=="tooth"?styles.dentitionActive:undefined}
                  onClick={()=>{if(palette==="tooth") switchPalette("paint");}}>{english?"Surface":"Mặt răng"}</button>
              </div>
            </div>
            {palette!=="tooth"?<>
              <div className={styles.clinicalMarkerGrid+" "+styles.surfaceTools}>
                {surfaceConditionOptions.map(option=><button type="button" key={option.id}
                  data-condition={option.id} disabled={readOnly} aria-pressed={!readOnly && condition===option.id}
                  className={!readOnly && condition===option.id?styles.clinicalMarkerActive:undefined}
                  onClick={()=>{if(condition!==option.id){setBrush({});setCondition(option.id);}}}>
                  <Sign id={option.id} color={option.color}/><span>{tr(option.label)}</span>
                </button>)}
                <button type="button" data-condition="erase" disabled={readOnly} aria-pressed={!readOnly && condition==="erase"}
                  className={!readOnly && condition==="erase"?styles.clinicalMarkerActive:undefined}
                  onClick={()=>{setCondition("erase");setBrush({});}}>
                  <Eraser size={18} aria-hidden="true"/><span>{english?"Erase surface":"Xóa mặt"}</span>
                </button>
              </div>
              {!readOnly && <div className={styles.toolSettings}>
                {condition!=="erase" && <BrushDetails condition={condition} detail={brush} set={setBrush} english={english}/>}
                {pending ? <button type="button" className={styles.applyFace} disabled={!selectedToothSet.has(pending.tooth) ||
                  (condition==="erase" && !surfaceState[surfaceKey(pending.tooth,pending.surface)])}
                  onClick={()=>{applySurface(pending.tooth,pending.surface,false);switchPalette("tooth");}}>
                  {condition==="erase"?(english?"Erase":"Xóa"):(english?"Apply":"Ghi")} · {notation} {displayNumber(pending.tooth,notation)} · {pending.surface}
                </button> : <span>{condition==="erase"?(english?"Click a surface to erase":"Chạm vào mặt răng để xóa"):(english?"Click a surface to apply":"Chạm vào mặt răng để ghi")}</span>}
              </div>}
            </>:<div className={styles.clinicalMarkerGrid}>
              {clinicalMarkerOptions.map((marker) => {
                const expectedTarget = markerTargetForSelection(
                  marker.id,
                  selectedAnatomyZone,
                );
                const activeCount = selectedTeeth.filter(
                  (tooth) => {
                    const key = markerKey(tooth, marker.id);
                    return (
                      markerState[key] === true &&
                      (markerTargetState[key] ?? marker.defaultTarget) ===
                        expectedTarget
                    );
                  },
                ).length;
                const active =
                  selectedTeeth.length > 0 &&
                  activeCount === selectedTeeth.length;
                const partial = activeCount > 0 && !active;
                const markerTargets =
                  marker.targets as readonly MarkerTarget[];
                const compatibleWithSelection =
                  !selectedAnatomyZone ||
                  markerTargets.includes("tooth") ||
                  markerTargets.includes(selectedAnatomyZone);

                return (
                  <button
                    data-marker={marker.id}
                    key={marker.id}
                    type="button"
                    className={
                      active
                        ? styles.clinicalMarkerActive
                        : partial
                          ? styles.clinicalMarkerPartial
                          : undefined
                    }
                    onClick={() => toggleMarker(marker.id)}
                    aria-pressed={partial ? "mixed" : active}
                    disabled={
                      readOnly ||
                      selectedTeeth.length === 0 ||
                      !compatibleWithSelection
                    }
                    title={tr(marker.label)}
                  >
                    <ClinicalMarkerPreview
                      tooth={previewTooth}
                      marker={marker.id}
                      color={marker.color}
                    />
                    <Sign id={marker.id} color={marker.color}/><span>{tr(marker.label)}</span>
                  </button>
                );
              })}
              <button
                type="button"
                className={
                  selectedBridge ? styles.clinicalMarkerActive : undefined
                }
                onClick={toggleBridge}
                disabled={readOnly || !bridgeAvailable}
                aria-pressed={Boolean(selectedBridge)}
                title={
                  bridgeAvailable
                    ? (english?"Create or remove a bridge":"Tạo hoặc xóa cầu trên các răng đang chọn")
                    : (english?"Select adjacent teeth on one arch":"Chọn ít nhất 2 răng liền nhau trên cùng một hàm")
                }
              >
                <BridgePreview /><Sign id="bridge" color="#775621"/>
                <span>{english?"Bridge":"Cầu răng"}</span>
              </button>
            </div>}
          </div>

        </aside>
      </div>}



      {actions?.(snapshot,dentition)}
      {quickDiagnosisScope ? createPortal(
        <dialog ref={node=>{if(node && !node.open) node.showModal();}} onCancel={()=>setQuickDiagnosisScope(null)}
          className={styles.quickDiagnosisBackdrop}
          aria-labelledby="quick-diagnosis-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setQuickDiagnosisScope(null);
            }
          }}
        >
          <section
            className={styles.quickDiagnosisDialog}

          >
            <header>
              <div>

                <h2 id="quick-diagnosis-title">{english?"General assessment":"Đánh giá tổng quát"}</h2>
              </div>
              <button
                type="button"
                onClick={() => setQuickDiagnosisScope(null)}
                aria-label={english?"Close":"Đóng"}
                title={english?"Close":"Đóng"}
              >
                <X size={18} />
              </button>
            </header>

            <div
              className={styles.quickDiagnosisScopes}
              aria-label={english?"Assessment scope":"Phạm vi đánh giá"}
            >
              {([
                ["both", "Toàn miệng"],
                ["upper", "Hàm trên"],
                ["lower", "Hàm dưới"],
              ] as const).map(([scope, label]) => (
                <button
                  type="button"
                  key={scope}
                  className={
                    quickDiagnosisScope === scope
                      ? styles.quickDiagnosisScopeActive
                      : undefined
                  }
                  onClick={() => setQuickDiagnosisScope(scope)}
                  aria-pressed={quickDiagnosisScope === scope}
                >
                  {tr(label)}
                </button>
              ))}
            </div>

            <div className={styles.quickDiagnosisGroups}>
              {quickDiagnosisGroups[quickDiagnosisScope].map((group) => (
                <fieldset key={group.id}>
                  <legend>{tr(group.label)}</legend>
                  <div>
                    {group.options.map((option) => {
                      const active =
                        quickDiagnosis[quickDiagnosisScope][group.id] ===
                        option.value;
                      return (
                        <button
                          type="button"
                          key={option.value}
                          className={
                            active
                              ? styles.quickDiagnosisOptionActive
                              : undefined
                          }
                          onClick={() =>
                            toggleQuickDiagnosis(group.id, option.value)
                          }
                          aria-pressed={active}
                          disabled={readOnly}
                        >
                          {tr(option.label)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              <label className={styles.assessmentNote}>
                <span>{english?"Other findings":"Nhận xét khác"}</span>
                <textarea
                  disabled={readOnly}
                  maxLength={500}
                  onChange={(event) => updateAssessmentNote(event.target.value)}
                  onFocus={()=>{noteEdited.current=false;}}
                  placeholder={english?"Other findings":"Ghi nhận ngắn gọn những tình trạng chưa có trong danh sách"}
                  rows={3}
                  value={quickDiagnosis.notes[quickDiagnosisScope]}
                />
                <small>
                  {quickDiagnosis.notes[quickDiagnosisScope].length}/500
                </small>
              </label>
            </div>
          </section>
        </dialog>,document.body
      ) : null}
    </div>
    </Display.Provider>
    </English.Provider>
  );
}

function Arch({
  label,
  teeth,
  selectedTeeth,
  state,
  markerState,
  markerTargetState,
  bridges,
  readOnly,
  selectedAnatomyZone,
  diagnosisSummary,
  onOpenDiagnosis,
  onSelectTooth,
  onSelectAnatomy,
  onSetSurface,
  onClearSurface,
}: {
  label: string;
  teeth: readonly ToothId[];
  selectedTeeth: ToothId[];
  state: SurfaceState;
  markerState: MarkerState;
  markerTargetState: MarkerTargetState;
  bridges: BridgeSpan[];
  readOnly: boolean;
  selectedAnatomyZone: AnatomyZone | null;
  diagnosisSummary: string[];
  onOpenDiagnosis: () => void;
  onSelectTooth: (tooth: ToothId) => void;
  onSelectAnatomy: (tooth: ToothId, zone: AnatomyZone) => void;
  onSetSurface: (tooth: ToothId, surface: SurfaceCode) => void;
  onClearSurface: (tooth: ToothId, surface: SurfaceCode) => void;
}) {
  const english=useContext(English);
  const {notation,details}=useContext(Display);
  if (!teeth[0]) return null;
  const upper = isUpperTooth(teeth[0]);
  const primary = isPrimaryTooth(teeth[0]);

  return (
    <section className={upper ? styles.arch : `${styles.arch} ${styles.lowerArch}`}>
      <button
        type="button"
        className={styles.archLabel}
        onClick={onOpenDiagnosis}
      >
        <span>{label}</span>
        {diagnosisSummary.length > 0 ? (
          <strong>{diagnosisSummary.join(" · ")}</strong>
        ) : null}
      </button>
      <div
        className={`${styles.teethRow} ${
          primary ? styles.teethRowPrimary : ""
        }`}
      >
        {teeth.map((tooth, index) => {
          const bridge = bridges.find((item) => item.teeth.includes(tooth));
          const bridgeIndex = bridge?.teeth.indexOf(tooth) ?? -1;
          const figure = (
            <ToothIllustration
              tooth={tooth}
              markerState={markerState}
              markerTargetState={markerTargetState}
              readOnly={readOnly}
              selectedAnatomyZone={
                selectedTeeth.includes(tooth) ? selectedAnatomyZone : null
              }
              onSelectAnatomy={onSelectAnatomy}
              bridgeUnit={
                bridge
                  ? {
                      first: bridgeIndex === 0,
                      last: bridgeIndex === bridge.teeth.length - 1,
                    }
                  : undefined
              }
            />
          );
          const num=displayNumber(tooth,notation);
          const names=clinicalMarkerOptions.filter(m=>markerState[markerKey(tooth,m.id)]);
          const monitored=toothSurfaces(tooth).some(code=>details[surfaceKey(tooth,code)]?.followUp);
          const info=[notation+" "+num,notation!=="FDI"?"FDI "+tooth:"",
            ...names.map(m=>english?translate(m.label):m.label),
            bridge?(english?"Bridge":"Cầu răng"):"",
            ...toothSurfaces(tooth).flatMap(code=>{
              const key=surfaceKey(tooth,code);
              const label=conditionFor(state[key])?.label;
              return label?[[code,english?translate(label):label,describeDetail(details[key],english)].filter(Boolean).join(" ")]:[];
            })].filter(Boolean).join(" · ");
          const number = (
            <button
              data-fdi={tooth}
              className={styles.toothNumber}
              type="button"
              onClick={() => onSelectTooth(tooth)}
              title={info}
              aria-label={(english?"Select tooth ":"Chọn răng ")+info}
              onKeyDown={e=>{
                const offset=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;
                if(offset) {
                  e.preventDefault();
                  const next=teeth[(index+offset+teeth.length)%teeth.length];
                  e.currentTarget.closest("section")?.querySelector<HTMLButtonElement>('[data-fdi="'+next+'"]')?.focus();
                }
              }}
              aria-pressed={selectedTeeth.includes(tooth)}
            >
              {num}
              {monitored && <span className={styles.monitor} aria-hidden="true">◷</span>}
            </button>
          );
          const surfaceMap = (
            <SurfaceMap
              tooth={tooth}
              state={state}
              disabled={
                readOnly || isToothUnavailable(markerState, tooth)
              }
              onSetSurface={onSetSurface}
              onClearSurface={onClearSurface}
            />
          );

          return (
            <div
              className={`${styles.toothCell} ${
                selectedTeeth.includes(tooth) ? styles.toothSelected : ""
              } ${
                index === teeth.length / 2 - 1 ? styles.beforeMidline : ""
              }`}
              key={tooth}
            >
              {upper ? (
                <>
                  {figure}
                  {number}
                  {surfaceMap}
                </>
              ) : (
                <>
                  {surfaceMap}
                  {number}
                  {figure}
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ToothIllustration({
  zoom=false,
  tooth,
  markerState,
  markerTargetState,
  readOnly,
  selectedAnatomyZone,
  onSelectAnatomy,
  bridgeUnit,
}: {
  zoom?:boolean;
  tooth: ToothId;
  markerState: MarkerState;
  markerTargetState: MarkerTargetState;
  readOnly: boolean;
  selectedAnatomyZone: AnatomyZone | null;
  onSelectAnatomy: (tooth: ToothId, zone: AnatomyZone) => void;
  bridgeUnit?: undefined | {
    first: boolean;
    last: boolean;
  };
}) {

  const english=useContext(English);
  const tr=english?translate:(s:string)=>s;
  const {assetBaseUrl}=useContext(Display);
  const lower = !isUpperTooth(tooth);
  const patientLeft = isPatientLeft(tooth);
  const artworkTransform = `scale(${patientLeft ? -1 : 1}, ${
    lower ? -1 : 1
  })`;
  const activeMarkers = clinicalMarkerOptions
    .filter((marker) => markerState[markerKey(tooth, marker.id)] === true)
    .map((marker) => marker.id);
  const missing = activeMarkers.includes("missing");
  const implant = activeMarkers.includes("implant");
  const anatomyDisabled = readOnly || missing || implant;
  const boneLoss = activeMarkers.includes("boneLoss");
  const nativeMarkers = activeMarkers.filter(
    (marker): marker is NativeMarkerId => nativeMarkerIds.has(marker),
  );
  const artworkVariant = missing
    ? boneLoss
      ? "boneLossOnly"
      : "bone"
    : implant
      ? boneLoss
        ? "implantBoneLoss"
        : "implant"
      : boneLoss
        ? "boneLoss"
        : undefined;
  const anatomyGeometry = toothAnatomyGeometry(tooth);
  const anatomyClipId = "tooth-anatomy-"+useId();
  const cariesTarget =
    markerTargetState[markerKey(tooth, "caries")] === "root"
      ? "root"
      : "crown";

  return (
    <div
      className={`${styles.toothIllustration} ${
        isPrimaryTooth(tooth) ? styles.primaryToothIllustration : ""
      }`}
      data-tooth={zoom?undefined:tooth}
      role="group"
      aria-label={`${tr(toothType(tooth))} ${tooth}${
        activeMarkers.length > 0
          ? `, ${activeMarkers
              .map((marker) => tr(markerFor(marker).label))
              .join(", ")}`
          : ""
      }${bridgeUnit ? (english?", Bridge":", Cầu răng") : ""}`}
    >
      {(activeMarkers.length>0 || bridgeUnit) && <span className={styles.markerStrip} aria-hidden="true">
        {activeMarkers.slice(0,2).map(id=><Sign key={id} id={id} color={markerFor(id).color}/>)}
        {activeMarkers.length>2 && <b>+{activeMarkers.length-2}</b>}
        {bridgeUnit && <Sign id="bridge" color="#775621"/>}
      </span>}
      <img
        className={styles.toothArtwork}
        src={toothArtworkPath(assetBaseUrl,tooth, artworkVariant)}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{ transform: artworkTransform }}
      />
      {!missing && !implant ? (
        <svg
          className={styles.toothAnatomyMap}
          viewBox={`0 0 ${anatomyGeometry.width} ${anatomyGeometry.height}`}
          role="group"
          aria-label={english?"Select crown or root of "+tooth:`Chọn thân hoặc chân răng ${tooth}`}
          style={{ transform: artworkTransform }}
        >
          <defs>
            <clipPath id={`${anatomyClipId}-outline`}>
              <path d={anatomyGeometry.outline} />
            </clipPath>
            {(["root", "crown"] as const).map((zone) => (
              <clipPath id={`${anatomyClipId}-${zone}`} key={zone}>
                <path d={anatomyClipPath(anatomyGeometry, zone)} />
              </clipPath>
            ))}
          </defs>
          {activeMarkers.includes("caries") ? (
            <g clipPath={`url(#${anatomyClipId}-outline)`}>
              <path
                className={styles.markerCaries}
                d={cariesLesionPath(anatomyGeometry, cariesTarget)}
                clipPath={`url(#${anatomyClipId}-${cariesTarget})`}
                vectorEffect="non-scaling-stroke"
                aria-hidden="true"
              />
            </g>
          ) : null}
          {(["root", "crown"] as const).map((zone) => {
            const selected = selectedAnatomyZone === zone;
            const label = english?tr(anatomyNames[zone])+" "+tooth:`Chọn vùng ${anatomyNames[
              zone
            ].toLowerCase()} của răng ${tooth} làm phạm vi ký hiệu lâm sàng.`;
            const zonePath = anatomyClipPath(anatomyGeometry, zone);

            return (
              <g key={zone}>
                <path
                  data-region={zoom?undefined:tooth+"-"+zone}
                  data-detail-region={zoom?tooth+"-"+zone:undefined}
                  className={styles.toothAnatomyZone}
                  data-selected={selected ? "true" : "false"}
                  data-zone={zone}
                  d={zonePath}
                  clipPath={`url(#${anatomyClipId}-outline)`}
                  vectorEffect="non-scaling-stroke"
                  role="button"
                  tabIndex={anatomyDisabled ? -1 : 0}
                  aria-disabled={anatomyDisabled}
                  aria-label={label}
                  aria-pressed={selected}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectAnatomy(tooth, zone);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectAnatomy(tooth, zone);
                    }
                  }}
                >
                  <title>{`${tr(anatomyNames[zone])} ${tooth}`}</title>
                </path>
                <path
                  className={styles.toothAnatomyContour}
                  d={anatomyGeometry.outline}
                  clipPath={`url(#${anatomyClipId}-${zone})`}
                  vectorEffect="non-scaling-stroke"
                  aria-hidden="true"
                />
              </g>
            );
          })}
        </svg>
      ) : null}
      {bridgeUnit ? (
        <>
          <span
            className={`${styles.bridgeConnector} ${
              bridgeUnit.first ? styles.bridgeConnectorFirst : ""
            } ${bridgeUnit.last ? styles.bridgeConnectorLast : ""} ${
              lower ? styles.bridgeConnectorLower : ""
            }`}
            aria-hidden="true"
          />
          <img
            className={`${styles.toothClinicalArtwork} ${styles.bridgeCrown}`}
            src={toothArtworkPath(assetBaseUrl,tooth, "crown")}
            alt=""
            aria-hidden="true"
            draggable={false}
            style={{ transform: artworkTransform }}
          />
        </>
      ) : null}
      {!missing
        ? nativeMarkers.map((marker) => (
            <img
              className={styles.toothClinicalArtwork}
              src={toothArtworkPath(assetBaseUrl,tooth, marker)}
              alt=""
              aria-hidden="true"
              draggable={false}
              key={marker}
              style={{ transform: artworkTransform }}
            />
          ))
        : null}
      {!missing && activeMarkers.includes("fracture") ? (
        <svg
          className={styles.toothInteractionOverlay}
          viewBox="0 0 70 100"
          aria-hidden="true"
        >
          <g transform={lower ? "translate(0 100) scale(1 -1)" : undefined}>
            <g
              transform={patientLeft ? "translate(70 0) scale(-1 1)" : undefined}
            >
              <path
                className={styles.markerFracture}
                d={
                  markerTargetState[markerKey(tooth, "fracture")] === "root"
                    ? "M17 25 L28 29 L23 36 L38 33 L34 42 L52 39"
                    : "M17 67 L28 70 L23 76 L38 73 L34 81 L52 78"
                }
              />
            </g>
          </g>
        </svg>
      ) : null}
    </div>
  );
}

function ClinicalMarkerPreview({
  tooth,
  marker,
  color,
}: {
  tooth: ToothId;
  marker: ClinicalMarkerId;
  color: string;
}) {

  const {assetBaseUrl}=useContext(Display);
  const lower = !isUpperTooth(tooth);
  const patientLeft = isPatientLeft(tooth);
  const artworkTransform = `scale(${patientLeft ? -1 : 1}, ${
    lower ? -1 : 1
  })`;

  if (marker === "caries") {
    return (
      <span className={styles.clinicalMarkerPreview} aria-hidden="true">
        <svg viewBox="0 0 32 38">
          <path
            className={styles.markerPreviewTooth}
            d="M8 5 C10 2 13 4 16 5 C19 4 22 2 24 5 C27 9 24 16 22 22 C20 29 19 34 16 35 C13 34 12 29 10 22 C8 16 5 9 8 5 Z"
          />
          <path
            className={styles.markerPreviewCaries}
            d="M22 8 C25 6 28 8 27 12 C27 15 25 17 22 16 C20 14 20 10 22 8 Z"
            style={{ fill: color }}
          />
        </svg>
      </span>
    );
  }

  if (marker === "boneLoss") {
    return (
      <span className={styles.clinicalMarkerPreview} aria-hidden="true">
        <img
          src={toothArtworkPath(assetBaseUrl,tooth, "boneLoss")}
          alt=""
          draggable={false}
          style={{ transform: artworkTransform }}
        />
      </span>
    );
  }

  if (marker === "missing" || marker === "fracture") {
    return (
      <span className={styles.clinicalMarkerPreview} aria-hidden="true">
        <svg viewBox="0 0 32 38">
          {marker === "missing" ? (
            <>
              <path
                className={styles.markerPreviewTooth}
                d="M8 5 C10 2 13 4 16 5 C19 4 22 2 24 5 C27 9 24 16 22 22 C20 29 19 34 16 35 C13 34 12 29 10 22 C8 16 5 9 8 5 Z"
              />
              <path
                className={styles.markerPreviewAccent}
                d="M6 7 L26 31 M26 7 L6 31"
                style={{ stroke: color }}
              />
            </>
          ) : (
            <>
              <path
                className={styles.markerPreviewTooth}
                d="M8 5 C10 2 13 4 16 5 C19 4 22 2 24 5 C27 9 24 16 22 22 C20 29 19 34 16 35 C13 34 12 29 10 22 C8 16 5 9 8 5 Z"
              />
              <path
                className={styles.markerPreviewAccent}
                d="M7 19 H13 L10 25 L21 13 L18 21 H25"
                style={{ stroke: color }}
              />
            </>
          )}
        </svg>
      </span>
    );
  }

  const variant = marker === "implant" ? "implant" : marker;

  return (
    <span className={styles.clinicalMarkerPreview} aria-hidden="true">
      {marker !== "implant" ? (
        <img
          src={toothArtworkPath(assetBaseUrl,tooth)}
          alt=""
          draggable={false}
          style={{ transform: artworkTransform }}
        />
      ) : null}
      <img
        src={toothArtworkPath(assetBaseUrl,tooth, variant)}
        alt=""
        draggable={false}
        style={{ transform: artworkTransform }}
      />
    </span>
  );
}

function BridgePreview() {
  return (
    <span className={styles.clinicalMarkerPreview} aria-hidden="true">
      <svg viewBox="0 0 32 38">
        <path
          className={styles.bridgePreviewConnector}
          d="M4 18 H28"
        />
        <path
          className={styles.bridgePreviewUnit}
          d="M3 10 C5 7 8 8 10 10 L9 24 C8 27 5 27 4 24 Z"
        />
        <path
          className={styles.bridgePreviewUnit}
          d="M12 9 C14 6 18 6 20 9 L19 24 C18 27 14 27 13 24 Z"
        />
        <path
          className={styles.bridgePreviewUnit}
          d="M22 10 C24 7 27 8 29 10 L28 24 C27 27 24 27 23 24 Z"
        />
      </svg>
    </span>
  );
}

function SurfaceMap({
  tooth,
  state,
  large = false,
  disabled = false,
  onSetSurface,
  onClearSurface,
}: {
  tooth: ToothId;
  state: SurfaceState;
  large?: boolean;
  disabled?: boolean;
  onSetSurface: (tooth: ToothId, surface: SurfaceCode) => void;
  onClearSurface: (tooth: ToothId, surface: SurfaceCode) => void;
}) {
  const english=useContext(English);
  const {details,pendingFace}=useContext(Display);
  const layout = surfaceLayout(tooth);
  const ordered = [
    { position: "top", code: layout.top, path: "M 10 10 H 90 L 68 32 H 32 Z" },
    { position: "right", code: layout.right, path: "M 90 10 V 90 L 68 68 V 32 Z" },
    { position: "bottom", code: layout.bottom, path: "M 90 90 H 10 L 32 68 H 68 Z" },
    { position: "left", code: layout.left, path: "M 10 90 V 10 L 32 32 V 68 Z" },
    { position: "center", code: layout.center, path: "M 32 32 H 68 V 68 H 32 Z" },
  ] as const;

  return (
    <svg
      className={`${styles.surfaceMap} ${large ? styles.surfaceMapLarge : ""} ${
        isAnterior(tooth) ? styles.anteriorMap : ""
      } ${disabled ? styles.surfaceMapDisabled : ""}`}
      viewBox="0 0 100 100"
      aria-label={english?"Tooth "+tooth+", five surfaces":`Răng ${tooth}, năm mặt răng`}
    >
      <rect className={styles.toothBase} x="7" y="7" width="86" height="86" rx="18" />
      {ordered.map(({ position, code, path }) => {
        const current = state[surfaceKey(tooth, code)];
        const currentCondition = conditionFor(current);
        const detail=describeDetail(details[surfaceKey(tooth,code)],english);
        const label = `${english?"Tooth":"Răng"} ${tooth}, ${english?surfaceNames[code]:viSurfaceNames[code]}${
          currentCondition ? `, ${english?translate(currentCondition.label):currentCondition.label}` : ""
        }${detail?", "+detail:""}`;

        return (
          <path
            className={styles.surface}
            data-surface={tooth+"-"+code}
            aria-pressed={pendingFace===surfaceKey(tooth,code)}
            data-position={position}
            d={path}
            fill={currentCondition?.color ?? "#ffffff"}
            key={`${position}-${code}`}
            role="button"
            tabIndex={disabled ? -1 : 0}
            aria-disabled={disabled}
            aria-label={label}
            onClick={(event) => {
              event.stopPropagation();
              if (disabled) return;
              if (event.shiftKey || event.altKey) {
                onClearSurface(tooth, code);
              } else {
                onSetSurface(tooth, code);
              }
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              if (disabled) return;
              onClearSurface(tooth, code);
            }}
            onKeyDown={(event) => {
              if (disabled) return;
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSetSurface(tooth, code);
              }
              if (event.key === "Delete" || event.key === "Backspace") {
                event.preventDefault();
                onClearSurface(tooth, code);
              }
            }}
          />
        );
      })}
      {ordered.map(({position,code})=>{
        const key=surfaceKey(tooth,code);
        const id=state[key];
        if(!id) return null;
        const x=position==="left"?21:position==="right"?79:50;
        const y=position==="top"?21:position==="bottom"?79:50;
        return <g key={code} color="white" data-symbol={id} pointerEvents="none">
          {!large && <SymbolMark id={id} x={x-10} y={y-10} size={20} score={details[key]?.icdas}/>}
          {details[key]?.followUp && <circle cx={x} cy={y} r="11" fill="none" stroke="white" strokeWidth="2" strokeDasharray="4 2"/>}
        </g>;
      })}
      {large
        ? ordered.map(({ position, code }) => {
            const x =
              position === "left" ? 20 : position === "right" ? 80 : 50;
            const y =
              position === "top" ? 21 : position === "bottom" ? 79 : 50;

            return (
              <g className={styles.surfaceLabelGroup} key={`label-${position}`}>
                <rect
                  className={styles.surfaceLabelBox}
                  x={x - 8}
                  y={y - 8}
                  width="16"
                  height="16"
                  rx="4"
                />
                <text
                  className={styles.surfaceLabel}
                  x={x}
                  y={y}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {code}
                </text>
              </g>
            );
          })
        : null}
    </svg>
  );
}
