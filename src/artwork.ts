export function artwork(base:string,template:string,primary:boolean,variant?:string) {
  const file=template+"-"+(primary?"primary":"adult")+(variant?"-"+variant:"")+".svg";
  return base.replace(/\/$/,"")+"/"+file;
}
