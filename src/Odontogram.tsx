"use client";

import { useState } from "react";
import { Clipboard, Download } from "lucide-react";
import { Odontogram as Editor, anatomyNames, surfaceNames, clinicalMarkerOptions, conditionOptions, type OdontogramProps as EditorProps } from "./Editor";
import type { OdontogramData, OdontogramDentition } from "./data-model";
import styles from "./odontogram.module.css";

export type OdontogramProps = Omit<EditorProps,"actions"> & {
  embedded?:boolean;
  brandHref?:string;
  logoUrl?:string;
  allowExport?:boolean;
};

// Retain the original flat export views for existing consumers. The v2 entries
// are authoritative, span both dentitions and can be used as defaultValue.
export function exportDocument(doc:OdontogramData,dentition:OdontogramDentition|"mixed") {
  const view=doc.entries.filter(e=>dentition==="mixed" || e.target.dentition===dentition);
  const targets=view.map(e=>({tooth:e.target.teeth[0],dentition:e.target.dentition,entry:e}));
  return {
    ...doc,notation:"FDI",dentition,
    surfaces:targets.filter(t=>t.entry.target.scope==="surface").map(({tooth,dentition,entry:e})=>({
      tooth,dentition,surface:e.target.surface,surfaceName:e.target.surface && surfaceNames[e.target.surface],
      conditionName:conditionOptions.find(c=>c.id===e.attributes?.conditionId)?.label,
      condition:e.attributes?.conditionId,...e.attributes,
    })),
    anatomy:targets.filter(t=>t.entry.target.region && t.entry.attributes?.conditionId).map(({tooth,dentition,entry:e})=>({
      tooth,dentition,zone:e.target.region,zoneName:e.target.region && anatomyNames[e.target.region],
      conditionName:conditionOptions.find(c=>c.id===e.attributes?.conditionId)?.label,
      condition:e.attributes?.conditionId,
    })),
    markers:targets.filter(t=>t.entry.attributes?.markerId).map(({tooth,dentition,entry:e})=>({
      tooth,dentition,marker:e.attributes?.markerId,markerName:clinicalMarkerOptions.find(m=>m.id===e.attributes?.markerId)?.label,
      target:e.target.region ?? "tooth",
    })),
    bridges:view.filter(e=>e.conceptId==="bridge").map(e=>({id:e.id.replace(/^bridge:/,""),dentition:e.target.dentition,teeth:e.target.teeth})),
  };
}
function Export({doc,dentition,en}:{doc:OdontogramData;dentition:OdontogramDentition|"mixed";en:boolean}) {
  const [message,show]=useState("");
  const json=()=>JSON.stringify(exportDocument(doc,dentition),null,2);
  async function copy() {
    try {await navigator.clipboard.writeText(json());show(en?"Copied":"Đã sao chép");}
    catch {show(en?"Clipboard unavailable":"Không thể sao chép");}
  }
  function download() {
    const url=URL.createObjectURL(new Blob([json()],{type:"application/json"}));
    const link=document.createElement("a");
    link.href=url;
    link.download="codexdentist-odontogram-"+dentition+".json";
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className={styles.inspectorActions}>
    <button type="button" onClick={copy}><Clipboard size={16}/>{en?"Copy JSON":"Sao chép JSON"}</button>
    <button type="button" onClick={download}><Download size={16}/>{en?"Download JSON":"Tải JSON"}</button>
    <span role="status">{message}</span>
  </div>;
}

export function Odontogram({embedded=false,brandHref="https://codexdentist.com",logoUrl="/icons/codexmed-icon.svg",
  allowExport=true,hideResetAction=false,...props}:OdontogramProps) {
  return <div className={embedded?undefined:styles.standalone}>
    {!embedded && <header className={styles.header}>
      <a className={styles.brand} href={brandHref}><img src={logoUrl} alt=""/>Codexdentist</a>
      <strong>{props.english?"Odontogram":"Sơ đồ răng"}</strong>
    </header>}
    <Editor {...props} hideResetAction={hideResetAction} actions={allowExport?(doc,dentition)=>
      <Export doc={doc} dentition={dentition} en={props.english ?? false}/>:undefined}/>
  </div>;
}
