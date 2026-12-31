export type Notation = "FDI" | "Universal" | "Palmer";
export const notations: Notation[] = ["FDI", "Universal", "Palmer"];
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
