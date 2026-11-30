import { readFileSync,writeFileSync,renameSync } from 'node:fs';
export type ZoomAction='in'|'out'|'reset';
interface KeyInput {type:string;key:string;code:string;control:boolean;meta:boolean;alt:boolean;isComposing?:boolean}
export function zoomShortcut(input:KeyInput,platform=process.platform):ZoomAction|undefined{
 if(input.type!=='keyDown'||input.alt||input.isComposing||!(input.control||platform==='darwin'&&input.meta))return;
 if(input.key==='+'||input.key==='='||input.code==='NumpadAdd')return 'in';
 if(input.key==='-'||input.key==='_'||input.code==='NumpadSubtract')return 'out';
 if(input.key==='0')return 'reset';
}
export class InterfaceZoom {
 level=0;
 constructor(private file:string,private apply:(level:number)=>void){
  try{const value=JSON.parse(readFileSync(file,'utf8'));if(Number.isFinite(value.level)&&value.level>=-3&&value.level<=4&&Number.isInteger(value.level*2))this.level=value.level;}catch{/* Use the default if the preference is missing or invalid. */}
 }
 change(action:ZoomAction){
  this.level=action==='reset'?0:Math.max(-3,Math.min(4,this.level+(action==='in'?0.5:-0.5)));
  this.apply(this.level);
  try{writeFileSync(this.file+'.tmp',JSON.stringify({level:this.level}),{mode:0o600});renameSync(this.file+'.tmp',this.file);}catch{/* Zoom remains usable if preferences cannot be written. */}
 }
}
