import { PerioOverview, toothOrder } from "./PerioOverview";
import { useRef, useState } from "react";
import type { OdontogramEntry as Entry } from "./data-model";
import { hasFork } from "./anatomy";
import { add, markEntry, markId, remove } from "./chart";
import { displayNumber, type Notation } from "./notation";
import styles from "./odontogram.module.css";

export const sites = ["MB","B","DB","ML","L","DL"] as const;
type Values = Record<string,string>;
const depth = Array.from({length:21},(_,i)=>String(i));
const margin = Array.from({length:36},(_,i)=>String(i-15));
const grades = ["0","1","2","3"];
const flags = ["bop","plaque","pus"] as const;
const measures = ["pd","gm","cal",...flags] as const;
const labels = {
  pd:["Độ sâu túi","Probing depth"],gm:["Bờ nướu","Gingival margin"],cal:["Mất bám dính","Attachment level"],
  bop:["Chảy máu","Bleeding"],plaque:["Mảng bám","Plaque"],pus:["Mủ","Suppuration"],
  mobility:["Lung lay","Mobility"],furcation:["Chẽ chân răng","Furcation"],
} as const;
function values(entry?:Entry):Values {
  return Object.fromEntries(Object.entries(entry?.attributes ?? {}).map(([key,v])=>[key,String(v)]));
}
export function measurement(data:Values,site:string,key:string) {
  if(key!=="cal") return data[site+"."+key] ?? "";
  const pd=data[site+".pd"],gm=data[site+".gm"];
  return pd && gm ? String(Number(pd)+Number(gm)) : "";
}
export function setMetric(entries:Entry[],tooth:string,key:string,value:string):Entry[] {
  const id="perio:"+tooth;
  const attributes=values(entries.find(e=>e.id===id));
  if(value==="") delete attributes[key]; else attributes[key]=value;
  const next=entries.filter(e=>e.id!==id);
  if(Object.keys(attributes).length) next.push({
    id,conceptId:"periodontal",kind:"condition",status:"observed",
    target:{scope:"tooth",teeth:[tooth],dentition:Number(tooth)>50?"primary":"adult"},attributes,
  });
  return next;
}
/** Mobility and furcation are marks on the tooth itself; only an explicit zero is kept with the measurements. */
export function toothGrade(entries:Entry[],tooth:string,key:"mobility"|"furcation"):string {
  return String(entries.find(e=>e.id===markId(tooth,key))?.attributes?.grade ?? values(entries.find(e=>e.id==="perio:"+tooth))[key] ?? "");
}
export function setToothGrade(entries:Entry[],tooth:string,key:"mobility"|"furcation",value:string):Entry[] {
  const rest=setMetric(remove(entries,markId(tooth,key)),tooth,key,value==="0"?"0":"");
  return value && value!=="0"?add(rest,markEntry(tooth,key,undefined,{grade:value})):rest;
}
function score(value:string) {return value==="1"?"+":value==="0"?"−":"·";}
function Legend({en}:{en:boolean}) {
  return <div className={styles.perioLegend}>
    <span>{en?"PD · depth (mm)":"PD · độ sâu (mm)"}</span>
    <span>{en?"GM · margin from CEJ (+ recession, − coronal)":"GM · bờ nướu so với CEJ (+ tụt, − về phía thân)"}</span>
    <span>CAL = PD + GM (mm)</span>
    <span>{en?"· unrecorded / + yes / − no":"· chưa ghi / + có / − không"}</span>
  </div>;
}
export function PeriodontalReport({entries,en,prior=[]}:{entries:Entry[];en:boolean;prior?:Entry[]}) {
  const rows=entries.filter(e=>e.conceptId==="periodontal");
  const old=prior.filter(e=>e.conceptId==="periodontal");
  const recorded=new Set([...rows,...old].map(e=>e.target.teeth[0]!));
  const teeth=toothOrder.filter(t=>recorded.has(t));
  if(!teeth.length) return null;
  return <section className={styles.perioReport} data-perio-report="">
    <strong>{en?"Periodontal chart":"Biểu đồ nha chu"} · FDI</strong>
    <Legend en={en}/>
    {rows.length>0 && <PerioOverview rows={rows} en={en} teeth={rows.map(r=>r.target.teeth[0]!)} notation="FDI"/>}
    {old.length>0 && <p>{en?"Previous → selected":"Bản trước → bản đang xem"}</p>}
    {teeth.map(tooth=>{
      const data=values(rows.find(e=>e.target.teeth[0]===tooth));
      const prev=values(old.find(e=>e.target.teeth[0]===tooth));
      function pair(a:string,b:string) {
        return old.length && a!==b?(a||"·")+"→"+(b||"·"):b||"·";
      }
      return <div key={tooth} className={styles.perioBlock}>
        <strong>FDI {tooth}</strong>
        {(["mobility","furcation"] as const).map(k=><span key={k}> · {labels[k][+en]} {pair(toothGrade(prior,tooth,k),toothGrade(entries,tooth,k))}</span>)}
        <table>
          <thead><tr><th>mm</th>{sites.map(site=><th key={site}>{site}</th>)}</tr></thead>
          <tbody>{measures.map(k=><tr key={k}>
            <th scope="row">{k==="plaque"||k==="pus"?labels[k][+en]:k.toUpperCase()}</th>
            {sites.map(site=>{
              const isFlag=k==="bop"||k==="plaque"||k==="pus";
              const fmt=(v:Values)=>isFlag?score(measurement(v,site,k)):measurement(v,site,k);
              return <td key={site}>{pair(fmt(prev),fmt(data))}</td>;
            })}
          </tr>)}</tbody>
        </table>
      </div>;
    })}
  </section>;
}

