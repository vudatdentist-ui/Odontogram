import { memo, useId } from "react";
import { anatomy, isFront, isRight, isUpper, view } from "./anatomy";
import { facesGone } from "./catalog";
import { nothing, type Look, type Mark } from "./chart";
import type { OdontogramSurface } from "./data-model";
import { at, blob, c, dressed, facePaint, Round, sameLook, workPaint } from "./paint";

/** What lies under and over the five buttons of a face map. */
const Relief = memo(function Relief({ uid, tooth, look, over, fine }: { uid: string; tooth: string; look: Look; over: boolean; fine?: boolean | undefined }) {
  const a = anatomy(tooth), x = a.width / 2, d = a.depth / 2, front = isFront(tooth), middle = (front ? "I" : "O") as OdontogramSurface, { x: mx, y: cy } = a.middle, crown = look.marks.crown ?? look.bridge, flipX = isRight(tooth) ? 1 : -1, flipY = isUpper(tooth) ? 1 : -1;
  const shapeOf = (surface: OdontogramSurface) => surface === middle ? a.faces.top : a.faces[surface as "B" | "L" | "M" | "D"];
  const places = facePlaces(tooth);
  if (!over) return <>
      <clipPath id={`${uid}o`}><path d={a.outline} /></clipPath>
      <radialGradient id={`${uid}f`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={Math.max(x, d)}><stop offset=".45" stopColor={c.enamel} /><stop offset="1" stopColor={c.warm} /></radialGradient>
      <radialGradient id={`${uid}t`}><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#fff" stopOpacity=".55" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
      <path d={a.outline} fill={`url(#${uid}f)`} /><g clipPath={`url(#${uid}o)`}><path d={a.faces.top} fill={c.shade} opacity=".13" />{a.cusps.map((s, i) => <ellipse key={i} cx={s.x} cy={s.y} rx={s.rx} ry={s.ry} fill={`url(#${uid}t)`} />)}</g>
  </>;
  return <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <Round id={`${uid}q`} d={a.outline} tone={c.shade} deep={.8} fine={fine} />
        <g clipPath={`url(#${uid}o)`} stroke={c.shade} opacity=".5"><path d={a.seams} strokeWidth=".7" /><path d={a.faces.top} strokeWidth=".7" /></g>
        {front && !crown && <path d={a.fissures} stroke={c.shade} strokeWidth="1.4" opacity=".22" />}
        {/* A painted face darkens towards its rim, like the tooth around it. */}
        {(Object.entries(look.faces) as [OdontogramSurface, Mark][]).filter(([, mark]) => mark.id !== "sealant" && mark.id !== "sound").map(([surface]) => <Round key={surface} id={`${uid}${surface}`} d={shapeOf(surface)} tone={c.dark} deep={.55} fine={fine} />)}
        {(Object.entries(look.faces) as [OdontogramSurface, Mark][]).map(([surface, mark]) => {
          const [px, py] = places[surface]!, paint = facePaint(mark), side = surface === "M" || surface === "D";
          if (mark.id === "caries" && Number(at(mark, "icdas")) > 4) return <path key={surface} d={blob} transform={`translate(${px} ${py}) scale(${side ? 2.4 : 5} ${side ? 4.6 : front ? 1.7 : 3.4})`} fill={c.dark} />;
          if (mark.id === "sound") return <path key={surface} d="M-3 0l2 2.6l4 -5" transform={`translate(${px} ${py}) scale(${flipX} ${flipY})`} stroke={c.done} strokeWidth="1.7" />;
          if (mark.id === "wear") return <path key={surface} d={`M${px - 4} ${py + 2}l3 -4M${px} ${py + 2}l3 -4`} stroke={c.dark} strokeWidth="1.3" />;
          return paint.strokeDasharray || mark.look === "worn" || mark.id === "inlayOnlay" ? <path key={surface} d={shapeOf(surface)} stroke={paint.stroke} strokeDasharray={paint.strokeDasharray} strokeWidth="1.8" /> : null;
        })}
        {!crown && !front && <path d={a.fissures} stroke={look.faces[middle]?.id === "sealant" ? facePaint(look.faces[middle]!).stroke : "var(--od-fissure)"} strokeWidth={look.faces[middle]?.id === "sealant" ? 2.8 : 1.1} opacity={look.faces[middle] && look.faces[middle]!.id !== "sealant" ? .5 : 1} />}
        <path d={a.outline} stroke={crown ? workPaint(crown).stroke : c.edge} strokeWidth={crown ? 2.2 : 1} strokeDasharray={crown ? workPaint(crown).strokeDasharray : undefined} fill={crown && crown.look !== "plan" ? workPaint(crown).fill : "none"} fillOpacity={crown ? .5 : undefined} />
        {crown && !front && <path d={a.fissures} stroke={workPaint(crown).stroke} strokeWidth="1" opacity=".6" />}
        {look.bridge && [look.bridge.before && -1, look.bridge.after && 1].filter(Boolean).map(side => { const paint = workPaint(look.bridge!), s = Number(side) * flipX; return <path key={s} d={`M${s * x} -3.2H${s * x * .84}V3.2H${s * x}Z`} fill={paint.fill} stroke={paint.stroke} strokeWidth="2" strokeDasharray={paint.strokeDasharray} />; })}
      </g>;
}, (a, b) => a.tooth === b.tooth && a.over === b.over && a.fine === b.fine && a.uid === b.uid && sameLook(a.look, b.look));
const facePlaces = (tooth: string): Record<string, [number, number]> => {
  const a = anatomy(tooth), x = a.width / 2, d = a.depth / 2, { x: mx, y: cy } = a.middle, front = isFront(tooth);
  return { B: [0, -d * .8], L: [0, front ? d * .4 : d * .82], M: front ? [x * .66, d * .08] : [x * .84, cy], D: front ? [-x * .66, d * .08] : [-x * .84, cy], [front ? "I" : "O"]: [mx, cy] };
};
/** The five faces from the biting side, cheek outwards. Each one is a button. */
export function FaceMap({ tooth, look = nothing, className, letters, disabled, label, onFace, onClear }: {
  tooth: string; look?: Look; className?: string | undefined; letters?: boolean; disabled?: boolean; label?: (surface: OdontogramSurface, mark?: Mark) => string; onFace?: (surface: OdontogramSurface) => void; onClear?: (surface: OdontogramSurface) => void;
}) {
  const uid = useId().replace(/[^\w-]/g, ""), a = anatomy(tooth), x = a.width / 2, y = view.table / 2, up = isUpper(tooth), flipX = isRight(tooth) ? 1 : -1, flipY = up ? 1 : -1, front = isFront(tooth);
  const blank = facesGone.some(id => look.marks[id] && look.marks[id]!.look !== "plan"), off = disabled || blank;
  const middle = (front ? "I" : "O") as OdontogramSurface, crown = look.marks.crown ?? look.bridge, places = facePlaces(tooth);
  const face = (surface: OdontogramSurface, path: string) => {
    const mark = look.faces[surface], paint = mark && facePaint(mark), press = off ? { "aria-disabled": true } : {
      role: "button", tabIndex: 0, "aria-pressed": !!mark, onClick: () => onFace?.(surface),
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " " || event.code === "Space") { event.preventDefault(); onFace?.(surface); }
        if (event.key === "Delete" || event.key === "Backspace") { event.preventDefault(); onClear?.(surface); }
      },
    };
    const label_ = label?.(surface, mark);
    return <path key={surface} d={path} className="od-face" data-surface={`${tooth}-${surface}`} data-mark={mark?.id} fill={mark?.id === "sealant" || !paint ? "transparent" : paint.fill} aria-label={label_} {...press}>{label_ && <title>{label_}</title>}</path>;
  };
  return <svg className={dressed(className)} viewBox={`${-x} ${-y} ${a.width} ${view.table}`} data-off={off || undefined} role="group">
    <g transform={`scale(${flipX} ${flipY})`} opacity={blank && !crown ? .28 : 1}>
      <Relief uid={uid} tooth={tooth} look={look} over={false} />
      <g clipPath={`url(#${uid}o)`}>{(["B", "L", "M", "D"] as const).map(surface => face(surface, a.faces[surface]))}{face(middle, a.faces.top)}</g>
      <Relief uid={uid} tooth={tooth} look={look} over fine={letters} />
    </g>
    {letters && !blank && <g pointerEvents="none" fontSize="5" fontWeight="600" textAnchor="middle">{Object.entries(places).map(([surface, [px, py]]) => {
      const mark = look.faces[surface as OdontogramSurface], dark = mark && ["caries", "existing"].includes(mark.id) && [c.bad, c.done, c.steel].includes(facePaint(mark).fill);
      return <text key={surface} x={px * flipX} y={py * flipY + 1.8} fill={dark ? c.enamel : c.ink}>{surface}</text>;
    })}</g>}
  </svg>;
}
