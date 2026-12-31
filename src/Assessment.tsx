import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { say, type Words } from "./catalog";
import type { GeneralAssessmentScope as Scope, GeneralAssessmentState as State } from "./data-model";
import styles from "./odontogram.module.css";

type Group = { id: string; label: Words; options: readonly (readonly [value: string, label: Words, summary: Words])[] };
const group = (id: string, vi: string, en: string, ...options: [string, string, string, string, string?][]): Group =>
  ({ id, label: [vi, en], options: options.map(([value, a, b, short, shortEn]) => [value, [a, b], [short, shortEn ?? `${en}: ${b.toLowerCase()}`]] as const) });
const mouth = [
  group("gingiva", "Tình trạng lợi", "Gingiva", ["healthy", "Bình thường", "Healthy", "Lợi bình thường"], ["localized", "Viêm khu trú", "Localized inflammation", "Viêm lợi khu trú"], ["generalized", "Viêm toàn bộ", "Generalized inflammation", "Viêm lợi toàn bộ"]),
  group("calculus", "Cao răng", "Calculus", ["none", "Không", "None", "Không thấy cao răng"], ["light", "Ít", "Light", "Cao răng ít"], ["moderate", "Vừa", "Moderate", "Cao răng mức vừa"], ["heavy", "Nhiều", "Heavy", "Cao răng nhiều"]),
  group("plaque", "Mảng bám", "Plaque", ["low", "Ít", "Low", "Mảng bám ít"], ["moderate", "Vừa", "Moderate", "Mảng bám mức vừa"], ["high", "Nhiều", "High", "Mảng bám nhiều"]),
  group("oral-hygiene", "Vệ sinh răng miệng", "Oral hygiene", ["good", "Tốt", "Good", "Vệ sinh răng miệng tốt"], ["fair", "Trung bình", "Fair", "Vệ sinh răng miệng trung bình"], ["poor", "Kém", "Poor", "Vệ sinh răng miệng kém"]),
  group("angle", "Tương quan Angle", "Angle class", ["class-i", "Loại I", "Class I", "Angle I", "Angle I"], ["class-ii-1", "Loại II/1", "Class II/1", "Angle II/1", "Angle II/1"], ["class-ii-2", "Loại II/2", "Class II/2", "Angle II/2", "Angle II/2"], ["class-iii", "Loại III", "Class III", "Angle III", "Angle III"]),
  group("overjet", "Độ cắn chìa", "Overjet", ["normal", "Bình thường", "Normal", "Cắn chìa bình thường"], ["increased", "Tăng", "Increased", "Cắn chìa tăng"], ["reverse", "Cắn ngược", "Reverse", "Cắn ngược"]),
  group("overbite", "Độ cắn phủ", "Overbite", ["normal", "Bình thường", "Normal", "Cắn phủ bình thường"], ["deep", "Cắn sâu", "Deep", "Cắn sâu"], ["open", "Cắn hở", "Open bite", "Cắn hở"]),
  group("crossbite", "Cắn chéo", "Crossbite", ["present", "Có", "Present", "Cắn chéo"]),
  group("midline", "Đường giữa", "Midline", ["deviated", "Lệch", "Deviated", "Lệch đường giữa"]),
];
const arch = [
  group("crowding", "Chen chúc", "Crowding", ["mild", "Nhẹ", "Mild", "Chen chúc nhẹ"], ["moderate", "Vừa", "Moderate", "Chen chúc vừa"], ["severe", "Nặng", "Severe", "Chen chúc nặng"]),
  group("spacing", "Khe thưa", "Spacing", ["mild", "Ít", "Mild", "Khe thưa ít"], ["moderate", "Vừa", "Moderate", "Khe thưa vừa"], ["severe", "Nhiều", "Severe", "Khe thưa nhiều"]),
  group("narrow", "Cung hàm hẹp", "Narrow arch", ["present", "Có", "Present", "Cung hàm hẹp"]),
  group("asymmetry", "Bất đối xứng", "Asymmetry", ["present", "Có", "Present", "Bất đối xứng"]),
];
const groupsOf = (scope: Scope) => scope === "both" ? mouth : arch;
const scopes: readonly (readonly [Scope, Words])[] = [["both", ["Toàn miệng", "Full mouth"]], ["upper", ["Hàm trên", "Upper arch"]], ["lower", ["Hàm dưới", "Lower arch"]]];

/** The assessment of one scope in a few words each, with the note last. */
export function assessmentSummary(state: State, scope: Scope, english = false): string[] {
  const parts = groupsOf(scope).flatMap(item => item.options.filter(([value]) => value === state[scope][item.id]).map(([, , summary]) => say(summary, english)));
  return [...parts, state.notes[scope].trim()].filter(Boolean);
}
export const assessmentCount = (state: State) => scopes.reduce((sum, [scope]) => sum + Object.keys(state[scope]).length + (state.notes[scope].trim() ? 1 : 0), 0);

export function Assessment({ state, scope, english, readOnly, open, change, close }: {
  state: State; scope: Scope; english: boolean; readOnly: boolean; open: (scope: Scope) => void; change: (next: State, typing?: boolean) => void; close: () => void;
}) {
  const box = useRef<HTMLDialogElement>(null), title = english ? "General assessment" : "Đánh giá tổng quát";
  useEffect(() => { const dialog = box.current; if (dialog && !dialog.open) dialog.showModal(); return () => dialog?.close(); }, []);
  return <dialog ref={box} className={styles.assessment} aria-label={title} onCancel={close} onClick={event => { if (event.target === box.current) close(); }}>
    <div>
      <header><h2>{title}</h2><button type="button" className={styles.iconButton} aria-label={english ? "Close" : "Đóng"} onClick={close}><X size={18} /></button></header>
      <div className={styles.segmented} role="group" aria-label={english ? "Scope" : "Phạm vi"}>{scopes.map(([id, label]) => <button type="button" key={id} aria-pressed={id === scope} onClick={() => open(id)}>{say(label, english)}</button>)}</div>
      <div className={styles.assessmentGroups}>{groupsOf(scope).map(item => <fieldset key={item.id}><legend>{say(item.label, english)}</legend>
        {item.options.map(([value, label]) => { const on = state[scope][item.id] === value; return <button type="button" key={value} aria-pressed={on} disabled={readOnly} onClick={() => {
          const { [item.id]: _old, ...rest } = state[scope];
          change({ ...state, [scope]: on ? rest : { ...rest, [item.id]: value } });
        }}>{say(label, english)}</button>; })}
      </fieldset>)}</div>
      <label className={styles.assessmentNote}>{english ? "Note" : "Ghi chú"}<textarea rows={3} maxLength={500} readOnly={readOnly} value={state.notes[scope]} onChange={event => change({ ...state, notes: { ...state.notes, [scope]: event.target.value.slice(0, 500) } }, true)} /></label>
    </div>
  </dialog>;
}