type Props={entries:Entry[];teeth:string[];start?:string|undefined;en:boolean;readOnly:boolean;notation:Notation;change:(entries:Entry[])=>void};
export function Perio({entries,teeth,start,en,readOnly,notation,change}:Props) {
  const rows=entries.filter(e=>e.conceptId==="periodontal" && teeth.includes(e.target.teeth[0]!));
  const picker=useRef<HTMLSelectElement>(null);
  const [overview,toggle]=useState(false);
  const [current,pick]=useState(start ?? rows[0]?.target.teeth[0] ?? "");
  const tooth=teeth.includes(current)?current:teeth[0];
  if(!tooth) return <p>{en?"No natural teeth available":"Không còn răng tự nhiên để ghi"}</p>;
  const data=values(rows.find(e=>e.id==="perio:"+tooth));
  const at=teeth.indexOf(tooth);
  const label=(t:string)=>displayNumber(t,notation)+(notation==="FDI"?"":" · FDI "+t);
  function input(key:string,name:string,options:string[]) {
    return <select data-metric={key} aria-label={name} value={data[key]??""} disabled={readOnly}
      onChange={e=>change(setMetric(entries,tooth!,key,e.target.value))}>
      <option value="">·</option>
      {options.map(v=><option key={v} value={v}>{v}</option>)}
    </select>;
  }
  return <section className={styles.perio} aria-label={en?"Periodontal chart":"Biểu đồ nha chu"}>
    <div className={styles.perioNav}>
      <button type="button" className={styles.overviewToggle} aria-expanded={overview}
        onClick={()=>toggle(!overview)}>{en?"Full mouth":"Toàn hàm"}</button>
      <button type="button" aria-label={en?"Previous tooth":"Răng trước"} disabled={at===0} onClick={()=>pick(teeth[at-1]!)}>‹</button>
      <select ref={picker} name="perioTooth" aria-label={en?"Tooth":"Răng"} value={tooth} onChange={e=>pick(e.target.value)}>
        {teeth.map(t=><option key={t} value={t}>{notation} {label(t)}{rows.some(r=>r.target.teeth[0]===t)?" ✓":""}</option>)}
      </select>
      <button type="button" aria-label={en?"Next tooth":"Răng sau"} disabled={at===teeth.length-1} onClick={()=>pick(teeth[at+1]!)}>›</button>
      {(["mobility","furcation"] as const).map(k=><label key={k}>{labels[k][+en]}
        <select data-metric={k} aria-label={labels[k][+en]} value={toothGrade(entries,tooth,k)} disabled={readOnly || (k==="furcation" && !hasFork(tooth))}
          onChange={e=>change(setToothGrade(entries,tooth,k,e.target.value))}><option value="">·</option>{grades.map(v=><option key={v} value={v}>{v}</option>)}</select></label>)}
    </div>
    {overview && <PerioOverview en={en} rows={rows} teeth={teeth} notation={notation} active={tooth}
      pick={t=>{pick(t);toggle(false);picker.current?.focus();}}/>}
    <div className={styles.perioGrid}>
      {[sites.slice(0,3),sites.slice(3)].map((side,i)=><table key={i}>
        <thead><tr><th>{i===0?(en?"Buccal":"Ngoài"):(en?"Oral":"Trong")}</th>
          {side.map(site=><th key={site}>{site}</th>)}</tr></thead>
        <tbody>{measures.map(k=><tr key={k}>
          <th scope="row" title={labels[k][+en]}>{["pd","gm","cal"].includes(k)?k.toUpperCase():labels[k][+en]}</th>
          {side.map(site=>{
            const key=site+"."+k, value=measurement(data,site,k);
            const name=site+" "+labels[k][+en];
            return <td key={site}>
              {k==="pd"||k==="gm"?input(key,name,k==="pd"?depth:margin):
                k==="cal"?<output data-metric={key} aria-label={name}>{value||"·"}</output>:
                <button type="button" aria-label={name} data-metric={key} data-value={value}
                  aria-pressed={value===""?"mixed":value==="1"} disabled={readOnly}
                  onClick={()=>change(setMetric(entries,tooth,key,value===""?"1":value==="1"?"0":""))}>{score(value)}</button>}
            </td>;
          })}
        </tr>)}</tbody>
      </table>)}
    </div>
    <Legend en={en}/>
    <div className={styles.perioPlot}>
      {sites.map(site=>{
        const pd=measurement(data,site,"pd");
        return <div key={site}>
          <span>{pd!==""?pd+" mm":"·"}</span>
          <svg viewBox="0 0 42 62" height="62" width="42" aria-hidden="true">
            {[0,15,30,45,60].map(y=><path key={y} d={"M0 "+(y+1)+"h42"} stroke="var(--od-line)"/>)}
            {pd!=="" && <rect x="9" y={61-Number(pd)*3} width="24" height={Number(pd)*3} rx="2" fill="var(--od-done)"/>}
          </svg>
          <strong>{site}</strong>
        </div>;
      })}
    </div>
    {rows.length>0 && <details><summary>{en?"Recorded teeth":"Răng đã ghi"} ({rows.length})</summary>
      <PeriodontalReport entries={entries} en={en}/>
    </details>}
  </section>;
}
