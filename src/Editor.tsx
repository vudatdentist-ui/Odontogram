import { ClipboardList, Redo2, Trash2, Undo2, X } from "lucide-react";
import { useId, useMemo, useRef, useState, type FocusEvent, type ReactNode } from "react";
import { allTeeth, anatomy, arches, isPrimary, isTooth, isUpper, view } from "./anatomy";
import { Assessment, assessmentCount, assessmentSummary } from "./Assessment";
import { bridge as bridgeFinding, brushes, faceById, facesGone, findingById, findings, groups, isTreatment, isWork, say, toothName, type Choice, type Finding } from "./catalog";
import { add, bridgeEntry, conceptOf, describe, describeTooth, faceEntry, faceId, faceName, looks, markEntry, markId, nothing, readChart, regionName, remove, span, touching, type Look, type Mark } from "./chart";
import type { GeneralAssessmentScope, OdontogramData, OdontogramDataInput, OdontogramDentition, OdontogramEntry as Entry, OdontogramRegion, OdontogramSurface } from "./data-model";
import { displayNumber, notations, type Notation } from "./notation";
import { Perio } from "./Perio";
import { FaceMap } from "./FaceMap";
import { facePaint } from "./paint";
import { isFlat, ToothArt } from "./ToothArt";
import styles from "./odontogram.module.css";

export type EditorProps = {
  english?: boolean;
  /** Which teeth to show first. Left out: the permanent ones, and both sets once a milk tooth has a finding. */
  initialDentition?: OdontogramDentition | "mixed" | undefined;
  defaultNotation?: Notation;
  hideResetAction?: boolean;
  actions?: ((value: OdontogramData, dentition: OdontogramDentition | "mixed") => ReactNode) | undefined;
  beforeToolbar?: ReactNode;
  chartFooter?: ReactNode;
  defaultSelectedTeeth?: string[];
  defaultValue?: OdontogramDataInput | undefined;
  onChange?: ((data: OdontogramData) => void) | undefined;
  onSelectionChange?: ((teeth: string[]) => void) | undefined;
  readOnly?: boolean;
  selectedTeeth?: string[];
};

/** Each symbol is shown by the same drawing as on the chart: a tooth, and the window on it that says it best. */
const pictures: Record<string, [tooth: string, from: number]> = {
  caries: ["16", -6], pulpitis: ["11", -16], periapical: ["11", -57], fracture: ["11", 1], hypoplasia: ["11", 2], discolored: ["11", 1], calculus: ["16", -16], periodontitis: ["16", -24], recession: ["16", -28], boneLoss: ["16", -42],
  mobility: ["16", -10], furcation: ["16", -28], missing: ["16", -30], erupting: ["16", -30], unerupted: ["16", -50], impacted: ["16", -52], remnant: ["16", -30], displaced: ["16", -8], supernumerary: ["16", -58], rootCanal: ["11", -26], post: ["11", -26],
  apicoectomy: ["11", -52], inlay: ["16", -10], onlay: ["16", -10], overlay: ["16", -10], endocrown: ["16", -10], crown: ["16", -10], implant: ["16", -42], denture: ["16", -16], bracket: ["16", -8], extraction: ["16", -8], bridge: ["16", -10],
};
function pictureOf(id: string, planned: boolean): { tooth: string; look: Look; part: [number, number] } {
  const [tooth, from] = pictures[id] ?? ["16", -10], attributes: NonNullable<Entry["attributes"]> = ["recession", "boneLoss", "mobility", "furcation"].includes(id) ? { grade: "2" } : {};
  const arch = arches.adult.upper, at = arch.indexOf(tooth as never);
  const entries = id === "bridge" ? [bridgeEntry([arch[at - 1]!, tooth, arch[at + 1]!], {}, planned), markEntry(tooth, "missing")] : id === "denture" ? [markEntry(tooth, "missing"), markEntry(tooth, id, undefined, {}, planned)] : [markEntry(tooth, id, undefined, attributes, planned)];
  return { tooth, look: looks(entries).get(tooth)!, part: [from, anatomy(tooth).width] };
}

