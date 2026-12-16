import { createContext } from "react";
import type { OdontogramData } from "./data-model";
import styles from "./odontogram.module.css";

export type Notation = "FDI"|"Universal"|"Palmer";
export const notations:Notation[] = ["FDI","Universal","Palmer"];
export function displayNumber(fdi:string,notation:Notation) {
  if(notation==="FDI" || !/^([1-4][1-8]|[5-8][1-5])$/.test(fdi)) return fdi;
  const n=Number(fdi),q=Math.floor(n/10),pos=n%10;
  const primary=q>4, side=(q-1)%4;
  if(notation==="Universal") {
    const width=primary?5:8;
    const index=side*width+(side%2===0 ? width-pos : pos-1);
    return primary ? String.fromCharCode(65+index) : String(index+1);
  }
  const label=primary ? String.fromCharCode(64+pos) : String(pos);
  return [label+"┘","└"+label,"┌"+label,label+"┐"][side] ?? fdi;
}

export const materials = {
  composite:["Composite","Composite"], gic:["Glass ionomer","Glass ionomer"],
  amalgam:["Amalgam","Amalgam"], ceramic:["Sứ","Ceramic"], gold:["Vàng","Gold"],
  metal:["Kim loại","Metal"], temporary:["Vật liệu tạm","Temporary"],
} as const;
export type Detail = {icdas?:string; material?:string; followUp?:"monitor"};
export type Details = Record<string,Detail>;
export const Display = createContext<{notation:Notation;details:Details;assetBaseUrl:string;pendingFace?:string}>({
  notation:"FDI", details:{}, assetBaseUrl:"/odontogram-assets",
});
export function surfaceDetails(input?:OdontogramData):Details {
  const map:Details={};
  for(const row of Array.isArray(input?.entries)?input.entries:[]) {
    if(!Array.isArray(row?.target?.teeth)) continue;
    const {surface,teeth,scope}=row.target;
    if(scope!=="surface" || !surface || !teeth[0]) continue;
    const attrs=row.attributes ?? {};
    const d:Detail={};
    if(row.conceptId==="caries" && /^[1-6]$/.test(String(attrs.icdas))) d.icdas=String(attrs.icdas);
    if(["restoration","inlay-onlay","veneer"].includes(row.conceptId) && typeof attrs.material==="string" &&
        Object.hasOwn(materials,attrs.material)) d.material=attrs.material;
    if(attrs.followUp==="monitor") d.followUp="monitor";
    if(Object.keys(d).length) map[teeth[0]+"."+surface]=d;
  }
  return map;
}
export function describeDetail(d:Detail|undefined,en:boolean) {
  if(!d) return "";
  const mat=d.material && materials[d.material as keyof typeof materials];
  return [d.icdas && "ICDAS "+d.icdas,mat && mat[en?1:0],d.followUp && (en?"Monitor":"Theo dõi")].filter(Boolean).join(" · ");
}
export function BrushDetails({condition,detail,set,english:en}:{condition:string;detail:Detail;set:(d:Detail)=>void;english:boolean}) {
  const restorative=["existing","inlayOnlay","veneer"].includes(condition);
  return <div className={styles.brushDetail}>
    {condition==="caries" && <label>ICDAS
      <select aria-label="ICDAS" value={detail.icdas ?? ""} onChange={e=>{
        const next={...detail};
        if(e.target.value) next.icdas=e.target.value; else delete next.icdas;
        set(next);
      }}>
        <option value="">{en?"Unscored":"Chưa chấm"}</option>
        {[1,2,3,4,5,6].map(n=><option key={n} value={n}>{n}</option>)}
      </select>
    </label>}
    {restorative && <label>{en?"Material":"Vật liệu"}
      <select name="restorativeMaterial" value={detail.material ?? ""} onChange={e=>{
        const next={...detail};
        if(e.target.value) next.material=e.target.value; else delete next.material;
        set(next);
      }}>
        <option value="">{en?"Unspecified":"Chưa xác định"}</option>
        {Object.entries(materials).map(([key,label])=><option key={key} value={key}>{label[en?1:0]}</option>)}
      </select>
    </label>}
    <label><input type="checkbox" name="monitorSurface" checked={!!detail.followUp}
      onChange={e=>{
        const next={...detail};
        if(e.target.checked) next.followUp="monitor"; else delete next.followUp;
        set(next);
      }}/>{en?"Monitor":"Theo dõi"}</label>
  </div>;
}

// Each mark has its own silhouette. Neither a color printer nor a color key is required.
const signs:Record<string,string>={
  caries:"M12 3a9 9 0 1 0 .01 0Z", existing:"M5 5H19V19H5Z",
  inlayOnlay:"M12 2L22 12L12 22L2 12Z", wear:"M2 6L8 12L14 6L21 13M3 18H21",
  sealant:"M12 3V21M4 7L20 17M4 17L20 7", veneer:"M4 5Q12 18 20 5L17 18Q12 23 7 18Z",
  sound:"M3 12L9 18L21 5",
  missing:"M4 4L20 20M4 20L20 4", extraction:"M12 21V3M5 10L12 3L19 10",
  implant:"M4 4H20M6 8H18M7 12H17M8 16H16M10 20H14",
  rootCanal:"M5 20L9 4L12 17L15 4L19 20", fracture:"M14 2L5 14H12L10 22L20 9H13Z",
  crown:"M4 18L2 6L8 11L12 4L16 11L22 6L20 18Z", bridge:"M3 18V8H21V18M12 8V18",
  pulpitis:"M12 2Q12 7 6 12A7 7 0 1 0 18 12Q16 9 12 2Z", periodontitis:"M2 15Q7 6 12 15Q17 6 22 15",
  periapical:"M12 2V11M12 11a5 5 0 1 0 .01 0Z", boneLoss:"M2 5H8V12H16V19H22",
};
export function SymbolMark({id,x=0,y=0,size=24,score}:{id:string;x?:number;y?:number;size?:number;score?:string|undefined}) {
  return <g pointerEvents="none" aria-hidden="true" transform={"translate("+x+" "+y+") scale("+size/24+")"}>
    {score ? <text x="12" y="13" fontWeight="900" fontSize="23" textAnchor="middle" dominantBaseline="central" fill="currentColor">{score}</text> :
      <path d={signs[id]} fill={["caries","pulpitis","veneer"].includes(id)?"currentColor":"none"} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3.25"/>}
  </g>;
}
export function Sign({id,color}:{id:string;color:string}) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.sign} color={color}><SymbolMark id={id}/></svg>;
}
