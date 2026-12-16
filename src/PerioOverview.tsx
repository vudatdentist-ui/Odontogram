import { useState } from "react";
import { displayNumber, type Notation } from "./clinical";
import type { OdontogramEntry as Entry } from "./data-model";
import styles from "./odontogram.module.css";

const arches = [
  ["18","17","16","15","14","13","12","11","21","22","23","24","25","26","27","28"],
  ["55","54","53","52","51","61","62","63","64","65"],
  ["85","84","83","82","81","71","72","73","74","75"],
  ["48","47","46","45","44","43","42","41","31","32","33","34","35","36","37","38"],
];
const flagCodes=["bop","plaque","pus"] as const;
const flagColors=["#af2541","#76550d","#683dae"];
const shapes=["●","■","▲"];
type Attrs=NonNullable<Entry["attributes"]>;

export function orderedSites(tooth:string,inside:boolean) {
  const side=inside?"L":"B";
  const list=["M"+side,side,"D"+side];
  return "1458".includes(tooth[0]!)?list.reverse():list;
}
export function observedRatio(rows:Entry[],metric:string) {
  let positive=0,recorded=0;
  for(const row of rows) for(const [key,v] of Object.entries(row.attributes??{})) {
    if(!key.endsWith("."+metric) || (v!=="0" && v!=="1")) continue;
    recorded++;
    if(v==="1") positive++;
  }
  return recorded?positive+"/"+recorded+" ("+Math.round(1000*positive/recorded)/10+"%)":"·";
}
function mm(attrs:Attrs,key:string) {
  const raw=attrs[key];
  if(raw===undefined || raw==="") return null;
  return Number.isFinite(Number(raw))?Number(raw):null;
}
function sample(attrs:Attrs,site:string) {
  const pd=mm(attrs,site+".pd"),gm=mm(attrs,site+".gm");
  return {site,pd,gm,cal:pd===null||gm===null?null:gm+pd};
}
type Point=ReturnType<typeof sample>;
function Plot({points,attrs,low,high}:{points:Point[];attrs:Attrs;low:number;high:number}) {
  const y=(v:number)=>6+46*(v-low)/(high-low);
  return <svg viewBox="0 0 60 84" width="60" height="84" aria-hidden="true">
    <path d={"M0 "+y(0)+"H60"} stroke="#667b86" strokeDasharray="3 2"/>
    {points.map(({site,gm,cal},i)=>{
      const x=10+20*i,prev=points[i-1];
      return <g key={site} data-site={site}>
        {gm!==null && cal!==null && <path d={"M"+x+" "+y(gm)+"V"+y(cal)} stroke="#bae0e6" strokeWidth="9"/>}
        {gm!==null && <>
          {prev && prev.gm!==null && <line x1={x-20} x2={x} y1={y(prev.gm)} y2={y(gm)} stroke="#ad3c2b" strokeWidth="2"/>}
          <circle cx={x} cy={y(gm)} r="3" fill="#ad3c2b"/>
        </>}
        {cal!==null && <>
          {prev && prev.cal!==null && <line x1={x-20} x2={x} y1={y(prev.cal)} y2={y(cal)} stroke="#135a99" strokeWidth="2"/>}
          <rect x={x-2.5} y={y(cal)-2.5} width="5" height="5" fill="#135a99"/>
        </>}
        {flagCodes.map((code,k)=>{
          const v=attrs[site+"."+code],cy=60+k*10;
          if(v!=="1" && v!=="0") return <circle key={code} cx={x} cy={cy} r="1" fill="#b5c4c7"/>;
          return <g key={code} data-indicator={code} data-positive={v}
            stroke={flagColors[k]} fill={v==="1"?flagColors[k]:"none"} strokeWidth="1.25">
            {k===0?<circle cx={x} cy={cy} r="3"/>:k===1?<rect x={x-3} y={cy-3} width="6" height="6"/>:
              <path d={"M"+x+" "+(cy-3.5)+"l3.5 6h-7z"}/>}
          </g>;
        })}
      </g>;
    })}
  </svg>;
}
type Props={en:boolean;rows:Entry[];teeth:string[];notation:Notation;active?:string;pick?:(tooth:string)=>void};
export function PerioOverview({en,rows,teeth,notation,active,pick}:Props) {
  const [inside,setInside]=useState(false);
  const labels=en?["Bleeding","Plaque","Suppuration"]:["Chảy máu","Mảng bám","Mủ"];
  const map=new Map(rows.filter(e=>e.target.teeth.length===1).map(e=>[e.target.teeth[0],e.attributes??{}]));
  const available=new Set(teeth);
  const values=[-2,8];
  for(const [key,attrs] of map) for(const side of [false,true]) for(const s of orderedSites(key!,side)) {
    const {gm,cal}=sample(attrs,s);
    if(gm!==null) values.push(gm);
    if(cal!==null) values.push(cal);
  }
  const low=Math.min(...values),high=Math.max(...values);
  const sideName=(oral:boolean)=>oral?(en?"Oral":"Trong"):(en?"Buccal":"Ngoài");
  return <div className={styles.overview} data-overview="">
    <div className={styles.perioLegend}>
      {flagCodes.map((code,i)=><strong key={code}>
        <span className={styles.indicator}>{shapes[i]}</span> {labels[i]} {observedRatio(rows,code)}
      </strong>)}
    </div>
    <div className={styles.perioLegend}>
      <span>{en?"Solid = present · outline = absent · dot = unrecorded":"Đặc = có · rỗng = không · chấm nhỏ = chưa ghi"}</span>
      <span>┄ CEJ</span><b>● GM</b><b>■ CAL</b><span>{low} … {high} mm</span>
    </div>
    {pick && <div className={styles.switchSide}>{[false,true].map(side=><button key={String(side)} type="button"
      aria-pressed={inside===side} onClick={()=>setInside(side)}>{sideName(side)}</button>)}</div>}
    {(pick?[inside]:[false,true]).map(side=><div key={String(side)}>
      {arches.map((arch,idx)=>{
        if(!arch.some(t=>available.has(t))) return null;
        const jaw=idx<2?(en?"Upper":"Hàm trên"):(en?"Lower":"Hàm dưới");
        return <section key={idx} className={styles.perioArch}>
          <header>{jaw} · {arch.length===10?(en?"Primary":"Răng sữa"):(en?"Permanent":"Vĩnh viễn")} · {sideName(side)} · PD (mm)</header>
          <div className={styles.quadrants}>
            {[arch.slice(0,arch.length/2),arch.slice(arch.length/2)].map((group,j)=>
              <div key={j} className={styles.quadrant} data-size={group.length}>
                {group.map(t=>{
                  const attrs=map.get(t)??{},sites=orderedSites(t,side);
                  const points=sites.map(s=>sample(attrs,s));
                  const title="FDI "+t+" · "+points.map(p=>p.site+" "+(p.pd??"·")).join(" / ");
                  const cell=<>
                    <strong>{displayNumber(t,notation)}</strong>
                    <Plot points={points} attrs={attrs} low={low} high={high}/>
                    <span>{points.map(p=><span key={p.site}>{p.pd??"·"}</span>)}</span>
                  </>;
                  if(!available.has(t)) return <div className={styles.unavailable} key={t}>{displayNumber(t,notation)}</div>;
                  return pick?<button key={t} type="button" aria-label={title} title={title} data-perio-fdi={t} aria-pressed={active===t}
                    onClick={()=>pick(t)}>{cell}</button>:<div key={t}>{cell}</div>;
                })}
              </div>)}
          </div>
        </section>;
      })}
    </div>)}
  </div>;
}