/** The symbols of a group; a bridge stands with the crowns. */
const symbolsOf = (group: Finding["group"]) => findings.filter(item => item.group === group).flatMap(item => item.id === "post" ? [bridgeFinding as Finding, item] : [item]);
const inUse = (entries: readonly Entry[]) => entries.some(entry => entry.target.teeth.some(isPrimary));

export function Editor({
  english = false, initialDentition, defaultNotation = "FDI", hideResetAction = true, actions, beforeToolbar, chartFooter, defaultSelectedTeeth, defaultValue, onChange, onSelectionChange, readOnly = false, selectedTeeth: controlled,
}: EditorProps) {
  const t = (vi: string, en: string) => english ? en : vi;
  const [chart, setChart] = useState(() => readChart(defaultValue));
  const [past, setPast] = useState<OdontogramData[]>([]), [future, setFuture] = useState<OdontogramData[]>([]);
  const [dentition, setDentition] = useState<OdontogramDentition | "mixed">(initialDentition ?? (inUse(chart.entries) ? "mixed" : "adult"));
  const [notation, setNotation] = useState(defaultNotation);
  const [own, setOwn] = useState(() => (defaultSelectedTeeth ?? []).filter(isTooth));
  const [region, setRegion] = useState<OdontogramRegion | null>(null);
  const [brush, setBrush] = useState<{ id: string; attributes: Record<string, string> }>({ id: "caries", attributes: {} });
  const [planned, setPlanned] = useState(false);
  /** A symbol picked up with no tooth selected: every tooth pressed next receives it. */
  const [held, setHeld] = useState<string | null>(null);
  const [assessing, setAssessing] = useState<GeneralAssessmentScope | null>(null);
  const [perio, setPerio] = useState(false);
  const [group, setGroup] = useState<Finding["group"]>("disease");
  const typing = useRef(false);

  const { entries, generalAssessment } = chart, all = useMemo(() => looks(entries), [entries]);
  const shown = useMemo(() => allTeeth.filter(tooth => dentition === "mixed" || isPrimary(tooth) === (dentition === "primary")), [dentition]);
  const selected = [...new Set(controlled ?? own)].filter(tooth => shown.includes(tooth)), single = selected.length === 1 ? selected[0]! : null;
  const label = (tooth: string) => displayNumber(tooth, notation);

  const select = (teeth: string[]) => { if (!controlled) setOwn(teeth); if (!teeth.length) setRegion(null); onSelectionChange?.(teeth); };
  const commit = (next: OdontogramData, continues = false) => {
    if (readOnly) return;
    if (!continues) { setPast([...past.slice(-49), chart]); setFuture([]); }
    setChart(next);
    onChange?.(next);
  };
  const write = (next: Entry[]) => { typing.current = false; commit({ ...chart, entries: next }); };
  const travel = (from: OdontogramData[], to: OdontogramData[], keepFrom: typeof setPast, keepTo: typeof setPast) => {
    const next = from.at(-1);
    if (!next || readOnly) return;
    keepFrom(from.slice(0, -1)); keepTo([...to, chart]);
    setChart(next);
    onChange?.(next);
  };
  const undo = () => travel(past, future, setPast, setFuture), redo = () => travel(future, past, setFuture, setPast);

  /** Pressing with the same symbol again takes it off. */
  const paint = (tooth: string, surface: OdontogramSurface) => {
    if (readOnly) return;
    const fresh = faceEntry(tooth, surface, brush.id, brush.attributes, planned), old = entries.find(entry => entry.id === fresh.id);
    if (!selected.includes(tooth)) select([tooth]);
    const same = old && old.status === fresh.status && JSON.stringify(Object.entries(old.attributes ?? {}).sort()) === JSON.stringify(Object.entries(fresh.attributes ?? {}).sort());
    write(same ? remove(entries, fresh.id) : add(entries, fresh));
  };
  const mark = (id: string, teeth: readonly string[], where: OdontogramRegion | null = region) => {
    if (readOnly || !teeth.length) return;
    if (id === "bridge") {
      const run = span(teeth), old = run && entries.find(entry => entry.id === bridgeEntry(run).id);
      if (run) write(old && (old.status === "planned") === planned ? remove(entries, old.id) : add(entries, bridgeEntry(run, old?.attributes, planned)));
      return;
    }
    const finding = findingById(id)!, able = teeth.filter(tooth => finding.fits?.(tooth) ?? true), later = planned && isTreatment(id);
    const done = (tooth: string) => entries.find(entry => entry.id === markId(tooth, id) && (!isTreatment(id) || (entry.status === "planned") === later) && (!finding.regions || !where || entry.target.region === where));
    if (able.every(done)) { write(remove(entries, ...able.map(tooth => markId(tooth, id)))); return; }
    const measured = (id === "missing" || (id === "implant" && !later)) && touching(entries, able).some(entry => conceptOf(entry).type === "perio");
    if (measured && !window.confirm(t("Xóa số đo nha chu trên các răng bị ảnh hưởng?", "Remove periodontal measurements for the affected teeth?"))) return;
    write(add(entries, ...able.filter(tooth => !done(tooth)).map(tooth => {
      const { markerId: _id, replace: _replace, ...kept } = entries.find(entry => entry.id === markId(tooth, id))?.attributes ?? {};
      return markEntry(tooth, id, where ?? undefined, kept, later);
    })));
  };
  const press = (tooth: string, where: OdontogramRegion | null = null) => {
    if (held) { mark(held, [tooth], where); return; }
    if (where && single === tooth && region !== where) { setRegion(where); return; }
    const next = selected.includes(tooth) ? selected.filter(other => other !== tooth) : [...selected, tooth];
    setRegion(next.includes(tooth) ? where : null);
    select(next);
  };
  const pick = (id: string) => { if (selected.length) mark(id, selected); else if (id !== "bridge") setHeld(held === id ? null : id); };
  const change = (rows: readonly Entry[], edit: (entry: Entry) => Entry) => write(entries.map(entry => rows.includes(entry) ? edit(entry) : entry));
  const clear = () => {
    const mine = touching(entries, selected), cut = mine.filter(entry => entry.target.scope === "span").length;
    if (window.confirm(t(`Xóa mọi trạng thái của ${selected.length} răng đang chọn?${cut ? ` ${cut} cầu răng liên quan cũng sẽ bị xóa.` : ""}`, "Clear all findings of the selected teeth and their bridges?"))) write(remove(entries, ...mine.map(entry => entry.id)));
  };
  const reset = () => { if (window.confirm(t("Xóa đánh dấu trên bộ răng đang mở và đánh giá tổng quát?", "Clear the displayed teeth and the general assessment?"))) { commit({ ...readChart(), entries: entries.filter(entry => !entry.target.teeth.some(tooth => shown.includes(tooth))) }); select([]); } };

  const visible = touching(entries, shown), types = visible.map(entry => conceptOf(entry).type), measured = types.filter(type => type === "perio").length;
  const stats: [number, string][] = [[new Set(visible.flatMap(entry => entry.target.teeth)).size, t("răng", "teeth")], [types.filter(type => type === "face").length, t("mặt", "surfaces")], [types.filter(type => type === "mark" || type === "region").length, t("dấu", "markers")], [types.filter(type => type === "bridge").length, t("cầu", "bridges")]];
  const faceLabel = (tooth: string) => (surface: OdontogramSurface, found?: Mark) => `${t("Răng", "Tooth")} ${tooth}, ${faceName(surface, english).toLowerCase()}, ${found ? describe(found.entry, english) : t("chưa ghi", "nothing recorded")}`;
  const summary = assessmentSummary(generalAssessment, "both", english);

  const row = (teeth: readonly string[], jaw: "upper" | "lower", bare = false) => {
    const upper = jaw === "upper";
    return <div className={`${styles.arch} ${upper ? "" : styles.lowerArch}`} data-bare={bare || undefined} style={{ gridTemplateColumns: `minmax(0, 1fr) ${teeth.map(tooth => `calc(var(--od-unit) * ${anatomy(tooth).width})`).join(" ")} minmax(0, 1fr)` }} key={teeth[0]}>
      {!bare && <Ridge upper={upper} flat={isFlat(all.get(teeth[0]!))} />}
      {teeth.map((tooth, i) => {
        const look = all.get(tooth) ?? nothing, on = selected.includes(tooth), words = describeTooth(entries, tooth, english);
        return <div key={tooth} className={`${styles.toothCell} ${on ? styles.toothSelected : ""} ${i === teeth.length / 2 - 1 ? styles.beforeMidline : ""}`} title={words.length ? `${label(tooth)}: ${words.join("; ")}` : undefined}>
          <div className={styles.toothIllustration}><ToothArt tooth={tooth} look={look} gaps={[isFlat(all.get(teeth[i - 1] ?? "")), isFlat(all.get(teeth[i + 1] ?? ""))]} bed={!bare} region={single === tooth ? region : null} onRegion={where => press(tooth, where)} regionLabel={where => `${regionName(where, english)} ${label(tooth)}`} /></div>
          <button type="button" className={styles.toothNumber} data-fdi={tooth} onFocus={reveal} aria-pressed={on} aria-label={`${t("Chọn răng", "Select tooth")} ${label(tooth)}`} onClick={() => press(tooth)}>{label(tooth)}{words.length > 0 && entriesWatched(entries, tooth) && <i aria-hidden="true" />}</button>
          <FaceMap className={styles.surfaceMap} tooth={tooth} look={look} disabled={readOnly} label={faceLabel(tooth)} onFace={surface => paint(tooth, surface)} onClear={surface => write(remove(entries, faceId(tooth, surface)))} />
        </div>;
      })}
      {!bare && <Ridge upper={upper} flat={isFlat(all.get(teeth.at(-1)!))} />}
    </div>;
  };
  const jawLabel = (jaw: "upper" | "lower") => <div className={styles.archLabel} data-jaw={jaw}>
    <span>{t("Phải bệnh nhân", "Patient right")}</span>
    <button type="button" onClick={() => setAssessing(jaw)}>{jaw === "upper" ? t("Hàm trên", "Upper") : t("Hàm dưới", "Lower")}<strong>{assessmentSummary(generalAssessment, jaw, english).join(" · ")}</strong></button>
    <span>{t("Trái bệnh nhân", "Patient left")}</span>
  </div>;
  const sets = (jaw: "upper" | "lower") => dentition === "mixed" ? (jaw === "upper" ? [row(arches.adult.upper, jaw), row(arches.primary.upper, jaw, true)] : [row(arches.primary.lower, jaw, true), row(arches.adult.lower, jaw)]) : row(arches[dentition][jaw], jaw);

  const timing = <div className={styles.segmented} role="group" aria-label={t("Tình trạng điều trị", "Treatment status")}>
    <button type="button" aria-pressed={!planned} onClick={() => setPlanned(false)}>{t("Đã có", "Existing")}</button><button type="button" data-plan="" aria-pressed={planned} onClick={() => setPlanned(true)}>{t("Cần làm", "Planned")}</button>
  </div>;
  const choose = (item: Choice, value: string, set: (value: string) => void, of: string) => <select key={item.key} name={item.key} aria-label={`${say(item.label, english)} · ${of}`} value={value} onChange={event => set(event.target.value)}>
    <option value="">{say(item.label, english)}</option>{item.values.map(([id, vi, en]) => <option key={id} value={id}>{english ? en : vi}</option>)}
  </select>;

  return <div className={styles.root} data-odontogram="" data-notation={notation} lang={english ? "en" : "vi"} onKeyDown={event => { if (event.key === "Escape" && held) { event.stopPropagation(); setHeld(null); } }}>
    {beforeToolbar}
    <div className={styles.toolbar} role="toolbar" aria-label={t("Điều khiển sơ đồ", "Chart controls")}>
      <div className={styles.segmented} role="group" aria-label={t("Loại bộ răng", "Dentition")}>{([["adult", t("Răng vĩnh viễn", "Permanent")], ["primary", t("Răng sữa", "Primary")], ["mixed", t("Hỗn hợp", "Mixed")]] as const).map(([id, name]) => <button type="button" key={id} aria-pressed={dentition === id} onClick={() => { if (dentition !== id) { setDentition(id); select([]); } }}>{name}</button>)}</div>
      <select aria-label={t("Hệ đánh số", "Numbering")} value={notation} onChange={event => setNotation(event.target.value as Notation)}>{notations.map(name => <option key={name}>{name}</option>)}</select>
      {!readOnly && <span className={styles.steps}><button type="button" className={styles.iconButton} disabled={!past.length} aria-label={t("Hoàn tác", "Undo")} title={t("Hoàn tác", "Undo")} onClick={undo}><Undo2 size={18} /></button>
        <button type="button" className={styles.iconButton} disabled={!future.length} aria-label={t("Làm lại", "Redo")} title={t("Làm lại", "Redo")} onClick={redo}><Redo2 size={18} /></button>
        {!hideResetAction && <button type="button" className={styles.iconButton} aria-label={t("Xóa bộ răng đang mở", "Clear these teeth")} onClick={reset}><Trash2 size={18} /></button>}</span>}
      <button type="button" onClick={() => setAssessing("both")}><ClipboardList size={16} aria-hidden="true" />{t("Đánh giá tổng quát", "General assessment")}{assessmentCount(generalAssessment) > 0 && <strong aria-hidden="true">{assessmentCount(generalAssessment)}</strong>}</button>
      <button type="button" aria-pressed={perio} onClick={() => { setHeld(null); setPerio(!perio); }}>{perio ? t("Về sơ đồ răng", "Back to teeth") : t("Nha chu", "Periodontal")}{measured > 0 && <strong aria-hidden="true">{measured}</strong>}</button>
      <div className={styles.toolbarStats}>{stats.map(([count, name]) => <span key={name}><strong>{count}</strong> {name}</span>)}</div>
    </div>
    {assessing && <Assessment state={generalAssessment} scope={assessing} english={english} readOnly={readOnly} open={setAssessing} close={() => { typing.current = false; setAssessing(null); }}
      change={(next, typed = false) => { commit({ ...chart, generalAssessment: next }, typed && typing.current); typing.current = typed; }} />}

    {perio ? <Perio en={english} notation={notation} start={single ?? undefined} entries={entries} readOnly={readOnly} change={write}
      teeth={shown.filter(tooth => !["missing", "implant"].some(id => all.get(tooth)?.marks[id]?.look === "bad" || all.get(tooth)?.marks[id]?.look === "done"))} /> : <>
      {!readOnly && <div className={styles.brushes} role="group" aria-label={t("Tô mặt răng", "Mark a surface")}>
        {brushes.map(item => { const paintOf = facePaint({ id: item.id, look: isWork(item.id) ? (planned ? "plan" : "done") : "bad", entry: faceEntry("16", "O", item.id, {}, planned) });
          return <button type="button" key={item.id} data-condition={item.id} aria-pressed={brush.id === item.id} onClick={() => setBrush({ id: item.id, attributes: {} })}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" {...paintOf} strokeWidth="2.4" /></svg>{say(item.label, english)}</button>; })}
        {brushes.find(item => item.id === brush.id)?.choices?.map(item => choose(item, brush.attributes[item.key] ?? "", value => setBrush({ ...brush, attributes: omit({ ...brush.attributes, [item.key]: value }) }), say(faceById(brush.id)!.label, english)))}
        {isWork(brush.id) && timing}
      </div>}
      {summary.length > 0 && <button type="button" className={styles.mouthSummary} onClick={() => setAssessing("both")}><span>{t("Đánh giá tổng quát", "General assessment")}</span><strong>{summary.join(" · ")}</strong></button>}

      <div className={styles.workspace}><div className={styles.board}>
      <section className={styles.chartPanel} aria-label={t("Sơ đồ răng", "Dental chart")} data-held={held ?? undefined}>
        <div className={styles.jaws} data-dentition={dentition}>
          {jawLabel("upper")}{sets("upper")}
          <div className={styles.occlusalPlane}><span>{t("Mặt phẳng cắn", "Occlusal plane")}</span></div>
          {sets("lower")}{jawLabel("lower")}
        </div>
      </section>
      {chartFooter && <div className={styles.chartFooter}>{chartFooter}</div>}
      </div>

      <aside className={styles.inspector} aria-label={t("Răng đang chọn và ký hiệu", "Selected teeth and symbols")}><div>
        {!readOnly && !selected.length && !held && <p className={styles.hint}>{t("Bấm vào răng để ghi nhận, hoặc chọn một ký hiệu rồi bấm từng răng.", "Press a tooth to record findings, or take a symbol and press each tooth.")}</p>}
        {selected.length > 0 && <div className={styles.focus}>
          <header>
            <h3>{single ? <>{notation} {label(single)}<small>{toothName(single, english)}</small></> : t(`${selected.length} răng`, `${selected.length} teeth`)}</h3>
            <button type="button" className={styles.iconButton} aria-label={t("Bỏ chọn tất cả", "Clear selection")} title={t("Bỏ chọn tất cả", "Clear selection")} onClick={() => select([])}><X size={18} /></button>
          </header>
          {single ? <div className={styles.focusTooth}>
            <div className={styles.focusBed}><Ridge upper={isUpper(single)} flat={isFlat(all.get(single))} />
            <ToothArt tooth={single} look={all.get(single)} reachable region={region} onRegion={where => setRegion(region === where ? null : where)} regionLabel={where => `${regionName(where, english)} ${label(single)}`} />
            <Ridge upper={isUpper(single)} flat={isFlat(all.get(single))} /></div>
            <FaceMap tooth={single} look={all.get(single)} letters disabled={readOnly} label={faceLabel(single)} onFace={surface => paint(single, surface)} onClear={surface => write(remove(entries, faceId(single, surface)))} />
          </div> : <div className={styles.chips}>{selected.map(tooth => <button type="button" key={tooth} aria-label={`${t("Bỏ chọn răng", "Deselect tooth")} ${label(tooth)}`} onClick={() => press(tooth)}>{label(tooth)}</button>)}</div>}
          <Found entries={entries} selected={selected} english={english} readOnly={readOnly} choose={choose} change={change} drop={rows => write(remove(entries, ...rows.map(entry => entry.id)))} openPerio={() => setPerio(true)} />
          {!readOnly && touching(entries, selected).length > 0 && <button type="button" className={styles.clear} onClick={clear}><Trash2 size={15} aria-hidden="true" />{t("Xóa trạng thái", "Clear findings")}</button>}
        </div>}

        {!readOnly && <div className={styles.palette}>
          {held && <p role="status">{t(`Đang đặt “${say(findingById(held)!.label, false)}”. Bấm vào từng răng; bấm lại ký hiệu hoặc Esc để dừng.`, `Placing “${say(findingById(held)!.label, true)}”. Press each tooth; press the symbol again or Esc to stop.`)}</p>}
          <div className={styles.tabs} role="group" aria-label={t("Nhóm ký hiệu", "Symbol groups")}>{groups.map(([id, title]) => <button type="button" key={id} data-group={id} aria-pressed={group === id} onClick={() => setGroup(id)}>{say(title, english)}</button>)}</div>
          {groups.map(([id, title]) => <section key={id} data-open={group === id || undefined} aria-label={say(title, english)}>
            <header><h3>{say(title, english)}</h3>{(id === "treatment" || id === "prosthetic") && timing}</header>
            <div className={styles.symbols}>{symbolsOf(id).map(item => <Symbol key={item.id} finding={item} english={english} planned={planned && isTreatment(item.id)}
              held={held === item.id} teeth={selected} entries={entries} blocked={item.id === "bridge" ? !span(selected) : selected.length > 0 && !selected.some(tooth => item.fits?.(tooth) ?? true)} onPick={() => pick(item.id)} />)}</div>
          </section>)}
        </div>}
        {actions?.(chart, dentition)}
      </div></aside></div>
    </>}
  </div>;
}

/** Browsers leave a control that is already half in view where it is; a tooth in hand should be seen whole. */
const reveal = (event: FocusEvent<HTMLElement>) => event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
const omit = (attributes: Record<string, string>) => Object.fromEntries(Object.entries(attributes).filter(([, value]) => value));
const entriesWatched = (entries: readonly Entry[], tooth: string) => touching(entries, [tooth]).some(entry => entry.attributes?.followUp === "monitor");

/** Gum and bone run on to the edge of the page. */
function Ridge({ upper, flat }: { upper: boolean; flat: boolean }) {
  const gum = flat ? 1 : 9, fade = useId();
  return <svg className={styles.ridge} viewBox={`0 ${upper ? -view.rootRoom : -view.crownRoom} 10 ${view.rootRoom + view.crownRoom}`} preserveAspectRatio="none" aria-hidden="true"><g transform={upper ? undefined : "scale(1 -1)"}>
    <linearGradient id={fade} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-16.5" y2="-2.5"><stop offset="0" stopColor="var(--od-bone)" /><stop offset="1" stopColor="var(--od-gum)" /></linearGradient>
    <rect y={-view.rootRoom} width="10" height={view.rootRoom + gum} fill={`url(#${fade})`} /><rect y={gum - .6} width="10" height="1.2" fill="var(--od-gum-line)" />
  </g></svg>;
}

function Symbol({ finding, english, planned, held, teeth, entries, blocked, onPick }: { finding: Finding; english: boolean; planned: boolean; held: boolean; teeth: readonly string[]; entries: readonly Entry[]; blocked: boolean; onPick: () => void }) {
  const picture = useMemo(() => pictureOf(finding.id, planned), [finding.id, planned]);
  const having = teeth.filter(tooth => entries.some(entry => finding.id === "bridge" ? conceptOf(entry).type === "bridge" && entry.target.teeth.includes(tooth) : entry.id === markId(tooth, finding.id))).length;
  return <button type="button" className={styles.symbol} data-marker={finding.id} aria-pressed={held || (having > 0 && having === teeth.length) ? true : having > 0 ? "mixed" : false} disabled={blocked} onClick={onPick}
    title={finding.id === "bridge" && blocked ? (english ? "Select neighbouring teeth first" : "Chọn các răng liền nhau trước") : undefined}>
    <span className={styles.picture}><ToothArt {...picture} /></span>{say(finding.label, english)}
  </button>;
}

/** What is recorded on the selected teeth, one line for each finding, with its details to choose. */
function Found({ entries, selected, english, readOnly, choose, change, drop, openPerio }: {
  entries: readonly Entry[]; selected: readonly string[]; english: boolean; readOnly: boolean; openPerio: () => void;
  choose: (item: Choice, value: string, set: (value: string) => void, of: string) => ReactNode; change: (rows: readonly Entry[], edit: (entry: Entry) => Entry) => void; drop: (rows: readonly Entry[]) => void;
}) {
  const rows = new Map<string, Entry[]>();
  for (const entry of touching(entries, selected)) {
    const { type, id } = conceptOf(entry), key = [type, id, type === "face" ? entry.target.surface : type === "region" ? entry.target.region : type === "bridge" ? entry.id : ""].join(":");
    rows.set(key, [...rows.get(key) ?? [], entry]);
  }
  if (!rows.size) return <p className={styles.empty}>{english ? "Nothing recorded yet." : "Chưa ghi nhận gì."}</p>;
  const shared = (list: readonly Entry[], of: (entry: Entry) => string) => list.every(entry => of(entry) === of(list[0]!)) ? of(list[0]!) : "";
  const set = (list: readonly Entry[], key: string) => (value: string) => change(list, entry => { const { [key]: _old, ...rest } = entry.attributes ?? {}, attributes = value ? { ...rest, [key]: value } : rest; const { attributes: _all, ...bare } = entry; return Object.keys(attributes).length ? { ...bare, attributes } : bare; });
  return <ul className={styles.found}>{[...rows].map(([key, list]) => {
    const entry = list[0]!, { type, id } = conceptOf(entry), face = type === "face" || type === "region", finding = face ? faceById(id) : type === "bridge" ? bridgeFinding : findingById(id);
    const name = finding ? say(finding.label, english) : type === "perio" ? (english ? "Periodontal measurements" : "Số đo nha chu") : entry.conceptId, work = face ? isWork(id) : isTreatment(id);
    const where = type === "face" ? faceName(entry.target.surface!, english) : type === "region" ? regionName(entry.target.region!, english) : type === "bridge" ? `${entry.target.teeth[0]}–${entry.target.teeth.at(-1)}` : selected.length > 1 ? `${list.length}/${selected.length} ${english ? "teeth" : "răng"}` : "";
    const status = (one: Entry) => one.attributes?.replace ? "replace" : one.status === "planned" ? "planned" : "existing";
    return <li key={key} data-finding={id}><b>{where && <span>{where}</span>}{name}</b>
      {readOnly ? <small>{describe(entry, english).split(" · ").slice(where && type !== "mark" ? 2 : 1).join(" · ")}</small> : <>
        {finding && "regions" in finding && finding.regions && <select aria-label={`${english ? "Part" : "Vị trí"} · ${name}`} value={shared(list, one => one.target.region ?? "")} onChange={event => change(list, one => ({ ...one, target: { ...one.target, scope: "region", region: event.target.value as OdontogramRegion } }))}><option value="crown">{regionName("crown", english)}</option><option value="root">{regionName("root", english)}</option></select>}
        {finding?.choices?.map(item => choose(item, shared(list, one => String(one.attributes?.[item.key] ?? "")), set(list, item.key), name))}
        {work && <select name="status" aria-label={`${english ? "Status" : "Tình trạng"} · ${name}`} value={shared(list, status)} data-status={status(entry)} onChange={event => change(list, one => {
          const { replace: _replace, ...rest } = one.attributes ?? {}, value = event.target.value, attributes = value === "replace" ? { ...rest, replace: "true" } : rest, { attributes: _all, ...bare } = one;
          return { ...bare, status: value === "planned" ? "planned" : "existing", ...(Object.keys(attributes).length ? { attributes } : {}) };
        })}><option value="existing">{english ? "Existing" : "Đã có"}</option><option value="planned">{english ? "Planned" : "Cần làm"}</option><option value="replace">{english ? "Needs replacing" : "Cần thay"}</option></select>}
        {finding && !work && id !== "sound" && <label><input type="checkbox" name="monitor" checked={list.every(one => one.attributes?.followUp === "monitor")} onChange={event => set(list, "followUp")(event.target.checked ? "monitor" : "")} />{english ? "Monitor" : "Theo dõi"}</label>}
        {type === "perio" && <button type="button" onClick={openPerio}>{english ? "Open" : "Mở"}</button>}
        <button type="button" className={styles.iconButton} aria-label={`${english ? "Remove" : "Bỏ"} ${where ? `${where} ` : ""}${name}`} onClick={() => drop(list)}><X size={16} /></button>
      </>}
    </li>;
  })}</ul>;
}
export { facesGone };
